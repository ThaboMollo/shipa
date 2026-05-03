const TENANT_STATUS_BADGE_MAP: Record<string, { bg: string; color: string }> = {
  ACTIVE: { bg: "#d1fae5", color: "#065f46" },
  SUSPENDED: { bg: "#fee2e2", color: "#991b1b" },
  TRIAL: { bg: "#fef3c7", color: "#92400e" },
};

const UNKNOWN_BADGE = { bg: "#e2e8f0", color: "#374151" } as const;

export function getTenantStatusBadge(status: string): { bg: string; color: string } {
  return TENANT_STATUS_BADGE_MAP[status] ?? UNKNOWN_BADGE;
}
