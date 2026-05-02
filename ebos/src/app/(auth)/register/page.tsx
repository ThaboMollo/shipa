"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    storeName: "",
  });
  const [error, setError] = useState("");

  const register = api.auth.register.useMutation({
    onMutate: () => setError(""),
    onSuccess: () => router.push("/verify?pending=true"),
    onError: (e) => setError(e.message),
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  return (
    <div className="relative min-h-screen" style={{ backgroundColor: "var(--content-bg)" }}>
      {/* Wordmark — top-left */}
      <div className="absolute left-6 top-6 flex items-center gap-2">
        <div
          className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-black text-white"
          style={{ backgroundColor: "var(--accent)" }}
        >
          E
        </div>
        <span className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
          EBOS
        </span>
      </div>
      {/* Centered card */}
      <div className="flex min-h-screen items-center justify-center px-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle className="text-[15px]">Create your store</CardTitle>
            <CardDescription className="text-[13px]">
              Start your EBOS free trial — no card required.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                register.mutate(form);
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="name">Your name</Label>
                <Input
                  id="name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="storeName">Store name</Label>
                <Input
                  id="storeName"
                  name="storeName"
                  value={form.storeName}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  minLength={8}
                  autoComplete="new-password"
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
                disabled={register.isPending}
              >
                {register.isPending ? "Creating store…" : "Create store"}
              </Button>
            </form>
            <p
              className="mt-4 text-center text-[12px]"
              style={{ color: "var(--text-secondary)" }}
            >
              Already have a store?{" "}
              <Link href="/login" style={{ color: "var(--accent)" }}>
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
