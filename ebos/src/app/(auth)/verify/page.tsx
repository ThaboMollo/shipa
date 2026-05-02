"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "~/trpc/react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

function VerifyForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const pending = params.get("pending");
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");

  const verify = api.auth.verifyEmail.useMutation({
    onSuccess: () => {
      setStatus("success");
      setTimeout(() => router.push("/login"), 2000);
    },
    onError: () => setStatus("error"),
  });

  useEffect(() => {
    if (token && status === "idle") {
      setStatus("loading");
      verify.mutate({ token });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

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
        <Card className="w-full max-w-sm text-center">
          <CardHeader>
            <CardTitle className="text-[15px]">
              {pending
                ? "Check your email"
                : status === "success"
                  ? "Email verified!"
                  : status === "error"
                    ? "Verification failed"
                    : "Verifying…"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className="text-[13px]"
              style={{ color: "var(--text-secondary)" }}
            >
              {pending &&
                "We sent a verification link to your email. Click it to activate your account."}
              {status === "success" &&
                "Your email is verified. Redirecting to login…"}
              {status === "error" &&
                "This link is invalid or has expired. Please register again."}
              {status === "loading" && "Verifying your email…"}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyForm />
    </Suspense>
  );
}
