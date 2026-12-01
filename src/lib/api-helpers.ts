import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { workspaceIdSchema } from "./validation";
import type { WorkspaceId } from "@/types/finance";

export function parseWorkspaceId(raw: string | null | undefined, fallback: WorkspaceId = "personal"): WorkspaceId {
  const parsed = workspaceIdSchema.safeParse(raw);
  return parsed.success ? parsed.data : fallback;
}

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: error.issues[0]?.message ?? "Validation failed",
        issues: error.issues,
      },
      { status: 400 }
    );
  }
  const message = error instanceof Error ? error.message : "Unexpected server error";
  const status =
    message.includes("not found") || message.includes("missing")
      ? 404
      : message.includes("Insufficient") ||
        message.includes("Invalid") ||
        message.includes("Cannot") ||
        message.includes("must")
      ? 400
      : 500;
  return NextResponse.json({ error: message }, { status });
}
