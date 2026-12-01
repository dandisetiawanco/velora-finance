import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded, getPreferences, updatePreferences } from "@/services/finance-service";
import { handleApiError } from "@/lib/api-helpers";
import { preferencesUpdateSchema } from "@/lib/validation";

export async function GET() {
  try {
    ensureSeeded();
    return NextResponse.json(getPreferences());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    ensureSeeded();
    const body = await request.json();
    const parsed = preferencesUpdateSchema.parse(body);
    return NextResponse.json(updatePreferences(parsed));
  } catch (error) {
    return handleApiError(error);
  }
}
