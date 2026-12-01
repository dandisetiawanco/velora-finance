import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded, listDebts, recordDebtPayment } from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    ensureSeeded();
    const workspaceId = parseWorkspaceId(
      request.nextUrl.searchParams.get("workspaceId"),
      "personal"
    );
    const debts = listDebts(workspaceId);
    const totalRemaining = debts.reduce((s, d) => s + d.remainingPrincipal, 0);
    const totalOriginal = debts.reduce((s, d) => s + d.originalPrincipal, 0);
    const monthlyPlan = debts.reduce((s, d) => s + d.monthlyPayment, 0);
    const paidOffPercent =
      totalOriginal > 0
        ? Math.round(((totalOriginal - totalRemaining) * 1000) / totalOriginal) / 10
        : 0;

    return NextResponse.json({
      debts,
      totalRemaining,
      totalOriginal,
      monthlyPlan,
      paidOffPercent,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    ensureSeeded();
    const body = await request.json();
    const parsed = z
      .object({
        id: z.string().min(1),
        workspaceId: z.string().optional(),
        amount: z.number().int().positive(),
      })
      .parse(body);
    const workspaceId = parseWorkspaceId(parsed.workspaceId, "personal");
    return NextResponse.json(recordDebtPayment(parsed.id, workspaceId, parsed.amount));
  } catch (error) {
    return handleApiError(error);
  }
}
