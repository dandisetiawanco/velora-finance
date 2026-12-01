import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded, updateInvoiceStatus } from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";
import { invoiceStatusUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    ensureSeeded();
    const { id } = await context.params;
    const body = await request.json();
    const workspaceId = parseWorkspaceId(body.workspaceId, "business");
    const parsed = invoiceStatusUpdateSchema.parse(body);
    return NextResponse.json(
      updateInvoiceStatus(id, workspaceId, parsed.status, parsed.paidDate)
    );
  } catch (error) {
    return handleApiError(error);
  }
}
