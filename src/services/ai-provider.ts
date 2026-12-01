/**
 * Provider-independent Financial Intelligence interface.
 * Initial release runs strictly with the local deterministic RuleBasedIntelligenceProvider
 * (no external API keys or local LLM required). Future releases can plug in an
 * external LLM provider implementing this exact contract.
 */

import type { AiPermissions } from "@/types/finance";

export interface IntelligenceFinding {
  rank: number;
  label: string;
  amount: number;
  sharePercent?: number;
  detail: string;
}

export interface IntelligenceResponse {
  providerMode: "rule-based-preview";
  badgeLabel: string;
  query: string;
  scopeLabel: string;
  entriesInspected: number;
  summary: string;
  findings: IntelligenceFinding[];
  actionableObservation: string;
  suggestedActionLabel?: string;
  suggestedActionHref?: string;
  disclaimer: string;
  permissionBlocked?: boolean;
}

export interface IntelligenceProvider {
  readonly id: string;
  readonly displayName: string;
  answerQuery(params: {
    workspaceId: string;
    query: string;
    period: string;
    permissions: AiPermissions;
  }): Promise<IntelligenceResponse>;
}
