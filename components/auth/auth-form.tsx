"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useShallow } from "zustand/react/shallow";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, Login01Icon, UserAdd01Icon } from "@hugeicons/core-free-icons";
import { loginSchema, signupSchema } from "@/lib/auth/schemas";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { AuthFields, type AuthFormValues } from "./auth-fields";
import { AlreadySignedInCard, AuthCheckingCard } from "./auth-status";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const { user, authStatus, setAuth, clearAuth } = useAuthStore(
    useShallow((s) => ({ user: s.user, authStatus: s.authStatus, setAuth: s.setAuth, clearAuth: s.clearAuth })),
  );
  const [serverError, setServerError] = useState<string | null>(null);
  const isSignup = mode === "signup";
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<AuthFormValues>({ resolver: zodResolver(isSignup ? signupSchema : loginSchema) });

  async function onSubmit(values: AuthFormValues) {
    setServerError(null);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || "Request failed");
        return;
      }
      setAuth(data.token, data.user);
      router.push("/");
    } catch {
      setServerError("Network error — please try again.");
    }
  }

  if (authStatus === "checking") return <AuthCheckingCard />;
  if (authStatus === "authenticated" && user) return <AlreadySignedInCard user={user} onLogout={clearAuth} />;

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HugeiconsIcon icon={isSignup ? UserAdd01Icon : Login01Icon} aria-hidden="true" className="size-4 shrink-0 text-primary" />
          <span>{isSignup ? "Create Fan Account" : "Sign In"}</span>
        </CardTitle>
        <CardDescription>
          {isSignup ? "Join live predictions and match chat." : "Welcome back to Krikbuzz Live."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <AuthFields isSignup={isSignup} register={register} errors={errors} />
          {serverError && (
            <Alert variant="destructive">
              <HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Spinner data-icon="inline-start" /> : <HugeiconsIcon icon={isSignup ? UserAdd01Icon : Login01Icon} data-icon="inline-start" aria-hidden="true" />}
            {isSubmitting ? "Please wait…" : isSignup ? "Sign Up" : "Log In"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center bg-transparent text-xs text-muted-foreground">
        {isSignup ? "Already have an account? " : "New to Krikbuzz? "}
        <Link href={isSignup ? "/login" : "/signup"} className="ml-1 text-primary underline">
          {isSignup ? "Log in" : "Sign up"}
        </Link>
      </CardFooter>
    </Card>
  );
}
