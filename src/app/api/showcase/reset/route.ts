import { NextResponse } from "next/server";
import { resetWorkspaceGroup } from "@/db/seed-data";
import { handleApiError } from "@/lib/api-helpers";

export async function POST() {
  try {
    resetWorkspaceGroup("showcase");
    return NextResponse.json({
      ok: true,
      message: "Isolated showcase dataset reset to curated baseline.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
