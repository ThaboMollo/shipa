import { notFound, redirect } from "next/navigation";
import { getServerAuthSession } from "~/server/auth";
import { prisma } from "~/lib/prisma";
import { DashboardLayout } from "~/components/tenant/DashboardLayout";

export default async function TenantDashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantSlug } = await params;

  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
  if (!tenant) notFound();

  const role = await prisma.userRole.findUnique({
    where: { userId_tenantId: { userId: session.user.id, tenantId: tenant.id } },
    select: { id: true },
  });
  if (!role) notFound();

  return (
    <DashboardLayout
      tenantSlug={tenantSlug}
      tenantName={tenant.name}
      userName={session.user.name ?? ""}
    >
      {children}
    </DashboardLayout>
  );
}
