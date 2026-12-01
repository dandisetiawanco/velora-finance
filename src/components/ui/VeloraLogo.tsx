"use client";

import React from "react";

interface VeloraLogoProps {
  variant?: "light" | "dark" | "on-blue" | "auto";
  compact?: boolean;
  size?: number;
}

/**
 * Original VELORA geometric faceted V mark and wordmark extracted directly
 * from VELORA-Financial-Intelligence.figcraft (01-brand-identity-logos.svg & VELORA-app-icon.svg).
 */
export function VeloraLogo({
  variant = "auto",
  compact = false,
  size = 28,
}: VeloraLogoProps) {
  const isOnBlue = variant === "on-blue";
  const isDark = variant === "dark";

  const leftArmFill = isOnBlue
    ? "#FFFFFF"
    : isDark
    ? "#60A5FA"
    : "var(--velora-logo-left, #0866FF)";
  const rightArmFill = isOnBlue
    ? "#9BCBFF"
    : isDark
    ? "#BDF478"
    : "var(--velora-logo-right, #0047C7)";
  const textFill = isOnBlue
    ? "#FFFFFF"
    : isDark
    ? "#F5F8FF"
    : "var(--text-primary)";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: Math.round(size * 0.34),
        lineHeight: 1,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 264 252"
        fill="none"
        role="img"
        aria-label="VELORA logo mark"
      >
        {/* Left ascending facet */}
        <path d="M4 4L86 4L150 206L98 250L4 4Z" fill={leftArmFill} />
        {/* Right ascending facet */}
        <path d="M98 250L176 4L260 4L158 250L98 250Z" fill={rightArmFill} />
        {/* Vivid Orange kinetic corner accent */}
        <path d="M200 4L260 4L236 66L200 4Z" fill="#FF7139" />
      </svg>
      {!compact && (
        <span
          style={{
            fontSize: Math.round(size * 0.88),
            fontWeight: 800,
            letterSpacing: "-0.04em",
            color: textFill,
            display: "inline-flex",
            alignItems: "baseline",
          }}
        >
          velora
          <span
            style={{
              color: "#FF7139",
              marginLeft: 1,
            }}
          >
            .
          </span>
        </span>
      )}
    </span>
  );
}
