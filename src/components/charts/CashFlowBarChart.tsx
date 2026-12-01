"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatIDR } from "@/lib/money";
import type { MonthlyCashFlowPoint } from "@/types/finance";

interface CashFlowBarChartProps {
  data: MonthlyCashFlowPoint[];
  height?: number;
  incomeLabel?: string;
  expenseLabel?: string;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: MonthlyCashFlowPoint }>;
}) {
  if (!active || !payload || !payload[0]) return null;
  const pt = payload[0].payload;
  return (
    <div
      style={{
        backgroundColor: "#101828",
        color: "#F5F8FF",
        borderRadius: 12,
        padding: "11px 14px",
        border: "1px solid #29384F",
        boxShadow: "0 14px 32px rgba(8, 14, 28, 0.35)",
        fontSize: 12.5,
        minWidth: 190,
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: "0.05em",
          color: "#9BCBFF",
          marginBottom: 6,
          textTransform: "uppercase",
        }}
      >
        {pt.label} {pt.isActive ? "(ACTIVE)" : ""}
      </div>
      <div className="tabular-nums" style={{ display: "flex", justifyContent: "space-between", gap: 14 }}>
        <span style={{ color: "#CBD5E1" }}>In:</span>
        <strong style={{ color: "#FFFFFF" }}>{formatIDR(pt.income)}</strong>
      </div>
      <div
        className="tabular-nums"
        style={{ display: "flex", justifyContent: "space-between", gap: 14, marginTop: 3 }}
      >
        <span style={{ color: "#CBD5E1" }}>Out:</span>
        <strong style={{ color: "#FF976D" }}>{formatIDR(pt.expenses)}</strong>
      </div>
      <div
        className="tabular-nums"
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 14,
          marginTop: 5,
          paddingTop: 5,
          borderTop: "1px solid #29384F",
        }}
      >
        <span style={{ color: "#CBD5E1" }}>Net:</span>
        <strong style={{ color: pt.net >= 0 ? "#4ADE80" : "#FCA5A5" }}>
          {formatIDR(pt.net, { signed: true })}
        </strong>
      </div>
    </div>
  );
}

export function CashFlowBarChart({
  data,
  height = 250,
  incomeLabel = "Income (Blue)",
  expenseLabel = "Expenses (Orange)",
}: CashFlowBarChartProps) {
  return (
    <div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          alignItems: "center",
          marginBottom: 12,
          fontSize: 12.5,
          fontWeight: 600,
          color: "var(--text-secondary)",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span
            aria-hidden="true"
            style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: "#0866FF" }}
          />
          {incomeLabel}
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span
            aria-hidden="true"
            style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: "#FF7139" }}
          />
          {expenseLabel}
        </span>
      </div>

      <div
        role="img"
        aria-label="Grouped bar chart comparing monthly income and expenses in Indonesian Rupiah"
        style={{ width: "100%", height }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={6} margin={{ top: 10, right: 10, left: 6, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--border-default)"
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--text-muted)", fontSize: 12, fontWeight: 600 }}
            />
            <YAxis
              width={60}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--text-muted)", fontSize: 11.5 }}
              tickFormatter={(val: number) =>
                val === 0
                  ? "Rp 0"
                  : val >= 1_000_000
                  ? `Rp ${Math.round(val / 1_000_000)}M`
                  : `Rp ${Math.round(val / 1_000)}k`
              }
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(8, 102, 255, 0.06)" }} />
            <Bar
              dataKey="income"
              radius={[8, 8, 2, 2]}
              maxBarSize={30}
              animationDuration={280}
            >
              {data.map((entry) => (
                <Cell
                  key={`inc-${entry.period}`}
                  fill={entry.isActive ? "#0866FF" : "#60A5FA"}
                  fillOpacity={entry.isActive ? 1 : 0.72}
                />
              ))}
            </Bar>
            <Bar
              dataKey="expenses"
              radius={[8, 8, 2, 2]}
              maxBarSize={30}
              animationDuration={420}
            >
              {data.map((entry) => (
                <Cell
                  key={`exp-${entry.period}`}
                  fill={entry.isActive ? "#FF7139" : "#FF976D"}
                  fillOpacity={entry.isActive ? 1 : 0.78}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
