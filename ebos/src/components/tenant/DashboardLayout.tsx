"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Warehouse,
  Users,
  CreditCard,
  BarChart2,
  Settings,
  Lock,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { Avatar, AvatarFallback } from "~/components/ui/avatar";
import { cn } from "~/lib/utils";

type NavItem = {
  label: string;
  href?: string;
  icon: React.ElementType;
  disabled?: boolean;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

function buildNav(tenantSlug: string): NavSection[] {
  const base = `/${tenantSlug}/dashboard`;
  return [
    {
      title: "STORE",
      items: [
        { label: "Dashboard", href: base, icon: LayoutDashboard },
        { label: "Products", icon: Package, disabled: true },
        { label: "Orders", icon: ShoppingCart, disabled: true },
        { label: "Inventory", icon: Warehouse, disabled: true },
        { label: "Customers", icon: Users, disabled: true },
      ],
    },
    {
      title: "OPERATIONS",
      items: [
        { label: "POS", icon: CreditCard, disabled: true },
        { label: "Analytics", icon: BarChart2, disabled: true },
      ],
    },
    {
      title: "ACCOUNT",
      items: [
        { label: "Settings", href: `${base}/settings`, icon: Settings },
        { label: "Billing", icon: CreditCard, disabled: true },
      ],
    },
  ];
}

export function DashboardLayout({
  children,
  tenantSlug,
  tenantName,
  userName,
}: {
  children: React.ReactNode;
  tenantSlug: string;
  tenantName: string;
  userName: string;
}) {
  const pathname = usePathname();
  const nav = buildNav(tenantSlug);

  return (
    <TooltipProvider>
      <div className="flex h-screen overflow-hidden">
        {/* Sidebar */}
        <aside
          className="flex w-[200px] flex-shrink-0 flex-col"
          style={{ backgroundColor: "var(--sidebar-bg)" }}
        >
          {/* Logo mark */}
          <div className="px-4 py-5">
            <div className="flex items-center gap-2">
              <div
                className="flex h-7 w-7 items-center justify-center rounded-md text-xs font-black text-white"
                style={{ backgroundColor: "var(--accent-brand)" }}
              >
                E
              </div>
              <span className="text-sm font-bold tracking-tight text-white">
                EBOS
              </span>
            </div>
            <p
              className="mt-1 truncate text-[10px]"
              style={{ color: "var(--sidebar-label)" }}
            >
              {tenantName}
            </p>
          </div>

          {/* Nav */}
          <nav className="flex-1 overflow-y-auto px-2 pb-4">
            {nav.map((section) => (
              <div key={section.title} className="mb-4">
                <p
                  className="mb-1 px-2 text-[10px] font-bold uppercase tracking-widest"
                  style={{ color: "var(--sidebar-label)" }}
                >
                  {section.title}
                </p>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href !== undefined && pathname === item.href;

                  if (item.disabled) {
                    return (
                      <Tooltip key={item.label}>
                        <TooltipTrigger className="w-full text-left">
                          <div className="flex cursor-not-allowed items-center gap-2.5 rounded-md px-2.5 py-[7px] opacity-50">
                            <Icon
                              size={14}
                              style={{ color: "var(--sidebar-text)" }}
                            />
                            <span
                              className="text-[12px]"
                              style={{ color: "var(--sidebar-text)" }}
                            >
                              {item.label}
                            </span>
                            <Lock
                              size={10}
                              className="ml-auto"
                              style={{ color: "var(--sidebar-label)" }}
                            />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                          <p>Available in Growth plan</p>
                        </TooltipContent>
                      </Tooltip>
                    );
                  }

                  return (
                    <Link
                      key={item.label}
                      href={item.href!}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-2.5 py-[7px] transition-colors",
                        !isActive && "hover:bg-white/5",
                      )}
                      style={
                        isActive
                          ? {
                              backgroundColor: "var(--sidebar-active-bg)",
                              color: "var(--sidebar-active-text)",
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
              </div>
            ))}
          </nav>

          {/* Footer */}
          <div
            className="border-t px-3 py-3"
            style={{ borderColor: "var(--sidebar-divider)" }}
          >
            <div className="flex items-center gap-2.5">
              <Avatar
                className="h-7 w-7 ring-2 ring-offset-0"
                style={{ ["--tw-ring-color" as string]: "var(--accent-brand)" }}
              >
                <AvatarFallback
                  className="text-[10px] font-bold text-white"
                  style={{ backgroundColor: "var(--sidebar-active-bg)" }}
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
                  {tenantName}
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
    </TooltipProvider>
  );
}
