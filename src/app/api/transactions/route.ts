import { NextRequest, NextResponse } from "next/server";
import {
  createTransaction,
  ensureSeeded,
  getAccounts,
  getCategories,
  listTransactions,
} from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";
import { transactionCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    ensureSeeded();
    const sp = request.nextUrl.searchParams;
    const workspaceId = parseWorkspaceId(sp.get("workspaceId"), "personal");

    const data = listTransactions(workspaceId, {
      search: sp.get("search") ?? undefined,
      type: (sp.get("type") as "all" | "income" | "expense" | null) ?? "all",
      categoryId: sp.get("categoryId") ?? undefined,
      accountId: sp.get("accountId") ?? undefined,
      period: sp.get("period") ?? undefined,
      startDate: sp.get("startDate") ?? undefined,
      endDate: sp.get("endDate") ?? undefined,
      sortBy:
        (sp.get("sortBy") as "date_desc" | "date_asc" | "amount_desc" | "amount_asc" | null) ??
        "date_desc",
      page: Number.parseInt(sp.get("page") || "1", 10) || 1,
      pageSize: Number.parseInt(sp.get("pageSize") || "10", 10) || 10,
    });

    return NextResponse.json({
      ...data,
      accounts: getAccounts(workspaceId, false),
      categories: getCategories(workspaceId),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    ensureSeeded();
    const body = await request.json();
    const parsed = transactionCreateSchema.parse(body);
    const result = createTransaction(parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
