"use client";

import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { HugeiconsIcon } from "@hugeicons/react";
import { LockPasswordIcon, Mail01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export type AuthFormValues = { email: string; password: string; name?: string };

interface AuthFieldsProps {
  isSignup: boolean;
  register: UseFormRegister<AuthFormValues>;
  errors: FieldErrors<AuthFormValues>;
}

export function AuthFields({ isSignup, register, errors }: AuthFieldsProps) {
  return (
    <FieldGroup>
      {isSignup && (
        <Field data-invalid={Boolean(errors.name) || undefined}>
          <FieldLabel htmlFor="name">
            <HugeiconsIcon icon={UserIcon} aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
            Name
          </FieldLabel>
          <Input id="name" autoComplete="name" placeholder="Virat Fan" aria-invalid={Boolean(errors.name) || undefined} {...register("name")} />
          <FieldError errors={[errors.name]} />
        </Field>
      )}
      <Field data-invalid={Boolean(errors.email) || undefined}>
        <FieldLabel htmlFor="email">
          <HugeiconsIcon icon={Mail01Icon} aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
          Email
        </FieldLabel>
        <Input id="email" type="email" autoComplete="email" spellCheck={false} placeholder="fan@krikbuzz.local" aria-invalid={Boolean(errors.email) || undefined} {...register("email")} />
        <FieldError errors={[errors.email]} />
      </Field>
      <Field data-invalid={Boolean(errors.password) || undefined}>
        <FieldLabel htmlFor="password">
          <HugeiconsIcon icon={LockPasswordIcon} aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
          Password
        </FieldLabel>
        <Input id="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} aria-invalid={Boolean(errors.password) || undefined} {...register("password")} />
        <FieldError errors={[errors.password]} />
      </Field>
    </FieldGroup>
  );
}
