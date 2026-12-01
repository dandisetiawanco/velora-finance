"use client";

import React from "react";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { TactileButton } from "./TactileButton";

export function LoadingPanel({ label = "Loading financial ledger..." }: { label?: string }) {
  return (
    <div
      className="vl-card"
      role="status"
      aria-live="polite"
      style={{ display: "flex", flexDirection: "column", gap: 14, padding: 24 }}
    >
      <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-secondary)" }}>
        {label}
      </div>
      <div className="vl-skeleton" style={{ height: 26, width: "42%" }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        <div className="vl-skeleton" style={{ height: 92 }} />
        <div className="vl-skeleton" style={{ height: 126 }} />
        <div className="vl-skeleton" style={{ height: 74 }} />
        <div className="vl-skeleton" style={{ height: 112 }} />
      </div>
    </div>
  );
}

export function ErrorPanel({
  title = "Could not load workspace data",
  message = "Local workspace data failed to load. Your saved SQLite records remain unchanged.",
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="vl-card vl-card-border-red"
      role="alert"
      style={{ display: "flex", flexDirection: "column", gap: 12, padding: 24 }}
    >
      <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
        <span className="vl-badge vl-badge-red">
          <AlertCircle size={13} aria-hidden="true" />
          ERROR
        </span>
      </div>
      <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{title}</h2>
      <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)", maxWidth: 520 }}>
        {message}
      </p>
      {onRetry && (
        <div>
          <TactileButton
            variant="blue"
            size="sm"
            onClick={onRetry}
            leftIcon={<RefreshCw size={15} />}
          >
            Retry Sync
          </TactileButton>
        </div>
      )}
    </div>
  );
}

export function EmptyPanel({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div
      className="vl-card"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 12,
        padding: 28,
      }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          background: "var(--brand-glacier-blue)",
          color: "var(--brand-meta-blue)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Inbox size={20} aria-hidden="true" />
      </div>
      <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{title}</h2>
      <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)", maxWidth: 480 }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <TactileButton variant="orange" size="sm" onClick={onAction}>
          {actionLabel}
        </TactileButton>
      )}
    </div>
  );
}
