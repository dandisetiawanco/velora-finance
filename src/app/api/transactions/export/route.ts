import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded, exportTransactionsCsv } from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    ensureSeeded();
    const sp = request.nextUrl.searchParams;
    const workspaceId = parseWorkspaceId(sp.get("workspaceId"), "personal");
    const csv = exportTransactionsCsv(workspaceId, {
      period: sp.get("period") ?? undefined,
      type: (sp.get("type") as "all" | "income" | "expense" | null) ?? "all",
      categoryId: sp.get("categoryId") ?? undefined,
      accountId: sp.get("accountId") ?? undefined,
      search: sp.get("search") ?? undefined,
    });
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="velora-${workspaceId}-transactions.csv"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
