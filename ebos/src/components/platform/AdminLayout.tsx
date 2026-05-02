"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Building2, Settings } from "lucide-react";
import { Avatar, AvatarFallback } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { cn } from "~/lib/utils";

const NAV = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Tenants", href: "/admin/tenants", icon: Building2 },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

const ADMIN_RED = "#ef4444";

export function AdminLayout({
  children,
  userName,
}: {
  children: React.ReactNode;
  userName: string;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Admin sidebar — red accent signals elevated context */}
      <aside
        className="flex w-[200px] flex-shrink-0 flex-col"
        style={{ backgroundColor: "var(--sidebar-bg)" }}
      >
        {/* Logo — red mark to distinguish from tenant dashboard */}
        <div className="px-4 py-5">
          <div className="flex items-center gap-2">
            <div
              className="flex h-7 w-7 items-center justify-center rounded-md text-xs font-black text-white"
              style={{ backgroundColor: ADMIN_RED }}
            >
              E
            </div>
            <span className="text-sm font-bold tracking-tight text-white">
              EBOS
            </span>
            <Badge
              className="ml-1 h-4 px-1 text-[9px] font-bold"
              style={{
                backgroundColor: ADMIN_RED,
                color: "#fff",
                border: "none",
              }}
            >
              ADMIN
            </Badge>
          </div>
          <p
            className="mt-1 text-[10px]"
            style={{ color: "var(--sidebar-label)" }}
          >
            Platform Administration
          </p>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2">
          <p
            className="mb-1 px-2 text-[10px] font-bold uppercase tracking-widest"
            style={{ color: "var(--sidebar-label)" }}
          >
            PLATFORM
          </p>
          {NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-[7px] transition-colors",
                  !isActive && "hover:bg-white/5",
                )}
                style={
                  isActive
                    ? {
                        backgroundColor: "rgba(239,68,68,0.15)",
                        color: "#fca5a5",
                        fontWeight: 600,
                      }
                    : { color: "var(--sidebar-text)" }
                }
              >
                <Icon size={14} />
                <span className="text-[12px]">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div
          className="border-t px-3 py-3"
          style={{ borderColor: "rgba(255,255,255,0.08)" }}
        >
          <div className="flex items-center gap-2.5">
            <Avatar
              className="h-7 w-7 ring-2 ring-offset-0"
              style={{ ["--tw-ring-color" as string]: ADMIN_RED }}
            >
              <AvatarFallback
                className="text-[10px] font-bold text-white"
                style={{ backgroundColor: "#334155" }}
              >
                {userName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-white">
                {userName}
              </p>
              <p
                className="truncate text-[10px]"
                style={{ color: "var(--sidebar-text)" }}
              >
                Platform Admin
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Content area */}
      <main
        className="flex-1 overflow-y-auto"
        style={{ backgroundColor: "var(--content-bg)" }}
      >
        {children}
      </main>
    </div>
  );
}
