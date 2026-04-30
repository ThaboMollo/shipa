// Feature gate stubs — full implementation in Phase 5
export type Feature =
  | "pos"
  | "analytics"
  | "advanced_matching"
  | "custom_domain"
  | "api_access";

export function isFeatureEnabled(
  _tenantId: string,
  _feature: Feature,
): boolean {
  // Phase 5: query FeatureGate table per tenant plan
  return false;
}
