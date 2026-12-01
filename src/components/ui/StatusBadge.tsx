"use client";

import React from "react";
import clsx from "clsx";

export type BadgeTone =
  | "mint"
  | "lime"
  | "yellow"
  | "orange"
  | "red"
  | "blue"
  | "lavender"
  | "neutral";

interface StatusBadgeProps {
  tone: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

export function StatusBadge({ tone, children, className }: StatusBadgeProps) {
  return <span className={clsx("vl-badge", `vl-badge-${tone}`, className)}>{children}</span>;
}
