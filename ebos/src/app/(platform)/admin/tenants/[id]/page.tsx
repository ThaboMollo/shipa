import { notFound } from "next/navigation";
import { prisma } from "~/lib/prisma";
import { Card, CardContent } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";
import { getTenantStatusBadge } from "~/lib/tenant-status";

export default async function TenantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    include: {
      branding: true,
      userRoles: {
        include: { user: { select: { name: true, email: true } } },
      },
    },
  });

  if (!tenant) notFound();

  const badge = getTenantStatusBadge(tenant.status);

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <h1 className="text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>
          {tenant.name}
        </h1>
        <span className="font-mono text-[12px]" style={{ color: "var(--text-secondary)" }}>
          {tenant.slug}
        </span>
        <Badge
          style={{
            backgroundColor: badge.bg,
            color: badge.color,
            border: "none",
          }}
        >
          {tenant.status}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card className="border" style={{ borderColor: "var(--border-default)" }}>
          <CardContent className="pt-4">
            <h2
              className="mb-3 text-[13px] font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              Details
            </h2>
            <dl className="space-y-2 text-[12px]">
              <div className="flex justify-between">
                <dt style={{ color: "var(--text-secondary)" }}>Plan</dt>
                <dd style={{ color: "var(--text-primary)" }}>{tenant.plan}</dd>
              </div>
              <div className="flex justify-between">
                <dt style={{ color: "var(--text-secondary)" }}>Created</dt>
                <dd style={{ color: "var(--text-primary)" }}>
                  {tenant.createdAt.toLocaleDateString("en-ZA")}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt style={{ color: "var(--text-secondary)" }}>Setup complete</dt>
                <dd style={{ color: "var(--text-primary)" }}>
                  {tenant.branding?.setupComplete ? "Yes" : "No"}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="border" style={{ borderColor: "var(--border-default)" }}>
          <CardContent className="pt-4">
            <h2
              className="mb-3 text-[13px] font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              Members
            </h2>
            {tenant.userRoles.length === 0 ? (
              <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                No members
              </p>
            ) : (
              <div className="space-y-2">
                {tenant.userRoles.map((ur) => (
                  <div key={ur.id} className="flex items-center justify-between text-[12px]">
                    <div>
                      <p style={{ color: "var(--text-primary)" }}>{ur.user.name}</p>
                      <p style={{ color: "var(--text-secondary)" }}>{ur.user.email}</p>
                    </div>
                    <span
                      className="text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {ur.role}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4">
        <Card className="border" style={{ borderColor: "var(--border-default)" }}>
          <CardContent className="pt-4">
            <h2 className="mb-3 text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>Actions</h2>
            <div className="flex gap-2">
              <button disabled className="cursor-not-allowed rounded-md border px-3 py-1.5 text-[12px] font-medium opacity-50" style={{ borderColor: "var(--border-default)", color: "var(--text-secondary)" }} title="Available in Phase 5">
                {tenant.status === "SUSPENDED" ? "Activate" : "Suspend"}
              </button>
              <button disabled className="cursor-not-allowed rounded-md border px-3 py-1.5 text-[12px] font-medium opacity-50" style={{ borderColor: "var(--border-default)", color: "var(--text-secondary)" }} title="Available in Phase 5">
                Change tier
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
