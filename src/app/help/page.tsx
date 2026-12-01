"use client";

import React from "react";
import Link from "next/link";
import { Keyboard, ShieldCheck } from "lucide-react";

export default function HelpPage() {
  const shortcuts = [
    { keys: "Cmd + K / Ctrl + K", action: "Open Global Search & Command Palette" },
    { keys: "Tab / Shift + Tab", action: "Move keyboard focus across controls in visual order" },
    { keys: "Enter / Space", action: "Activate focused buttons, toggles, or navigation links" },
    { keys: "Escape", action: "Close active modal, transaction drawer, or command palette" },
  ];

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Help Center &amp; Keyboard Guide</h1>
          <p className="vl-subtitle">
            Operational transparency, keyboard navigation shortcuts, and studio attribution.
          </p>
        </div>
        <Link href="/showcase" className="vl-btn vl-btn-orange">
          Open Showcase Mode
        </Link>
      </div>

      <section className="vl-grid-2">
        <div className="vl-card">
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <Keyboard size={18} color="var(--brand-meta-blue)" aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Keyboard Shortcuts</h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {shortcuts.map((s) => (
              <div
                key={s.keys}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 12px",
                  borderRadius: 11,
                  background: "var(--surface-subtle)",
                }}
              >
                <span style={{ fontSize: 13.5, fontWeight: 600 }}>{s.action}</span>
                <span className="vl-kbd">{s.keys}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="vl-card">
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <ShieldCheck size={18} color="var(--semantic-income)" aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Product Scope &amp; Honesty</h2>
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.7 }}>
            <li>All financial entries are persisted locally in SQLite using exact integer IDR arithmetic.</li>
            <li>Accounts are manually tracked; VELORA does not connect to live banking APIs.</li>
            <li>Velora Intelligence operates as a deterministic local rule-based preview without external AI keys.</li>
            <li>Business Studio is a simplified management module and not an audited statutory tax system.</li>
          </ul>
          <div
            className="vl-card-yellow"
            style={{ marginTop: 16, padding: "14px 16px" }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.05em" }}>ENGINEERED BY</div>
            <div style={{ fontSize: 17, fontWeight: 800, marginTop: 2 }}>NGOPREK DIGITAL</div>
            <div style={{ fontSize: 13, marginTop: 2 }}>
              Connect. Collaborate. Create. |{" "}
              <a
                href="https://www.ngoprekdigital.site/"
                target="_blank"
                rel="noreferrer"
                style={{ color: "#0047C7", fontWeight: 700 }}
              >
                ngoprekdigital.site
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
