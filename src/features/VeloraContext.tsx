"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AiPermissions, ThemeMode, WorkspaceId, WorkspaceType } from "@/types/finance";

export interface ToastItem {
  id: string;
  title: string;
  detail?: string;
  tone: "success" | "warning" | "error" | "info";
}

export interface AddTxPreset {
  tab?: "expense" | "income" | "transfer";
  amount?: number;
  description?: string;
  categoryName?: string;
}

interface VeloraContextValue {
  workspaceType: WorkspaceType;
  setWorkspaceType: (type: WorkspaceType) => void;
  isShowcaseMode: boolean;
  setShowcaseMode: (enabled: boolean) => void;
  workspaceId: WorkspaceId;
  period: string;
  setPeriod: (period: string) => void;
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: ThemeMode) => void;
  toggleLightDark: () => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  dataVersion: number;
  bumpDataVersion: () => void;
  addTxModalOpen: boolean;
  addTxPreset: AddTxPreset;
  openAddTransaction: (preset?: AddTxPreset) => void;
  closeAddTransaction: () => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  notifOpen: boolean;
  setNotifOpen: (open: boolean) => void;
  aiPermissions: AiPermissions;
  setAiPermissions: (next: AiPermissions) => void;
  toasts: ToastItem[];
  pushToast: (title: string, detail?: string, tone?: ToastItem["tone"]) => void;
  dismissToast: (id: string) => void;
}

const VeloraContext = createContext<VeloraContextValue | null>(null);

function resolveSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyThemeToDom(mode: ThemeMode): "light" | "dark" {
  const resolved = mode === "system" ? resolveSystemTheme() : mode;
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-velora-theme", resolved);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute("content", mode === "system" ? "light dark" : mode);
    }
  }
  return resolved;
}

export function VeloraProvider({ children }: { children: React.ReactNode }) {
  const [workspaceType, setWorkspaceTypeState] = useState<WorkspaceType>("personal");
  const [isShowcaseMode, setShowcaseModeState] = useState<boolean>(false);
  const [period, setPeriod] = useState<string>("2026-11");
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [dataVersion, setDataVersion] = useState<number>(0);

  const [addTxModalOpen, setAddTxModalOpen] = useState(false);
  const [addTxPreset, setAddTxPreset] = useState<AddTxPreset>({ tab: "expense" });
  const [commandOpen, setCommandOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [aiPermissions, setAiPermissionsState] = useState<AiPermissions>({
    personalTransactions: true,
    monthlyBudgets: true,
    savingsGoals: true,
    businessWorkspace: false,
  });

  // Hydrate persisted client & server preferences once on mount
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("velora-theme") as ThemeMode | null;
      if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
        setThemeState(savedTheme);
        setResolvedTheme(applyThemeToDom(savedTheme));
      } else {
        setResolvedTheme(applyThemeToDom("light"));
      }
      const savedSidebar = localStorage.getItem("velora-sidebar-collapsed");
      if (savedSidebar === "1") setSidebarCollapsed(true);

      const savedWs = localStorage.getItem("velora-workspace-type");
      if (savedWs === "personal" || savedWs === "business") {
        setWorkspaceTypeState(savedWs);
      }
    } catch {
      // Ignore storage access errors
    }

    fetch("/api/preferences")
      .then((r) => (r.ok ? r.json() : null))
      .then((prefs) => {
        if (prefs?.aiPermissions) {
          setAiPermissionsState(prefs.aiPermissions);
        }
      })
      .catch(() => {});
  }, []);

  // Listen for OS theme changes when in "system" mode
  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => setResolvedTheme(applyThemeToDom("system"));
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [theme]);

  // Global keyboard shortcuts: Cmd+K / Ctrl+K for command palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    const resolved = applyThemeToDom(next);
    setResolvedTheme(resolved);
    try {
      if (next === "system") {
        localStorage.removeItem("color-scheme");
      } else {
        localStorage.setItem("color-scheme", next);
      }
      localStorage.setItem("velora-theme", next);
    } catch {
      // Ignore storage failure
    }
    fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: next }),
    }).catch(() => {});
  }, []);

  const toggleLightDark = useCallback(() => {
    const target: ThemeMode = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(target);
  }, [resolvedTheme, setTheme]);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("velora-sidebar-collapsed", next ? "1" : "0");
      } catch {
        // Ignore
      }
      fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sidebarCollapsed: next }),
      }).catch(() => {});
      return next;
    });
  }, []);

  const setWorkspaceType = useCallback((type: WorkspaceType) => {
    setWorkspaceTypeState(type);
    try {
      localStorage.setItem("velora-workspace-type", type);
    } catch {
      // Ignore
    }
  }, []);

  const setShowcaseMode = useCallback((enabled: boolean) => {
    setShowcaseModeState(enabled);
  }, []);

  const setAiPermissions = useCallback((next: AiPermissions) => {
    setAiPermissionsState(next);
    fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiPermissions: next }),
    }).catch(() => {});
  }, []);

  const bumpDataVersion = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const openAddTransaction = useCallback((preset?: AddTxPreset) => {
    setAddTxPreset(preset ?? { tab: "expense" });
    setAddTxModalOpen(true);
  }, []);

  const closeAddTransaction = useCallback(() => {
    setAddTxModalOpen(false);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, detail?: string, tone: ToastItem["tone"] = "success") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, detail, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const workspaceId: WorkspaceId = isShowcaseMode
    ? workspaceType === "business"
      ? "showcase-business"
      : "showcase-personal"
    : workspaceType;

  const value = useMemo<VeloraContextValue>(
    () => ({
      workspaceType,
      setWorkspaceType,
      isShowcaseMode,
      setShowcaseMode,
      workspaceId,
      period,
      setPeriod,
      theme,
      resolvedTheme,
      setTheme,
      toggleLightDark,
      sidebarCollapsed,
      toggleSidebar,
      dataVersion,
      bumpDataVersion,
      addTxModalOpen,
      addTxPreset,
      openAddTransaction,
      closeAddTransaction,
      commandOpen,
      setCommandOpen,
      notifOpen,
      setNotifOpen,
      aiPermissions,
      setAiPermissions,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      workspaceType,
      setWorkspaceType,
      isShowcaseMode,
      setShowcaseMode,
      workspaceId,
      period,
      theme,
      resolvedTheme,
      setTheme,
      toggleLightDark,
      sidebarCollapsed,
      toggleSidebar,
      dataVersion,
      bumpDataVersion,
      addTxModalOpen,
      addTxPreset,
      openAddTransaction,
      closeAddTransaction,
      commandOpen,
      notifOpen,
      aiPermissions,
      setAiPermissions,
      toasts,
      pushToast,
      dismissToast,
    ]
  );

  return <VeloraContext.Provider value={value}>{children}</VeloraContext.Provider>;
}

export function useVelora() {
  const ctx = useContext(VeloraContext);
  if (!ctx) throw new Error("useVelora must be used inside VeloraProvider");
  return ctx;
}
