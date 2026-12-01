import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded, listBills, toggleBillStatus } from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    ensureSeeded();
    const workspaceId = parseWorkspaceId(
      request.nextUrl.searchParams.get("workspaceId"),
      "personal"
    );
    const bills = listBills(workspaceId);
    const monthlyTotal = bills.reduce((s, b) => s + b.amount, 0);
    return NextResponse.json({
      bills,
      monthlyTotal,
      annualizedTotal: monthlyTotal * 12,
      dueSoonCount: bills.filter((b) => b.status !== "paid").length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    ensureSeeded();
    const body = await request.json();
    const schema = z.object({
      id: z.string().min(1),
      workspaceId: z.string().optional(),
      status: z.enum(["upcoming", "paid", "reminder"]),
    });
    const parsed = schema.parse(body);
    const workspaceId = parseWorkspaceId(parsed.workspaceId, "personal");
    return NextResponse.json(toggleBillStatus(parsed.id, workspaceId, parsed.status));
  } catch (error) {
    return handleApiError(error);
  }
}
