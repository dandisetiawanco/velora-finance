import { NextRequest, NextResponse } from "next/server";
import {
  ensureSeeded,
  recordSavingsContribution,
  updateSavingsGoal,
} from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";
import { goalContributionSchema, goalUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    ensureSeeded();
    const { id } = await context.params;
    const body = await request.json();
    const workspaceId = parseWorkspaceId(body.workspaceId, "personal");
    const parsed = goalUpdateSchema.parse(body);
    return NextResponse.json(updateSavingsGoal(id, workspaceId, parsed));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    ensureSeeded();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = goalContributionSchema.parse(body);
    return NextResponse.json(recordSavingsContribution(id, parsed), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
