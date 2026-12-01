import { NextRequest, NextResponse } from "next/server";
import {
  createInvoice,
  ensureSeeded,
  listClientsWithTotals,
  listInvoicesWithItems,
} from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";
import { invoiceCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    ensureSeeded();
    const rawWs = request.nextUrl.searchParams.get("workspaceId");
    const workspaceId =
      rawWs === "showcase-business" || rawWs === "showcase-personal"
        ? "showcase-business"
        : parseWorkspaceId(rawWs, "business") === "personal"
        ? "business"
        : parseWorkspaceId(rawWs, "business");

    const invoices = listInvoicesWithItems(workspaceId);
    const clients = listClientsWithTotals(workspaceId);
    return NextResponse.json({ workspaceId, invoices, clients });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    ensureSeeded();
    const body = await request.json();
    const parsed = invoiceCreateSchema.parse(body);
    const result = createInvoice(parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
