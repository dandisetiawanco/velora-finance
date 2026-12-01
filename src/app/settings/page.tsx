"use client";

import React, { useState } from "react";
import { RefreshCw } from "lucide-react";
import { useVelora } from "@/features/VeloraContext";
import { TactileButton } from "@/components/ui/TactileButton";
import type { ThemeMode } from "@/types/finance";

export default function SettingsPage() {
  const { theme, setTheme, bumpDataVersion, pushToast } = useVelora();
  const [displayName, setDisplayName] = useState("Dandi Setiawan (NGOPREK DIGITAL)");
  const [currency, setCurrency] = useState("IDR");
  const [resetting, setResetting] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme, currency }),
    }).catch(() => {});
    pushToast("Preferences saved", `Appearance set to ${theme} mode, currency ${currency}.`, "success");
  };

  const handleResetShowcase = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/showcase/reset", { method: "POST" });
      if (res.ok) {
        bumpDataVersion();
        pushToast(
          "Showcase dataset reset",
          "Isolated showcase records restored without touching your personal workspace.",
          "success"
        );
      }
    } finally {
      setResetting(false);
    }
  };

  const themeOptions: Array<{
    mode: ThemeMode;
    title: string;
    subtitle: string;
    bg: string;
    cardBg: string;
    text: string;
  }> = [
    {
      mode: "light",
      title: "Light Mode",
      subtitle: "Cloud #F4F7FC + Pure White cards",
      bg: "#F4F7FC",
      cardBg: "#FFFFFF",
      text: "#101828",
    },
    {
      mode: "dark",
      title: "Dark Mode (Deep Space)",
      subtitle: "Deep Navy #080E1C + Vivid Orange CTAs",
      bg: "#080E1C",
      cardBg: "#111B2C",
      text: "#F5F8FF",
    },
    {
      mode: "system",
      title: "System Appearance",
      subtitle: "Automatically matches macOS Light / Dark",
      bg: "linear-gradient(135deg, #F4F7FC 50%, #080E1C 50%)",
      cardBg: "#18263C",
      text: "#F5F8FF",
    },
  ];

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Settings | Profile, Currency &amp; Appearance</h1>
          <p className="vl-subtitle">
            Manage appearance mode, local formatting preferences, and isolated showcase reset controls.
          </p>
        </div>
        <TactileButton variant="orange" onClick={handleSave}>
          Save Changes
        </TactileButton>
      </div>

      {/* Profile & Regional Preferences matching FigCraft 13-01 */}
      <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <section className="vl-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 17.5, fontWeight: 800 }}>
            Personal Profile &amp; Regional Preferences
          </h2>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
            <div className="vl-field">
              <label htmlFor="set-name" className="vl-label">
                Display Name
              </label>
              <input
                id="set-name"
                className="vl-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <div className="vl-field">
              <label htmlFor="set-curr" className="vl-label">
                Default Currency (No Live FX Feeds)
              </label>
              <select
                id="set-curr"
                className="vl-select"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                <option value="IDR">IDR (Rp) - Indonesian Rupiah (Default)</option>
                <option value="USD">USD ($) - Conceptual label only</option>
                <option value="SGD">SGD (S$) - Conceptual label only</option>
              </select>
            </div>
          </div>

          <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            Active Workspaces: <strong>Personal Finance</strong> + <strong>Ngoprek Digital Studio (Business)</strong> | Tabular Numerals: Always On
          </div>
        </section>

        {/* Appearance Theme Switcher matching FigCraft 13-01 */}
        <section className="vl-card">
          <h2 style={{ margin: "0 0 14px", fontSize: 17.5, fontWeight: 800 }}>
            Appearance Theme Switcher (Light / Dark / System)
          </h2>

          <div className="vl-grid-3" style={{ marginBottom: 0 }}>
            {themeOptions.map((opt) => {
              const active = theme === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => setTheme(opt.mode)}
                  aria-pressed={active}
                  style={{
                    textAlign: "left",
                    padding: 16,
                    borderRadius: 16,
                    fontFamily: "inherit",
                    background: opt.mode === "dark" ? "#080E1C" : "var(--surface-subtle)",
                    color: opt.mode === "dark" ? "#F5F8FF" : "var(--text-primary)",
                    border: active
                      ? "2.5px solid var(--brand-meta-blue)"
                      : "1.5px solid var(--border-default)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      height: 62,
                      borderRadius: 10,
                      background: opt.bg,
                      border: "1px solid var(--border-default)",
                      padding: 10,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span
                      style={{
                        width: 48,
                        height: 14,
                        borderRadius: 5,
                        backgroundColor: "#0866FF",
                      }}
                    />
                    <span
                      style={{
                        width: 26,
                        height: 14,
                        borderRadius: 5,
                        backgroundColor: "#FF7139",
                      }}
                    />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 15 }}>
                      {opt.title} {active ? "(Active)" : ""}
                    </div>
                    <div
                      style={{
                        fontSize: 12.5,
                        color: opt.mode === "dark" ? "#A4B4CC" : "var(--text-secondary)",
                        marginTop: 2,
                      }}
                    >
                      {opt.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </form>

      {/* Accessibility & Isolated Showcase Controls */}
      <section className="vl-grid-2" style={{ marginTop: 18 }}>
        <div className="vl-card">
          <h2 style={{ margin: "0 0 10px", fontSize: 16.5, fontWeight: 800 }}>
            Accessibility &amp; Reduced Motion
          </h2>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.7 }}>
            <li>Respect OS prefers-reduced-motion: Active automatically</li>
            <li>High-contrast keyboard focus outlines (2.5px Meta Blue): Always On</li>
            <li>Non-color-only status symbols (+, !, x, *): Always On</li>
            <li>Local SQLite storage only: No third-party tracking or bank credential storage</li>
          </ul>
        </div>

        <div className="vl-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
          <div>
            <h2 style={{ margin: "0 0 8px", fontSize: 16.5, fontWeight: 800 }}>
              Isolated Showcase Dataset Control
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)" }}>
              Reset the dedicated TikTok Showcase dataset back to its clean curated baseline without altering your Personal or Business demo entries.
            </p>
          </div>
          <div>
            <TactileButton
              variant="outline"
              size="sm"
              isLoading={resetting}
              leftIcon={<RefreshCw size={15} />}
              onClick={handleResetShowcase}
            >
              Reset Isolated Showcase Data
            </TactileButton>
          </div>
        </div>
      </section>
    </div>
  );
}
