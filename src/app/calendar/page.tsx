"use client";

import React, { useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TactileButton } from "@/components/ui/TactileButton";
import { useVelora } from "@/features/VeloraContext";

interface CalEvent {
  day: string;
  weekday: string;
  items: Array<{
    badge: string;
    tone: "yellow" | "orange" | "blue" | "mint" | "red" | "lime" | "lavender";
    title: string;
    workspace: string;
    amountText: string;
    detail: string;
  }>;
}

const DECEMBER_SCHEDULE: CalEvent[] = [
  {
    day: "Dec 01",
    weekday: "TUE",
    items: [
      {
        badge: "- Bill: Internet 450k",
        tone: "yellow",
        title: "BizNet Fiber Internet (150 Mbps)",
        workspace: "Personal Workspace",
        amountText: "-Rp 450.000",
        detail: "Manual payment reminder (no auto-debit)",
      },
    ],
  },
  {
    day: "Dec 03",
    weekday: "THU",
    items: [
      {
        badge: "- Sub: Cloud 320k",
        tone: "orange",
        title: "Cloud Hosting & Object Storage",
        workspace: "Personal Workspace",
        amountText: "-Rp 320.000",
        detail: "Monthly software renewal",
      },
    ],
  },
  {
    day: "Dec 05",
    weekday: "SAT",
    items: [
      {
        badge: "$ INV-041 +16.5M",
        tone: "blue",
        title: "Invoice Due: INV-2026-041 (PT Nusantara Retail)",
        workspace: "Business Workspace",
        amountText: "+Rp 16.500.000",
        detail: "Web Platform Sprint 4 | Pending payment",
      },
      {
        badge: "- PLN Bill 380k",
        tone: "yellow",
        title: "Utility Bill Reminder: PLN Electricity",
        workspace: "Personal Workspace",
        amountText: "-Rp 380.000 est.",
        detail: "Manual payment reminder",
      },
    ],
  },
  {
    day: "Dec 10",
    weekday: "THU",
    items: [
      {
        badge: "+ Retainer 12.5M",
        tone: "mint",
        title: "Expected Monthly Retainer (PT Sinar Kreatif)",
        workspace: "Personal Workspace",
        amountText: "+Rp 12.500.000",
        detail: "Recurring monthly income estimate",
      },
      {
        badge: "! Laptop Debt 800k",
        tone: "red",
        title: "Laptop 0% Installment (7/12)",
        workspace: "Personal Workspace",
        amountText: "-Rp 800.000",
        detail: "Scheduled manual repayment",
      },
    ],
  },
  {
    day: "Dec 15",
    weekday: "TUE",
    items: [
      {
        badge: "* Emergency +3.5M",
        tone: "lime",
        title: "Emergency Fund Monthly Allocation",
        workspace: "Personal Workspace",
        amountText: "Rp 3.500.000",
        detail: "Goal savings allocation (non-expense)",
      },
    ],
  },
  {
    day: "Dec 20",
    weekday: "SUN",
    items: [
      {
        badge: "! Edu Loan 1.0M",
        tone: "lavender",
        title: "Personal Education Loan Installment",
        workspace: "Personal Workspace",
        amountText: "-Rp 1.000.000",
        detail: "Monthly debt repayment reminder",
      },
    ],
  },
  {
    day: "Dec 25",
    weekday: "FRI",
    items: [
      {
        badge: "- Rent Rp 2.80M",
        tone: "orange",
        title: "Apartemen Menteng Monthly Rent",
        workspace: "Personal Workspace",
        amountText: "-Rp 2.800.000",
        detail: "Fixed monthly lease obligation",
      },
    ],
  },
  {
    day: "Dec 28",
    weekday: "MON",
    items: [
      {
        badge: "+ Retainer 12.5M",
        tone: "mint",
        title: "Year-End Retainer Settlement",
        workspace: "Personal Workspace",
        amountText: "+Rp 12.500.000",
        detail: "Expected December closing inflow",
      },
    ],
  },
];

export default function CalendarPage() {
  const { openAddTransaction } = useVelora();
  const [selectedDay, setSelectedDay] = useState<string>("Dec 05");

  const active = DECEMBER_SCHEDULE.find((d) => d.day === selectedDay) ?? DECEMBER_SCHEDULE[2]!;

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Financial Calendar | December 2026 Schedule</h1>
          <p className="vl-subtitle">
            Every event pairs color with a symbol prefix (+ Income, - Bill, $ Invoice, * Goal, ! Debt) for accessible scanning.
          </p>
        </div>
        <TactileButton variant="orange" onClick={() => openAddTransaction({ tab: "expense" })}>
          + Log Entry
        </TactileButton>
      </div>

      <div className="vl-grid-main" style={{ alignItems: "start" }}>
        <div className="vl-card">
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>December 2026</h2>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              [+ Income] [- Bill/Sub] [$ Invoice Due] [* Goal] [! Debt]
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))",
              gap: 12,
            }}
          >
            {DECEMBER_SCHEDULE.map((slot) => {
              const isSelected = slot.day === selectedDay;
              return (
                <button
                  key={slot.day}
                  type="button"
                  onClick={() => setSelectedDay(slot.day)}
                  style={{
                    textAlign: "left",
                    padding: 14,
                    borderRadius: 14,
                    fontFamily: "inherit",
                    backgroundColor: isSelected ? "var(--surface-nav-active)" : "var(--surface-subtle)",
                    border: isSelected
                      ? "2px solid var(--brand-meta-blue)"
                      : "1px solid var(--border-default)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    color: "var(--text-primary)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                    <strong>{slot.day}</strong>
                    <span style={{ color: "var(--text-muted)", fontWeight: 700 }}>{slot.weekday}</span>
                  </div>
                  {slot.items.map((ev) => (
                    <StatusBadge key={ev.badge} tone={ev.tone}>
                      {ev.badge}
                    </StatusBadge>
                  ))}
                </button>
              );
            })}
          </div>
        </div>

        {/* Day Detail Panel matching FigCraft 12-01 */}
        <aside className="vl-card" aria-label="Selected day financial events">
          <div className="vl-label-upper" style={{ color: "var(--brand-meta-blue)" }}>
            DAY DETAIL PANEL | {active.day}, 2026
          </div>
          <h2 style={{ margin: "6px 0 14px", fontSize: 18, fontWeight: 800 }}>
            {active.items.length} Scheduled Financial Event{active.items.length === 1 ? "" : "s"}
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {active.items.map((ev) => (
              <div
                key={ev.title}
                className="vl-card"
                style={{
                  backgroundColor: "var(--surface-subtle)",
                  borderColor: ev.tone === "blue" ? "var(--brand-meta-blue)" : "var(--semantic-warning)",
                  borderWidth: 1.5,
                  padding: 14,
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 14 }}>{ev.title}</div>
                <div className="tabular-nums" style={{ fontWeight: 800, fontSize: 16, marginTop: 4 }}>
                  {ev.amountText}
                </div>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
                  {ev.workspace} | {ev.detail}
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
