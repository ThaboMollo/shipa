import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database…");

  // Platform admin
  const adminHash = await bcrypt.hash("admin123!", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@ebos.co.za" },
    update: {},
    create: {
      email: "admin@ebos.co.za",
      name: "EBOS Admin",
      passwordHash: adminHash,
      emailVerified: new Date(),
      roles: {
        create: { role: "PLATFORM_ADMIN", tenantId: null },
      },
    },
  });
  console.log("✓ Platform admin:", admin.email);

  // Tenant 1 — Urban Edge
  const tenant1Hash = await bcrypt.hash("password123", 12);
  const user1 = await prisma.user.upsert({
    where: { email: "owner@urbanedge.co.za" },
    update: {},
    create: {
      email: "owner@urbanedge.co.za",
      name: "Aisha Mokoena",
      passwordHash: tenant1Hash,
      emailVerified: new Date(),
    },
  });

  const tenant1 = await prisma.tenant.upsert({
    where: { slug: "urban-edge" },
    update: {},
    create: {
      name: "Urban Edge",
      slug: "urban-edge",
      status: "ACTIVE",
      plan: "GROWTH",
      branding: {
        create: {
          primaryColor: "#1a1a2e",
          accentColor: "#e94560",
          themeLayout: "MODERN",
          setupComplete: true,
        },
      },
      userRoles: { create: { userId: user1.id, role: "TENANT_ADMIN" } },
    },
  });
  console.log("✓ Tenant:", tenant1.name, `(${tenant1.slug})`);

  // Tenant 2 — Zara Style
  const tenant2Hash = await bcrypt.hash("password123", 12);
  const user2 = await prisma.user.upsert({
    where: { email: "owner@zarastyle.co.za" },
    update: {},
    create: {
      email: "owner@zarastyle.co.za",
      name: "Sipho Dlamini",
      passwordHash: tenant2Hash,
      emailVerified: new Date(),
    },
  });

  const tenant2 = await prisma.tenant.upsert({
    where: { slug: "zara-style" },
    update: {},
    create: {
      name: "Zara Style",
      slug: "zara-style",
      status: "TRIAL",
      plan: "STARTER",
      branding: { create: { setupComplete: false } },
      userRoles: { create: { userId: user2.id, role: "TENANT_ADMIN" } },
    },
  });
  console.log("✓ Tenant:", tenant2.name, `(${tenant2.slug})`);

  console.log("\nSeed complete.");
  console.log("  Platform admin:  admin@ebos.co.za / admin123!");
  console.log("  Tenant admin 1:  owner@urbanedge.co.za / password123");
  console.log("  Tenant admin 2:  owner@zarastyle.co.za / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
