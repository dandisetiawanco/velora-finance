"use client";

import React from "react";
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatIDR } from "@/lib/money";

export interface ForecastPoint {
  label: string;
  historical?: number | null;
  baseline?: number | null;
  optimistic?: number | null;
  conservative?: number | null;
  isProjected: boolean;
}

export function BalanceForecastChart({
  data,
  height = 260,
}: {
  data: ForecastPoint[];
  height?: number;
}) {
  return (
    <div
      role="img"
      aria-label="Historical cash balance and projected 3-to-6-month forecast uncertainty band"
      style={{ width: "100%", height }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 16, left: -6, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-default)" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--text-muted)", fontSize: 11.5, fontWeight: 600 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--text-muted)", fontSize: 11.5 }}
            tickFormatter={(v: number) => `Rp ${Math.round(v / 1_000_000)}M`}
          />
          <Tooltip
            formatter={(val: number, name: string) => [
              formatIDR(val),
              name === "historical"
                ? "Recorded Balance"
                : name === "baseline"
                ? "Baseline Estimate"
                : name === "optimistic"
                ? "Optimistic Estimate"
                : "Conservative Estimate",
            ]}
            contentStyle={{
              backgroundColor: "#101828",
              border: "1px solid #29384F",
              borderRadius: 12,
              color: "#F5F8FF",
              fontSize: 12.5,
            }}
            itemStyle={{ color: "#F5F8FF" }}
          />
          <Area
            type="monotone"
            dataKey="optimistic"
            stroke="#24B47E"
            strokeWidth={2}
            strokeDasharray="5 5"
            fill="#9BCBFF"
            fillOpacity={0.22}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="conservative"
            stroke="#FF7139"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={false}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="baseline"
            stroke="#0866FF"
            strokeWidth={2.5}
            strokeDasharray="6 4"
            dot={{ r: 3, fill: "#0866FF" }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="historical"
            stroke="#0866FF"
            strokeWidth={3.5}
            dot={{ r: 3.5, fill: "#0866FF" }}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
