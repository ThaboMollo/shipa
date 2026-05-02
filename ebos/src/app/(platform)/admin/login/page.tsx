"use client";

import { Suspense, useState } from "react";
import { signIn, signOut, getSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";

const ADMIN_RED = "#ef4444";

function AdminLoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid credentials.");
        return;
      }

      const session = await getSession();
      if (session?.user?.role !== "PLATFORM_ADMIN") {
        await signOut({ redirect: false });
        setError("Access denied. This login is for platform administrators only.");
        return;
      }

      const raw = params.get("callbackUrl") ?? "/admin";
      const callbackUrl = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/admin";
      router.push(callbackUrl);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen" style={{ backgroundColor: "var(--content-bg)" }}>
      {/* Wordmark — top-left */}
      <div className="absolute left-6 top-6 flex items-center gap-2">
        <div
          className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-black text-white"
          style={{ backgroundColor: ADMIN_RED }}
        >
          E
        </div>
        <span className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
          EBOS
        </span>
        <Badge
          className="ml-1 text-[9px] font-bold"
          style={{ backgroundColor: ADMIN_RED, color: "#fff", border: "none" }}
        >
          ADMIN
        </Badge>
      </div>
      {/* Centered card */}
      <div className="flex min-h-screen items-center justify-center px-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle className="text-[15px]">Platform Administration</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
              {error && (
                <p className="text-[12px]" style={{ color: "var(--danger)" }}>
                  {error}
                </p>
              )}
              <Button
                type="submit"
                className="w-full"
                disabled={loading}
              >
                {loading ? "Signing in…" : "Sign in"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" style={{ backgroundColor: "var(--content-bg)" }} />}>
      <AdminLoginForm />
    </Suspense>
  );
}
