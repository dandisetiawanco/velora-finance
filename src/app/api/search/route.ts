import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded, getGlobalSearchResults } from "@/services/finance-service";
import { handleApiError, parseWorkspaceId } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    ensureSeeded();
    const sp = request.nextUrl.searchParams;
    const workspaceId = parseWorkspaceId(sp.get("workspaceId"), "personal");
    const q = sp.get("q") || "";
    return NextResponse.json(getGlobalSearchResults(workspaceId, q));
  } catch (error) {
    return handleApiError(error);
  }
}
