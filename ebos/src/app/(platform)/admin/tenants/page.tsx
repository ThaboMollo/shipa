import Link from "next/link";
import { prisma } from "~/lib/prisma";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { getTenantStatusBadge } from "~/lib/tenant-status";

export default async function TenantsPage() {
  const tenants = await prisma.tenant.findMany({
    include: { _count: { select: { userRoles: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>
          Tenants
        </h1>
        <Button size="sm" asChild>
          <Link href="/admin/tenants/new">Add tenant</Link>
        </Button>
      </div>
      <Card className="border" style={{ borderColor: "var(--border-default)" }}>
        <CardContent className="p-0">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b text-left" style={{ borderColor: "var(--border-default)" }}>
                {["Name", "Slug", "Plan", "Status", "MRR", ""].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => {
                const badge = getTenantStatusBadge(t.status);
                return (
                  <tr
                    key={t.id}
                    className="border-b last:border-0"
                    style={{ borderColor: "var(--border-default)" }}
                  >
                    <td className="px-4 py-3 font-medium" style={{ color: "var(--text-primary)" }}>
                      {t.name}
                    </td>
                    <td
                      className="px-4 py-3 font-mono text-[12px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {t.slug}
                    </td>
                    <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>
                      {t.plan}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{ backgroundColor: badge.bg, color: badge.color }}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>
                      —
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/tenants/${t.id}`}
                        className="text-[12px] font-medium"
                        style={{ color: "var(--accent-brand)" }}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {tenants.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-[12px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    No tenants yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
