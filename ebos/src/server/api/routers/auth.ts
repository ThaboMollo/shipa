import { z } from "zod";
import bcrypt from "bcryptjs";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { prisma } from "~/lib/prisma";
import { sendEmail } from "~/lib/email/send";
import { generateSlug } from "~/lib/utils/slug";
import { TRPCError } from "@trpc/server";
import crypto from "crypto";

export const authRouter = createTRPCRouter({
  register: publicProcedure
    .input(
      z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(8),
        storeName: z.string().min(2),
      }),
    )
    .mutation(async ({ input }) => {
      const existing = await prisma.user.findUnique({
        where: { email: input.email },
      });
      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Email already registered",
        });
      }

      const slug = generateSlug(input.storeName);
      const slugExists = await prisma.tenant.findUnique({ where: { slug } });
      if (slugExists) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Store name already taken",
        });
      }

      const passwordHash = await bcrypt.hash(input.password, 12);

      const [user, tenant] = await prisma.$transaction(async (tx) => {
        const u = await tx.user.create({
          data: { name: input.name, email: input.email, passwordHash },
        });
        const t = await tx.tenant.create({
          data: {
            name: input.storeName,
            slug,
            branding: { create: {} },
            userRoles: { create: { userId: u.id, role: "TENANT_ADMIN" } },
          },
        });
        return [u, t] as const;
      });

      const token = crypto.randomBytes(32).toString("hex");
      await prisma.verificationToken.create({
        data: {
          email: user.email,
          token,
          type: "EMAIL_VERIFICATION",
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      const verifyUrl = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/verify?token=${token}`;

      // Email template stub — replace with real template after Task 10
      try {
        const React = await import("react");
        const stubEmail = React.createElement(
          "div",
          null,
          `Verify your EBOS account: ${verifyUrl}`,
        );
        await sendEmail({
          to: user.email,
          subject: "Verify your EBOS account",
          react: stubEmail,
        });
      } catch {
        // Skip silently in development
        console.warn("[auth.register] Email send failed");
      }

      return { success: true, tenantSlug: tenant.slug };
    }),

  verifyEmail: publicProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ input }) => {
      const record = await prisma.verificationToken.findUnique({
        where: { token: input.token },
      });

      if (!record || record.type !== "EMAIL_VERIFICATION") {
        throw new TRPCError({ code: "NOT_FOUND", message: "Invalid token" });
      }
      if (record.expiresAt < new Date()) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Token expired" });
      }

      const user = await prisma.user.update({
        where: { email: record.email },
        data: { emailVerified: new Date() },
      });

      await prisma.verificationToken.delete({ where: { token: input.token } });

      // Email template stub — replace with real template after Task 10
      try {
        const React = await import("react");
        const stubEmail = React.createElement(
          "div",
          null,
          `Welcome to EBOS, ${user.name}!`,
        );
        await sendEmail({
          to: user.email,
          subject: "Welcome to EBOS!",
          react: stubEmail,
        });
      } catch {
        console.warn("[auth.verifyEmail] Welcome email send failed");
      }

      return { success: true };
    }),

  requestPasswordReset: publicProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ input }) => {
      const user = await prisma.user.findUnique({
        where: { email: input.email },
      });
      if (!user) return { success: true }; // Don't reveal existence

      await prisma.verificationToken.deleteMany({
        where: { email: input.email, type: "PASSWORD_RESET" },
      });

      const token = crypto.randomBytes(32).toString("hex");
      await prisma.verificationToken.create({
        data: {
          email: input.email,
          token,
          type: "PASSWORD_RESET",
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });

      const resetUrl = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/login?reset=${token}`;

      // Email template stub — replace with real template after Task 10
      try {
        const React = await import("react");
        const stubEmail = React.createElement(
          "div",
          null,
          `Reset your EBOS password: ${resetUrl}`,
        );
        await sendEmail({
          to: input.email,
          subject: "Reset your EBOS password",
          react: stubEmail,
        });
      } catch {
        console.warn("[auth.requestPasswordReset] Password reset email send failed");
      }

      return { success: true };
    }),

  resetPassword: publicProcedure
    .input(z.object({ token: z.string(), password: z.string().min(8) }))
    .mutation(async ({ input }) => {
      const record = await prisma.verificationToken.findUnique({
        where: { token: input.token },
      });

      if (!record || record.type !== "PASSWORD_RESET") {
        throw new TRPCError({ code: "NOT_FOUND", message: "Invalid token" });
      }
      if (record.expiresAt < new Date()) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Token expired" });
      }

      const passwordHash = await bcrypt.hash(input.password, 12);
      await prisma.user.update({
        where: { email: record.email },
        data: { passwordHash },
      });
      await prisma.verificationToken.delete({ where: { token: input.token } });

      return { success: true };
    }),
});
