import { NextRequest, NextResponse } from "next/server";
import {
  deleteTransaction,
  duplicateTransaction,
  ensureSeeded,
  updateTransaction,
} from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";
import { transactionCreateSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    ensureSeeded();
    const { id } = await context.params;
    const body = await request.json();
    const workspaceId = parseWorkspaceId(body.workspaceId, "personal");
    const parsed = transactionCreateSchema.partial().parse(body);
    const result = updateTransaction(id, workspaceId, parsed);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    ensureSeeded();
    const { id } = await context.params;
    const workspaceId = parseWorkspaceId(
      request.nextUrl.searchParams.get("workspaceId"),
      "personal"
    );
    const result = deleteTransaction(id, workspaceId);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    ensureSeeded();
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const workspaceId = parseWorkspaceId(body.workspaceId, "personal");
    const result = duplicateTransaction(id, workspaceId);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
