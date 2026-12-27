import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guards";

export async function GET(req: Request) {
  const auth = await requireUser(req);
  if (auth.error) return auth.error;
  return NextResponse.json({ user: auth.user }, { status: 200 });
}
