import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded, getPreferences } from "@/services/finance-service";
import { getIntelligenceProvider } from "@/services/intelligence-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";

const querySchema = z.object({
  workspaceId: z.string().optional(),
  query: z.string().trim().min(2, "Enter a question about your ledger").max(260),
  period: z.string().optional().default("2026-11"),
  permissions: z
    .object({
      personalTransactions: z.boolean(),
      monthlyBudgets: z.boolean(),
      savingsGoals: z.boolean(),
      businessWorkspace: z.boolean(),
    })
    .optional(),
});

export async function POST(request: NextRequest) {
  try {
    ensureSeeded();
    const body = await request.json();
    const parsed = querySchema.parse(body);
    const workspaceId = parseWorkspaceId(parsed.workspaceId, "personal");
    const prefs = getPreferences();
    const provider = getIntelligenceProvider();
    const response = await provider.answerQuery({
      workspaceId,
      query: parsed.query,
      period: parsed.period,
      permissions: parsed.permissions ?? prefs.aiPermissions,
    });
    return NextResponse.json(response);
  } catch (error) {
    return handleApiError(error);
  }
}
