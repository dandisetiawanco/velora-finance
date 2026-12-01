"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useVelora } from "@/features/VeloraContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ErrorPanel, LoadingPanel } from "@/components/ui/ResilientStates";
import { formatIDR } from "@/lib/money";
import type { ClientWithTotals } from "@/types/finance";

export default function ClientsPage() {
  const { isShowcaseMode, dataVersion } = useVelora();
  const bizWs = isShowcaseMode ? "showcase-business" : "business";
  const [clients, setClients] = useState<ClientWithTotals[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/invoices?workspaceId=${bizWs}`)
      .then((r) => r.json())
      .then((res) => setClients(res.clients ?? []))
      .catch(() => setError("Could not load client directory"));
  }, [bizWs, dataVersion]);

  if (error) return <ErrorPanel message={error} />;
  if (!clients) return <LoadingPanel label="Loading business clients directory..." />;

  return (
    <div>
      <div className="vl-page-header">
        <div>
          <h1 className="vl-h1">Clients Directory | Ngoprek Digital Studio</h1>
          <p className="vl-subtitle">
            Fictional agency client roster with billed totals and open accounts receivable.
          </p>
        </div>
        <Link href="/invoices" className="vl-btn vl-btn-orange">
          Open Invoices
        </Link>
      </div>

      <section className="vl-grid-2">
        {clients.map((cli) => (
          <div key={cli.id} className="vl-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{cli.name}</h2>
              <StatusBadge tone={cli.openAr > 0 ? "yellow" : "mint"}>
                {cli.openAr > 0 ? "Open AR" : "+ All Settled"}
              </StatusBadge>
            </div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              {cli.retainerType} | {cli.contactEmail}
            </div>
            <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
              {cli.address}, {cli.city}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 10,
                paddingTop: 12,
                borderTop: "1px solid var(--border-default)",
              }}
            >
              <div>
                <div className="vl-label-upper">Total Billed</div>
                <strong className="tabular-nums" style={{ fontSize: 15 }}>
                  {formatIDR(cli.totalBilled, { compact: true })}
                </strong>
              </div>
              <div>
                <div className="vl-label-upper">Revenue Share</div>
                <strong className="tabular-nums" style={{ fontSize: 15 }}>
                  {cli.revenueSharePercent.toFixed(1)}%
                </strong>
              </div>
              <div>
                <div className="vl-label-upper">Open AR</div>
                <strong
                  className="tabular-nums"
                  style={{
                    fontSize: 15,
                    color: cli.openAr > 0 ? "var(--semantic-expense-text)" : "var(--semantic-income-text)",
                  }}
                >
                  {formatIDR(cli.openAr, { compact: true })}
                </strong>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
