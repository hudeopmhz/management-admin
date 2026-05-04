import { NextResponse } from "next/server";

export function apiError(code: string, message: string, status: number) {
  return NextResponse.json(
    {
      error: {
        code,
        message
      }
    },
    { status }
  );
}

export function mapGuardError(error: unknown) {
  if (!(error instanceof Error)) {
    return apiError("INTERNAL_ERROR", "Unexpected error", 500);
  }

  if (error.message === "AUTH_REQUIRED") {
    return apiError("AUTH_REQUIRED", "Authentication is required.", 401);
  }

  if (error.message === "TENANT_MISMATCH") {
    return apiError("TENANT_MISMATCH", "School context mismatch.", 403);
  }

  if (error.message === "FORBIDDEN") {
    return apiError("FORBIDDEN", "You do not have permission.", 403);
  }

  return apiError("INTERNAL_ERROR", error.message, 500);
}
