import { MatchHeader } from "@/components/match/match-header";
import { AuthForm } from "@/components/auth/auth-form";

export default function SignupPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <MatchHeader />
      <main className="flex flex-1 items-center justify-center p-4">
        <AuthForm mode="signup" />
      </main>
    </div>
  );
}
