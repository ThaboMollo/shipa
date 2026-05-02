"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Card, CardContent } from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";

type Step = 1 | 2 | 3 | 4;

type BrandingState = {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  themeLayout: "MODERN" | "MINIMAL";
  logoUrl: string;
};

const FONTS = ["Inter", "Poppins", "Lato", "Raleway", "Nunito"];

function LivePreview({ branding }: { branding: BrandingState }) {
  return (
    <div className="overflow-hidden rounded-lg border" style={{ borderColor: "var(--border-default)" }}>
      <div
        className="flex items-center justify-between px-4 py-3"
        style={{ backgroundColor: branding.primaryColor, fontFamily: branding.headingFont }}
      >
        <span className="text-sm font-bold text-white">My Store</span>
        <div className="flex gap-3 text-[11px] text-white/80">
          <span>Products</span>
          <span>Collections</span>
          <span>About</span>
        </div>
      </div>
      <div className="p-4" style={{ backgroundColor: "#fff" }}>
        <div className="mb-3 rounded-lg border p-3" style={{ borderColor: "var(--border-default)" }}>
          <div className="mb-1 h-20 rounded" style={{ backgroundColor: "#f1f5f9" }} />
          <p
            className="mt-2 text-[12px] font-semibold"
            style={{ color: branding.primaryColor, fontFamily: branding.headingFont }}
          >
            Sample Product
          </p>
          <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
            R299.00
          </p>
          <button
            className="mt-2 w-full rounded py-1.5 text-[11px] font-semibold text-white"
            style={{ backgroundColor: branding.accentColor }}
          >
            Add to cart
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SetupWizardPage() {
  const router = useRouter();
  const params = useParams<{ tenant: string }>();
  const [step, setStep] = useState<Step>(1);
  const [branding, setBranding] = useState<BrandingState>({
    primaryColor: "#0f172a",
    secondaryColor: "#64748b",
    accentColor: "#3b82f6",
    headingFont: "Inter",
    bodyFont: "Inter",
    themeLayout: "MODERN",
    logoUrl: "",
  });

  const updateBranding = api.tenant.updateBranding.useMutation({
    onSuccess: () => router.push(`/${params.tenant}/dashboard`),
    onError: () => {
      // silently redirect — wizard can always be retried from settings
      router.push(`/${params.tenant}/dashboard`);
    },
  });

  function handleComplete() {
    updateBranding.mutate({ ...branding, setupComplete: true });
  }

  const steps = ["Store Info", "Branding", "Theme", "Done"];

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center p-8"
      style={{ backgroundColor: "var(--content-bg)" }}
    >
      <div className="w-full max-w-2xl">
        {/* Progress */}
        <div className="mb-8">
          <div
            className="mb-2 flex justify-between text-[11px]"
            style={{ color: "var(--text-secondary)" }}
          >
            {steps.map((s, i) => (
              <span
                key={s}
                className={i + 1 <= step ? "font-semibold" : ""}
                style={{ color: i + 1 <= step ? "var(--accent-brand)" : undefined }}
              >
                {s}
              </span>
            ))}
          </div>
          <Progress value={(step / 4) * 100} className="h-1.5" />
        </div>

        <div className={step >= 2 && step <= 3 ? "grid grid-cols-2 gap-6" : ""}>
          {/* Form */}
          <Card>
            <CardContent className="pt-6">
              {step === 1 && (
                <div className="space-y-4">
                  <h2 className="text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>
                    Store Info
                  </h2>
                  <div className="space-y-1.5">
                    <Label>Store phone</Label>
                    <Input placeholder="+27 XX XXX XXXX" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Store email</Label>
                    <Input type="email" placeholder="hello@mystore.co.za" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Store address</Label>
                    <Input placeholder="123 Main Street, Cape Town" />
                  </div>
                  <Button className="w-full" onClick={() => setStep(2)}>
                    Continue
                  </Button>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>
                    Branding
                  </h2>
                  <div className="space-y-1.5">
                    <Label>Primary colour</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={branding.primaryColor}
                        onChange={(e) =>
                          setBranding((p) => ({ ...p, primaryColor: e.target.value }))
                        }
                        className="h-8 w-8 cursor-pointer rounded border"
                        style={{ borderColor: "var(--border-default)" }}
                      />
                      <Input
                        value={branding.primaryColor}
                        onChange={(e) =>
                          setBranding((p) => ({ ...p, primaryColor: e.target.value }))
                        }
                        className="font-mono text-[12px]"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Accent colour</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={branding.accentColor}
                        onChange={(e) =>
                          setBranding((p) => ({ ...p, accentColor: e.target.value }))
                        }
                        className="h-8 w-8 cursor-pointer rounded border"
                        style={{ borderColor: "var(--border-default)" }}
                      />
                      <Input
                        value={branding.accentColor}
                        onChange={(e) =>
                          setBranding((p) => ({ ...p, accentColor: e.target.value }))
                        }
                        className="font-mono text-[12px]"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Font</Label>
                    <select
                      value={branding.headingFont}
                      onChange={(e) =>
                        setBranding((p) => ({
                          ...p,
                          headingFont: e.target.value,
                          bodyFont: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border px-3 py-2 text-[13px]"
                      style={{ borderColor: "var(--border-default)" }}
                    >
                      {FONTS.map((f) => (
                        <option key={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                      Back
                    </Button>
                    <Button onClick={() => setStep(3)} className="flex-1">
                      Continue
                    </Button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>
                    Theme
                  </h2>
                  <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                    Choose your storefront layout (full themes available in Phase 2).
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {(["MODERN", "MINIMAL"] as const).map((layout) => (
                      <button
                        key={layout}
                        onClick={() => setBranding((p) => ({ ...p, themeLayout: layout }))}
                        className="rounded-lg border-2 p-3 text-left transition-colors"
                        style={{
                          borderColor:
                            branding.themeLayout === layout
                              ? "var(--accent-brand)"
                              : "var(--border-default)",
                          backgroundColor:
                            branding.themeLayout === layout
                              ? "var(--accent-subtle)"
                              : "var(--card-bg)",
                        }}
                      >
                        <p
                          className="text-[12px] font-semibold"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {layout.charAt(0) + layout.slice(1).toLowerCase()}
                        </p>
                        <p
                          className="mt-0.5 text-[11px]"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {layout === "MODERN"
                            ? "Bold hero, featured collections"
                            : "Clean grid, minimal UI"}
                        </p>
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
                      Back
                    </Button>
                    <Button
                      onClick={handleComplete}
                      disabled={updateBranding.isPending}
                      className="flex-1"
                    >
                      {updateBranding.isPending ? "Saving…" : "Finish setup"}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Live Preview (steps 2 + 3 only) */}
          {(step === 2 || step === 3) && (
            <div>
              <p
                className="mb-2 text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--text-secondary)" }}
              >
                Preview
              </p>
              <LivePreview branding={branding} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
