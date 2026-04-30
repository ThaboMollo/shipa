// Audit log stub — full implementation in Phase 5
export async function logAuditEvent(_params: {
  tenantId: string | null;
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  // Phase 5: write to AuditLog table
  if (process.env.NODE_ENV === "development") {
    console.log("[audit]", _params.action, _params.resource);
  }
}
