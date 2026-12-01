import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded, updateAccount } from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";
import { accountUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    ensureSeeded();
    const { id } = await context.params;
    const body = await request.json();
    const workspaceId = parseWorkspaceId(body.workspaceId, "personal");
    const parsed = accountUpdateSchema.parse(body);
    const result = updateAccount(id, workspaceId, parsed);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
