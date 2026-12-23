"use client";

import { useState, type FormEvent } from "react";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function AskBox() {
  const { token } = useAuthStore();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!question.trim() || !token) return;
    setLoading(true);
    const res = await fetch("/api/matches/demo/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ question }),
    });
    const data = await res.json();
    setLoading(false);
    setAnswer(res.ok ? data.answer : data.error || "Could not answer");
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Ask Match AI</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <form onSubmit={onSubmit} className="flex gap-2">
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={token ? "e.g. What is the run rate?" : "Log in to ask"}
            disabled={!token || loading}
          />
          <Button type="submit" disabled={!token || loading}>
            {loading ? "..." : "Ask"}
          </Button>
        </form>
        {answer && <p className="text-sm text-muted-foreground">{answer}</p>}
      </CardContent>
    </Card>
  );
}
