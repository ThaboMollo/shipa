import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";
import { prisma } from "~/lib/prisma";
import { TRPCError } from "@trpc/server";
import { generateSlug } from "~/lib/utils/slug";

export const tenantRouter = createTRPCRouter({
  // Platform admin: list all tenants
  list: protectedProcedure.query(async ({ ctx }) => {
    ctx.assertPlatformAdmin();
    return prisma.tenant.findMany({
      include: {
        branding: true,
        _count: { select: { userRoles: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }),

  // Platform admin: get one tenant with members
  get: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      ctx.assertPlatformAdmin();
      const tenant = await prisma.tenant.findUnique({
        where: { id: input.id },
        include: {
          branding: true,
          userRoles: { include: { user: { select: { id: true, name: true, email: true } } } },
        },
      });
      if (!tenant) throw new TRPCError({ code: "NOT_FOUND" });
      return tenant;
    }),

  // Platform admin: suspend or activate a tenant
  setStatus: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        status: z.enum(["ACTIVE", "SUSPENDED"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      ctx.assertPlatformAdmin();
      return prisma.tenant.update({
        where: { id: input.id },
        data: { status: input.status },
      });
    }),

  // Platform admin: create a tenant directly
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(2),
        plan: z.enum(["STARTER", "GROWTH", "ENTERPRISE"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      ctx.assertPlatformAdmin();
      const slug = generateSlug(input.name);
      const existing = await prisma.tenant.findUnique({ where: { slug } });
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "Slug already taken" });
      }
      return prisma.tenant.create({
        data: {
          name: input.name,
          slug,
          plan: input.plan,
          branding: { create: {} },
        },
      });
    }),

  // Tenant member: get current tenant (resolved from x-tenant-slug header)
  getCurrent: protectedProcedure.query(async ({ ctx }) => {
    ctx.assertTenantMember();
    return prisma.tenant.findUnique({
      where: { id: ctx.tenantId! },
      include: { branding: true },
    });
  }),

  // Tenant admin: update branding
  updateBranding: protectedProcedure
    .input(
      z.object({
        logoUrl: z.string().url().optional(),
        primaryColor: z
          .string()
          .regex(/^#[0-9a-fA-F]{6}$/)
          .optional(),
        secondaryColor: z
          .string()
          .regex(/^#[0-9a-fA-F]{6}$/)
          .optional(),
        accentColor: z
          .string()
          .regex(/^#[0-9a-fA-F]{6}$/)
          .optional(),
        headingFont: z.string().optional(),
        bodyFont: z.string().optional(),
        themeLayout: z.enum(["MODERN", "MINIMAL"]).optional(),
        setupComplete: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      ctx.assertTenantMember();
      return prisma.tenantBranding.update({
        where: { tenantId: ctx.tenantId! },
        data: input,
      });
    }),
});
