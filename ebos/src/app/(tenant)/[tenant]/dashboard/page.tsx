import { Card, CardContent } from "~/components/ui/card";
import { TrendingUp, ShoppingCart, Package, AlertTriangle } from "lucide-react";

const STAT_CARDS = [
  { label: "Revenue today", value: "—", icon: TrendingUp, note: "Live data in Phase 2" },
  { label: "Orders today", value: "—", icon: ShoppingCart, note: "Live data in Phase 2" },
  { label: "Active products", value: "—", icon: Package, note: "Live data in Phase 2" },
  { label: "Low stock alerts", value: "—", icon: AlertTriangle, note: "Live data in Phase 2" },
];

export default function DashboardPage() {
  return (
    <div className="p-6">
      <h1 className="mb-6 text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>
        Dashboard
      </h1>

      {/* Stat Cards */}
      <div className="mb-8 grid grid-cols-4 gap-4">
        {STAT_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="border" style={{ borderColor: "var(--border-default)", backgroundColor: "var(--card-bg)" }}>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[22px] font-bold" style={{ color: "var(--text-primary)" }}>{card.value}</p>
                    <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>{card.label}</p>
                  </div>
                  <Icon size={16} style={{ color: "var(--text-muted)" }} />
                </div>
                <p className="mt-3 text-[10px]" style={{ color: "var(--text-muted)" }}>{card.note}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recent Orders placeholder */}
      <Card className="mb-4 border" style={{ borderColor: "var(--border-default)" }}>
        <CardContent className="p-0">
          <div className="border-b px-4 py-3" style={{ borderColor: "var(--border-default)" }}>
            <h2 className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>Recent Orders</h2>
          </div>
          <div className="flex h-32 items-center justify-center">
            <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>Orders will appear here in Phase 2</p>
          </div>
        </CardContent>
      </Card>

      {/* Low Stock placeholder */}
      <Card className="border" style={{ borderColor: "var(--border-default)" }}>
        <CardContent className="p-0">
          <div className="border-b px-4 py-3" style={{ borderColor: "var(--border-default)" }}>
            <h2 className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>Low Stock Alerts</h2>
          </div>
          <div className="flex h-32 items-center justify-center">
            <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>Stock alerts will appear here in Phase 2</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
