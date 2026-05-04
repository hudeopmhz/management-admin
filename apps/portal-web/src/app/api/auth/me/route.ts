import { NextResponse } from "next/server";
import { getAuthMe } from "@/lib/auth/me";

export async function GET() {
  const payload = await getAuthMe();

  if (!payload) {
    return NextResponse.json(
      {
        error: {
          code: "AUTH_REQUIRED",
          message: "Authentication is required."
        }
      },
      { status: 401 }
    );
  }

  return NextResponse.json({ data: payload });
}
