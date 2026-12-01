"use client";

import React from "react";
import clsx from "clsx";
import { Check, Loader2 } from "lucide-react";

export type ButtonVariant =
  | "orange"
  | "blue"
  | "lime"
  | "yellow"
  | "mint"
  | "midnight"
  | "outline"
  | "ghost"
  | "danger";

export interface TactileButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "md" | "sm" | "xs" | "icon";
  isLoading?: boolean;
  isSuccess?: boolean;
  loadingLabel?: string;
  successLabel?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function TactileButton({
  variant = "orange",
  size = "md",
  isLoading = false,
  isSuccess = false,
  loadingLabel = "Saving...",
  successLabel = "Saved",
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: TactileButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={clsx(
        "vl-btn",
        `vl-btn-${variant}`,
        size !== "md" && `vl-btn-${size}`,
        isLoading && "is-loading",
        isSuccess && "is-success",
        className
      )}
      {...rest}
    >
      {isLoading ? (
        <>
          <Loader2 size={16} aria-hidden="true" style={{ animation: "vl-spin 0.8s linear infinite" }} />
          <span>{loadingLabel}</span>
        </>
      ) : isSuccess ? (
        <>
          <Check size={16} strokeWidth={3} aria-hidden="true" />
          <span>{successLabel}</span>
        </>
      ) : (
        <>
          {leftIcon && <span aria-hidden="true" style={{ display: "inline-flex" }}>{leftIcon}</span>}
          {children}
          {rightIcon && (
            <span aria-hidden="true" className="vl-btn-icon-move" style={{ display: "inline-flex" }}>
              {rightIcon}
            </span>
          )}
        </>
      )}
    </button>
  );
}
