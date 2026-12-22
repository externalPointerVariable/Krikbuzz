"use client";

import Link from "next/link";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  const { user, clearAuth } = useAuthStore();

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Krikbuzz Live</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {user ? (
            <>
              <p className="text-sm text-muted-foreground">
                Signed in as <span className="font-medium text-foreground">{user.name}</span> ({user.role})
              </p>
              <Button variant="outline" onClick={clearAuth}>
                Log out
              </Button>
            </>
          ) : (
            <div className="flex gap-3">
              <Link href="/login" className="flex-1">
                <Button className="w-full">Log in</Button>
              </Link>
              <Link href="/signup" className="flex-1">
                <Button variant="outline" className="w-full">Sign up</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
