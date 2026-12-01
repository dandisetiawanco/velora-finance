import { NextRequest, NextResponse } from "next/server";
import {
  createSavingsGoal,
  ensureSeeded,
  getAccounts,
  listSavingsGoals,
} from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";
import { goalCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    ensureSeeded();
    const workspaceId = parseWorkspaceId(
      request.nextUrl.searchParams.get("workspaceId"),
      "personal"
    );
    const goals = listSavingsGoals(workspaceId);
    const accounts = getAccounts(workspaceId, false);
    const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
    const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
    const monthlyPace = goals
      .filter((g) => g.status === "active")
      .reduce((s, g) => s + g.monthlyPace, 0);

    return NextResponse.json({
      goals,
      accounts,
      totalSaved,
      totalTarget,
      monthlyPace,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    ensureSeeded();
    const body = await request.json();
    const parsed = goalCreateSchema.parse(body);
    return NextResponse.json(createSavingsGoal(parsed), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
