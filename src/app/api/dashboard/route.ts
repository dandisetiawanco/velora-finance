import { NextRequest, NextResponse } from "next/server";
import {
  ensureSeeded,
  getAccounts,
  getBudgetsWithSpending,
  getCategories,
  getDashboardSummary,
  listBills,
  listSavingsGoals,
} from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    ensureSeeded();
    const sp = request.nextUrl.searchParams;
    const workspaceId = parseWorkspaceId(sp.get("workspaceId"), "personal");
    const period = sp.get("period") || "2026-11";
    const months = Math.min(12, Math.max(3, Number.parseInt(sp.get("months") || "6", 10) || 6));

    const summary = getDashboardSummary(workspaceId, period, months);
    const accounts = getAccounts(workspaceId, false);
    const categories = getCategories(workspaceId);
    const budgets = getBudgetsWithSpending(workspaceId, period);
    const goals = listSavingsGoals(workspaceId);
    const bills = listBills(workspaceId);

    return NextResponse.json({
      summary,
      accounts,
      categories,
      budgets,
      goals,
      bills,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
