"use client";

import React, { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatIDR, formatIDRShortComma } from "@/lib/money";
import type { CategoryBreakdownItem } from "@/types/finance";

interface SpendingDonutChartProps {
  items: CategoryBreakdownItem[];
  totalSpent: number;
}

export function SpendingDonutChart({ items, totalSpent }: SpendingDonutChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (items.length === 0) {
    return (
      <div style={{ padding: "24px 0", fontSize: 13.5, color: "var(--text-muted)" }}>
        No expenses recorded for this month yet.
      </div>
    );
  }

  const activeItem = activeIndex !== null ? items[activeIndex] : null;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "144px minmax(0, 1fr)",
        gap: 14,
        alignItems: "center",
      }}
    >
      <div
        role="img"
        aria-label={`Donut chart showing spending breakdown totaling ${formatIDR(totalSpent)}`}
        style={{ position: "relative", width: 144, height: 154 }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={items}
              dataKey="amount"
              nameKey="categoryName"
              cx="50%"
              cy="50%"
              innerRadius={44}
              outerRadius={66}
              paddingAngle={2}
              stroke="none"
              animationDuration={320}
              onMouseEnter={(_, idx) => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
            >
              {items.map((entry, idx) => (
                <Cell
                  key={entry.categoryId}
                  fill={entry.color}
                  opacity={activeIndex === null || activeIndex === idx ? 1 : 0.45}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number, name: string) => [formatIDR(value), name]}
              contentStyle={{
                backgroundColor: "#101828",
                border: "1px solid #29384F",
                borderRadius: 10,
                color: "#F5F8FF",
                fontSize: 12.5,
              }}
              itemStyle={{ color: "#F5F8FF" }}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Center Readout */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            textAlign: "center",
          }}
        >
          <div className="tabular-nums" style={{ fontSize: 15, fontWeight: 800 }}>
            {activeItem ? formatIDR(activeItem.amount, { compact: true }) : formatIDRShortComma(totalSpent)}
          </div>
          <div style={{ fontSize: 10.5, color: "var(--text-muted)", marginTop: 2 }}>
            {activeItem ? `${activeItem.percent}%` : "reconciled"}
          </div>
        </div>
      </div>

      {/* Interactive Category Legend */}
      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        {items.slice(0, 6).map((cat, idx) => {
          const highlighted = activeIndex === idx;
          return (
            <li
              key={cat.categoryId}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              style={{
                display: "grid",
                gridTemplateColumns: "8px minmax(92px, 1fr) auto auto",
                alignItems: "center",
                gap: 6,
                fontSize: 12,
                padding: "2px 4px",
                borderRadius: 7,
                backgroundColor: highlighted ? "var(--surface-subtle)" : "transparent",
                transition: "background-color 140ms ease",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  backgroundColor: cat.color,
                }}
              />
              <span
                style={{
                  fontWeight: highlighted ? 700 : 600,
                  color: "var(--text-primary)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {cat.categoryName.replace(" & Rent", "").replace(" & Dining", "")}
              </span>
              <span className="tabular-nums" style={{ color: "var(--text-muted)", fontSize: 11.5 }}>
                {cat.percent.toFixed(1)}%
              </span>
              <span className="tabular-nums" style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: 12 }}>
                {formatIDR(cat.amount, { compact: true })}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
