import { NextRequest, NextResponse } from "next/server";
import { deleteBudget, ensureSeeded, updateBudget } from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";
import { budgetUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    ensureSeeded();
    const { id } = await context.params;
    const body = await request.json();
    const workspaceId = parseWorkspaceId(body.workspaceId, "personal");
    const parsed = budgetUpdateSchema.parse(body);
    return NextResponse.json(updateBudget(id, workspaceId, parsed));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    ensureSeeded();
    const { id } = await context.params;
    const workspaceId = parseWorkspaceId(
      request.nextUrl.searchParams.get("workspaceId"),
      "personal"
    );
    return NextResponse.json(deleteBudget(id, workspaceId));
  } catch (error) {
    return handleApiError(error);
  }
}
