import { NextRequest, NextResponse } from "next/server";
import {
  createAccount,
  ensureSeeded,
  getAccounts,
  listTransfers,
} from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";
import { accountCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    ensureSeeded();
    const sp = request.nextUrl.searchParams;
    const workspaceId = parseWorkspaceId(sp.get("workspaceId"), "personal");
    const includeArchived = sp.get("includeArchived") === "true";
    const accounts = getAccounts(workspaceId, includeArchived);
    const transfers = listTransfers(workspaceId);
    const totalLiquidity = accounts
      .filter((a) => !a.isArchived && a.includeInTotal)
      .reduce((sum, a) => sum + a.balance, 0);

    return NextResponse.json({ accounts, transfers, totalLiquidity });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    ensureSeeded();
    const body = await request.json();
    const parsed = accountCreateSchema.parse(body);
    const result = createAccount(parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
