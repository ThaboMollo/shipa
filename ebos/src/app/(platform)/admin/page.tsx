import { prisma } from "~/lib/prisma";
import { Card, CardContent } from "~/components/ui/card";
import { Building2, CheckCircle, DollarSign, AlertCircle } from "lucide-react";

export default async function AdminOverviewPage() {
  const [total, active, suspended] = await Promise.all([
    prisma.tenant.count(),
    prisma.tenant.count({ where: { status: "ACTIVE" } }),
    prisma.tenant.count({ where: { status: "SUSPENDED" } }),
  ]);

  const stats = [
    { label: "Total Tenants", value: total.toString(), icon: Building2 },
    { label: "Active", value: active.toString(), icon: CheckCircle },
    { label: "MRR", value: "—", icon: DollarSign, note: "Phase 5" },
    { label: "Suspended", value: suspended.toString(), icon: AlertCircle },
  ];

  return (
    <div className="p-6">
      <h1 className="mb-6 text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>
        Platform Overview
      </h1>
      <div className="grid grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="border" style={{ borderColor: "var(--border-default)", backgroundColor: "var(--card-bg)" }}>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[22px] font-bold" style={{ color: "var(--text-primary)" }}>
                      {s.value}
                    </p>
                    <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
                      {s.label}
                    </p>
                  </div>
                  <Icon size={16} style={{ color: "var(--text-muted)" }} />
                </div>
                {s.note && (
                  <p className="mt-2 text-[10px]" style={{ color: "var(--text-muted)" }}>
                    {s.note}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
