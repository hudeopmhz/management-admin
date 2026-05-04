import { apiError } from "@/lib/api/responses";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ schoolId: string; invoiceId: string }> }
) {
  return apiError("FORBIDDEN", "Parents must submit payments from the parent dashboard.", 403);
}
