import { NextRequest, NextResponse } from "next/server";
import { createTransfer, ensureSeeded, listTransfers } from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";
import { transferCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    ensureSeeded();
    const workspaceId = parseWorkspaceId(
      request.nextUrl.searchParams.get("workspaceId"),
      "personal"
    );
    return NextResponse.json({ transfers: listTransfers(workspaceId) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    ensureSeeded();
    const body = await request.json();
    const parsed = transferCreateSchema.parse(body);
    const result = createTransfer(parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
