"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, signupSchema } from "@/lib/auth/schemas";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Mode = "login" | "signup";
type FormValues = { email: string; password: string; name?: string };

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [serverError, setServerError] = useState<string | null>(null);
  const isSignup = mode === "signup";
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(isSignup ? signupSchema : loginSchema) });

  async function onSubmit(values: FormValues) {
    setServerError(null);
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
  }

  return (
    <Card className="w-full max-w-sm rounded-[20px] border-[#2C4563] bg-[#131C2E] text-[#EEF2F8]">
      <CardHeader>
        <CardTitle className="text-xl">{isSignup ? "Create Fan Account" : "Sign In"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          {isSignup && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name" className="text-[#AAB8CE]">Name</Label>
              <Input id="name" placeholder="Virat Fan" className="border-[#2C4563] bg-[#0B1220] text-[#EEF2F8]" {...register("name")} />
              {errors.name && <p className="text-xs text-[#FF6B5E]">{errors.name.message}</p>}
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email" className="text-[#AAB8CE]">Email</Label>
            <Input id="email" type="email" placeholder="fan@krikbuzz.local" className="border-[#2C4563] bg-[#0B1220] text-[#EEF2F8]" {...register("email")} />
            {errors.email && <p className="text-xs text-[#FF6B5E]">{errors.email.message}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="password" className="text-[#AAB8CE]">Password</Label>
            <Input id="password" type="password" className="border-[#2C4563] bg-[#0B1220] text-[#EEF2F8]" {...register("password")} />
            {errors.password && <p className="text-xs text-[#FF6B5E]">{errors.password.message}</p>}
          </div>
          {serverError && <p className="text-xs text-[#FF6B5E]">{serverError}</p>}
          <Button type="submit" disabled={isSubmitting} className="bg-[#C6F24E] font-semibold text-[#0B1220] hover:bg-[#d4f76f]">
            {isSubmitting ? "Please wait..." : isSignup ? "Sign Up" : "Log In"}
          </Button>
          <p className="text-center text-xs text-[#AAB8CE]">
            {isSignup ? "Already have an account? " : "New to Krikbuzz? "}
            <Link href={isSignup ? "/login" : "/signup"} className="text-[#C6F24E] underline">
              {isSignup ? "Log in" : "Sign up"}
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
