"use client";

import React from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatIDR } from "@/lib/money";

interface CashWaterfallChartProps {
  opening: number;
  inflow: number;
  outflow: number;
  closing: number;
}

export function CashWaterfallChart({
  opening,
  inflow,
  outflow,
  closing,
}: CashWaterfallChartProps) {
  const data = [
    {
      name: `Open ${formatIDR(opening, { compact: true }).replace("Rp ", "")}`,
      base: 0,
      value: Math.max(0, opening),
      raw: opening,
      color: "#0047C7",
    },
    {
      name: `+In ${formatIDR(inflow, { compact: true }).replace("Rp ", "")}`,
      base: Math.max(0, opening),
      value: inflow,
      raw: inflow,
      color: "#24B47E",
    },
    {
      name: `-Out ${formatIDR(outflow, { compact: true }).replace("Rp ", "")}`,
      base: Math.max(0, opening + inflow - outflow),
      value: outflow,
      raw: -outflow,
      color: "#FF7139",
    },
    {
      name: `Close ${formatIDR(closing, { compact: true }).replace("Rp ", "")}`,
      base: 0,
      value: Math.max(0, closing),
      raw: closing,
      color: "#0866FF",
    },
  ];

  return (
    <div
      role="img"
      aria-label={`Cash bridge waterfall from opening ${formatIDR(opening)} to closing ${formatIDR(closing)}`}
      style={{ width: "100%", height: 225 }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--text-primary)", fontSize: 11.5, fontWeight: 700 }}
          />
          <YAxis hide />
          <Tooltip
            formatter={(_val: number, _name: string, props: { payload?: { raw?: number } }) => [
              formatIDR(props.payload?.raw ?? 0, { signed: true }),
              "Bridge Step",
            ]}
            contentStyle={{
              backgroundColor: "#101828",
              border: "1px solid #29384F",
              borderRadius: 10,
              color: "#F5F8FF",
              fontSize: 12.5,
            }}
            itemStyle={{ color: "#F5F8FF" }}
          />
          <Bar dataKey="base" stackId="wf" fill="transparent" isAnimationActive={false} />
          <Bar dataKey="value" stackId="wf" radius={[10, 10, 10, 10]} maxBarSize={56}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
