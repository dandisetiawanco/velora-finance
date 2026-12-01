import { NextRequest, NextResponse } from "next/server";
import {
  createBudget,
  ensureSeeded,
  getBudgetsWithSpending,
  getCategories,
  listBills,
} from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";
import { budgetCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    ensureSeeded();
    const sp = request.nextUrl.searchParams;
    const workspaceId = parseWorkspaceId(sp.get("workspaceId"), "personal");
    const period = sp.get("period") || "2026-11";
    const budgets = getBudgetsWithSpending(workspaceId, period);
    const categories = getCategories(workspaceId).filter((c) => c.type === "expense");
    const bills = listBills(workspaceId);
    const totalAllocated = budgets.reduce((s, b) => s + b.amount, 0);
    const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);

    return NextResponse.json({
      period,
      budgets,
      categories,
      bills,
      totalAllocated,
      totalSpent,
      remaining: totalAllocated - totalSpent,
      overCount: budgets.filter((b) => b.state === "exceeded").length,
      nearLimitCount: budgets.filter((b) => b.state === "near_limit").length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    ensureSeeded();
    const body = await request.json();
    const parsed = budgetCreateSchema.parse(body);
    const result = createBudget(parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
