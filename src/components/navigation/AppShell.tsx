"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Briefcase,
  Calendar,
  CreditCard,
  Download,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PieChart,
  Play,
  Plus,
  Receipt,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  Target,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { VeloraLogo } from "@/components/ui/VeloraLogo";
import { TactileButton } from "@/components/ui/TactileButton";
import { AddTransactionModal } from "@/components/transactions/AddTransactionModal";
import { CommandPalette } from "./CommandPalette";
import { useVelora } from "@/features/VeloraContext";

interface NavItem {
  href: string;
  label: string;
  shortCode: string;
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  highlightLime?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const PERSONAL_NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/", label: "Overview", shortCode: "OV", icon: LayoutDashboard },
      { href: "/transactions", label: "Transactions", shortCode: "TX", icon: ArrowLeftRight },
      { href: "/accounts", label: "Accounts & Wallets", shortCode: "AC", icon: Wallet },
      { href: "/cash-flow", label: "Cash Flow", shortCode: "CF", icon: BarChart3 },
    ],
  },
  {
    label: "Planning",
    items: [
      { href: "/budgets", label: "Budgets", shortCode: "BG", icon: PieChart },
      { href: "/goals", label: "Savings Goals", shortCode: "SG", icon: Target },
      { href: "/bills", label: "Bills & Subscriptions", shortCode: "BL", icon: Receipt },
      { href: "/debt", label: "Debt Management", shortCode: "DB", icon: CreditCard },
    ],
  },
  {
    label: "Business",
    items: [
      { href: "/business", label: "Business Studio", shortCode: "BZ", icon: Briefcase },
      { href: "/invoices", label: "Invoices", shortCode: "IN", icon: FileText },
      { href: "/clients", label: "Clients", shortCode: "CL", icon: Users },
      { href: "/reports", label: "Financial Reports", shortCode: "RP", icon: Download },
    ],
  },
  {
    label: "Intelligence",
    items: [
      {
        href: "/intelligence",
        label: "Velora Intelligence",
        shortCode: "VI",
        icon: Lightbulb,
        highlightLime: true,
      },
      { href: "/forecasting", label: "Forecasting", shortCode: "FC", icon: TrendingUp },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/calendar", label: "Calendar & Activity", shortCode: "CA", icon: Calendar },
      { href: "/settings", label: "Settings & Privacy", shortCode: "ST", icon: Settings },
      { href: "/help", label: "Help Center", shortCode: "HP", icon: HelpCircle },
      { href: "/showcase", label: "Showcase Mode", shortCode: "SC", icon: Play },
    ],
  },
];

const BUSINESS_NAV_GROUPS: NavGroup[] = [
  {
    label: "Business Studio",
    items: [
      { href: "/business", label: "Business Overview", shortCode: "BZ", icon: Briefcase },
      { href: "/invoices", label: "Invoices", shortCode: "IN", icon: FileText },
      { href: "/clients", label: "Clients Directory", shortCode: "CL", icon: Users },
      { href: "/transactions", label: "Operating Ledger", shortCode: "TX", icon: ArrowLeftRight },
      { href: "/cash-flow", label: "Cash Flow & P&L", shortCode: "CF", icon: BarChart3 },
    ],
  },
  {
    label: "Reports & Intel",
    items: [
      { href: "/reports", label: "Financial Reports", shortCode: "RP", icon: Download },
      {
        href: "/intelligence",
        label: "Velora Intelligence",
        shortCode: "VI",
        icon: Lightbulb,
        highlightLime: true,
      },
      { href: "/forecasting", label: "Forecasting", shortCode: "FC", icon: TrendingUp },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/accounts", label: "Studio Accounts", shortCode: "AC", icon: Wallet },
      { href: "/budgets", label: "Operating Budgets", shortCode: "BG", icon: PieChart },
      { href: "/settings", label: "Workspace Settings", shortCode: "ST", icon: Settings },
      { href: "/showcase", label: "Showcase Mode", shortCode: "SC", icon: Play },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    workspaceType,
    setWorkspaceType,
    isShowcaseMode,
    workspaceId,
    period,
    setPeriod,
    resolvedTheme,
    toggleLightDark,
    sidebarCollapsed,
    toggleSidebar,
    openAddTransaction,
    setCommandOpen,
    notifOpen,
    setNotifOpen,
    toasts,
    dismissToast,
  } = useVelora();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Welcome/onboarding and standalone showcase routes render without the standard dashboard chrome
  if (pathname === "/welcome" || pathname === "/showcase/vertical") {
    return (
      <>
        {children}
        <AddTransactionModal />
        <CommandPalette />
      </>
    );
  }

  const isBusiness = workspaceType === "business";
  const navGroups = isBusiness ? BUSINESS_NAV_GROUPS : PERSONAL_NAV_GROUPS;

  const switchWorkspace = (next: "personal" | "business") => {
    setWorkspaceType(next);
    if (next === "business" && pathname === "/") {
      router.push("/business");
    } else if (next === "personal" && pathname === "/business") {
      router.push("/");
    }
  };

  return (
    <div className="vl-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Workspace navigation"
        className={clsx("vl-sidebar", sidebarCollapsed && "is-collapsed")}
      >
        {isBusiness && !sidebarCollapsed ? (
          <div className="vl-sidebar-business-banner">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Link href="/business" style={{ textDecoration: "none" }}>
                <VeloraLogo variant="dark" size={24} />
              </Link>
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Collapse sidebar"
                aria-expanded={!sidebarCollapsed}
                className="vl-collapse-btn"
                style={{ background: "#18263C", borderColor: "#29384F", color: "#F5F8FF" }}
              >
                <PanelLeftClose size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="vl-business-pill">BUSINESS MODE</div>
            <div style={{ fontWeight: 700, fontSize: 13.5, marginTop: 8 }}>
              Ngoprek Digital Studio
            </div>
            <div style={{ fontSize: 11.5, color: "#A4B4CC", marginTop: 2 }}>
              Agency Ledger (Separated)
            </div>
          </div>
        ) : (
          <div className="vl-sidebar-brand">
            <Link
              href={isBusiness ? "/business" : "/"}
              aria-label="VELORA Home"
              style={{ textDecoration: "none" }}
            >
              <VeloraLogo compact={sidebarCollapsed} size={26} />
            </Link>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!sidebarCollapsed}
              className="vl-collapse-btn"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen size={16} aria-hidden="true" />
              ) : (
                <PanelLeftClose size={16} aria-hidden="true" />
              )}
            </button>
          </div>
        )}

        {/* Workspace Switcher */}
        {!sidebarCollapsed && (
          <div className="vl-workspace-switch" role="group" aria-label="Switch workspace">
            <button
              type="button"
              onClick={() => switchWorkspace("personal")}
              aria-pressed={!isBusiness}
              className={clsx("vl-workspace-btn", !isBusiness && "is-active-personal")}
            >
              Personal
            </button>
            <button
              type="button"
              onClick={() => switchWorkspace("business")}
              aria-pressed={isBusiness}
              className={clsx("vl-workspace-btn", isBusiness && "is-active-business")}
            >
              Business
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="vl-nav-scroll" aria-label="Primary">
          {navGroups.map((group) => (
            <div key={group.label} className="vl-nav-group">
              {!sidebarCollapsed && <div className="vl-nav-group-label">{group.label}</div>}
              <ul className="vl-nav-list">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        aria-label={sidebarCollapsed ? item.label : undefined}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={clsx(
                          "vl-nav-link",
                          active && (item.highlightLime ? "is-active-lime" : "is-active")
                        )}
                      >
                        <Icon size={17} aria-hidden={true} />
                        {!sidebarCollapsed && <span>{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Profile & Theme Switcher */}
        <div className="vl-sidebar-footer">
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <Link
              href="/welcome"
              title="Welcome & Demo Entry"
              className="vl-avatar"
              style={{ textDecoration: "none" }}
            >
              DS
            </Link>
            {!sidebarCollapsed && (
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: "var(--text-primary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  Dandi Setiawan
                </div>
                <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                  {isBusiness ? "Studio | IDR" : "Personal | IDR (Rp)"}
                </div>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={toggleLightDark}
              aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
              className="vl-btn vl-btn-outline vl-btn-xs"
              style={{ gap: 5 }}
            >
              {resolvedTheme === "dark" ? (
                <>
                  <Sun size={13} aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon size={13} aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="vl-main-column">
        {/* Desktop Top Bar */}
        <header className="vl-topbar">
          <button
            type="button"
            className="vl-search-trigger"
            onClick={() => setCommandOpen(true)}
            aria-label="Open global search and command palette"
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <Search size={16} aria-hidden="true" />
              <span>Search transactions, budgets, goals...</span>
            </span>
            <span className="vl-kbd">Cmd+K</span>
          </button>

          <div className="vl-topbar-actions">
            {isShowcaseMode && (
              <span className="vl-badge vl-badge-lime" style={{ fontSize: 11.5 }}>
                Showcase Dataset Active
              </span>
            )}

            <label htmlFor="global-period" className="visually-hidden">
              Select reporting month
            </label>
            <select
              id="global-period"
              className="vl-period-select"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="2026-11">Nov 1 - Nov 30, 2026</option>
              <option value="2026-10">Oct 1 - Oct 31, 2026</option>
              <option value="2026-09">Sep 1 - Sep 30, 2026</option>
              <option value="2026-08">Aug 1 - Aug 31, 2026</option>
              <option value="2026-07">Jul 1 - Jul 31, 2026</option>
              <option value="2026-06">Jun 1 - Jun 30, 2026</option>
            </select>

            {!isShowcaseMode && (
              <Link
                href="/reports"
                className="vl-btn vl-btn-outline vl-btn-sm"
                style={{ minHeight: 42 }}
              >
                Export Report
              </Link>
            )}

            {!isShowcaseMode && (
              <div style={{ position: "relative" }}>
                <button
                  type="button"
                  className="vl-notif-btn"
                  aria-label="Open notifications center (3 unread)"
                  aria-expanded={notifOpen}
                  onClick={() => setNotifOpen(!notifOpen)}
                >
                  <Bell size={15} aria-hidden="true" />
                  <span>3</span>
                </button>
                {notifOpen && (
                  <div
                    role="region"
                    aria-label="Notifications"
                    className="vl-card"
                    style={{
                      position: "absolute",
                      right: 0,
                      top: "calc(100% + 10px)",
                      width: 340,
                      zIndex: 50,
                      boxShadow: "var(--shadow-popover)",
                      padding: 16,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 12,
                      }}
                    >
                      <strong style={{ fontSize: 14 }}>Notifications (3)</strong>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label="Close notifications"
                        className="vl-btn vl-btn-ghost vl-btn-xs"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <Link
                        href="/budgets"
                        onClick={() => setNotifOpen(false)}
                        style={{
                          textDecoration: "none",
                          color: "inherit",
                          padding: 10,
                          borderRadius: 10,
                          background: "var(--semantic-warning-bg)",
                          border: "1px solid var(--semantic-warning)",
                        }}
                      >
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: "#101828" }}>
                          ! Food &amp; Dining at 92.5% of budget
                        </div>
                        <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
                          Rp 150.000 left for November. Tap to review.
                        </div>
                      </Link>
                      <Link
                        href="/bills"
                        onClick={() => setNotifOpen(false)}
                        style={{
                          textDecoration: "none",
                          color: "inherit",
                          padding: 10,
                          borderRadius: 10,
                          background: "var(--surface-subtle)",
                          border: "1px solid var(--border-default)",
                        }}
                      >
                        <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                          BizNet Fiber Internet due tomorrow
                        </div>
                        <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                          Manual payment reminder: Rp 450.000 (Dec 01).
                        </div>
                      </Link>
                      <Link
                        href="/invoices"
                        onClick={() => setNotifOpen(false)}
                        style={{
                          textDecoration: "none",
                          color: "inherit",
                          padding: 10,
                          borderRadius: 10,
                          background: "var(--semantic-expense-bg)",
                          border: "1px solid var(--semantic-expense)",
                        }}
                      >
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--semantic-expense-text)" }}>
                          x INV-2026-040 overdue (Studio Rasa)
                        </div>
                        <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                          Rp 10.000.000 pending settlement since Nov 23.
                        </div>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            <TactileButton
              variant="orange"
              onClick={() =>
                isBusiness
                  ? router.push("/invoices?new=1")
                  : openAddTransaction({ tab: "expense" })
              }
              leftIcon={<Plus size={16} strokeWidth={2.8} />}
            >
              {isBusiness ? "Create Invoice" : "Add Transaction"}
            </TactileButton>
          </div>
        </header>

        {/* Mobile Header (<= 900px) matching 14-10-mobile-390x844-overview */}
        <header className="vl-mobile-header">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="vl-btn vl-btn-outline vl-btn-sm"
            style={{ gap: 6, padding: "0 12px" }}
          >
            <Menu size={16} aria-hidden="true" />
            <span>Menu</span>
          </button>

          <Link href="/" style={{ textDecoration: "none" }} aria-label="VELORA Home">
            <VeloraLogo size={22} />
          </Link>

          <button
            type="button"
            onClick={() => switchWorkspace(isBusiness ? "personal" : "business")}
            className="vl-btn vl-btn-sm"
            style={{
              backgroundColor: isBusiness ? "var(--accent-fresh-lime)" : "var(--brand-glacier-blue)",
              color: isBusiness ? "#101828" : "var(--brand-meta-blue)",
              borderColor: isBusiness ? "#101828" : "transparent",
              padding: "0 12px",
            }}
          >
            {isBusiness ? "Business" : "Personal"}
          </button>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 60,
              display: "flex",
              background: "rgba(15, 23, 42, 0.52)",
            }}
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              style={{
                width: "min(300px, 85vw)",
                height: "100%",
                background: "var(--surface-card)",
                padding: 18,
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <VeloraLogo size={24} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="vl-btn vl-btn-ghost vl-btn-icon"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <TactileButton
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setCommandOpen(true);
                  }}
                  leftIcon={<Search size={14} />}
                  style={{ flex: 1 }}
                >
                  Search
                </TactileButton>
                <TactileButton
                  variant="outline"
                  size="sm"
                  onClick={toggleLightDark}
                  leftIcon={resolvedTheme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
                >
                  {resolvedTheme === "dark" ? "Light" : "Dark"}
                </TactileButton>
              </div>
              {navGroups.map((group) => (
                <div key={group.label}>
                  <div className="vl-nav-group-label">{group.label}</div>
                  <ul className="vl-nav-list">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href;
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className={clsx("vl-nav-link", active && "is-active")}
                          >
                            <Icon size={17} aria-hidden={true} />
                            <span>{item.label}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Page Body */}
        <main id="main-content" tabIndex={-1} className="vl-content">
          {children}
        </main>

        {/* Mobile Floating Signature Orange Action Button */}
        <div className="vl-mobile-fab">
          <TactileButton
            variant="orange"
            onClick={() => openAddTransaction({ tab: "expense" })}
            leftIcon={<Plus size={17} strokeWidth={2.8} />}
          >
            Add Transaction
          </TactileButton>
        </div>

        {/* Mobile Bottom Tab Bar (matching 14-10-mobile-390x844-overview) */}
        <nav className="vl-mobile-bottom-nav" aria-label="Mobile primary">
          {[
            { href: "/", label: "Overview", icon: LayoutDashboard },
            { href: "/transactions", label: "Ledger", icon: ArrowLeftRight },
            { href: "/budgets", label: "Budgets", icon: PieChart },
            { href: "/intelligence", label: "Intel", icon: Lightbulb },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  minHeight: 48,
                  borderRadius: 10,
                  textDecoration: "none",
                  fontSize: 11.5,
                  fontWeight: active ? 800 : 600,
                  color: active ? "var(--brand-meta-blue)" : "var(--text-secondary)",
                  backgroundColor: active ? "var(--surface-nav-active)" : "transparent",
                }}
              >
                <Icon size={18} aria-hidden={true} />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Global Live Toast Region */}
      {!isShowcaseMode && toasts.length > 0 && (
        <div
          aria-live="polite"
          style={{
            position: "fixed",
            right: 20,
            bottom: 20,
            zIndex: 80,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            maxWidth: 380,
          }}
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={clsx(
                "vl-card",
                t.tone === "success" && "vl-card-border-green",
                t.tone === "warning" && "vl-card-yellow",
                t.tone === "error" && "vl-card-border-red"
              )}
              style={{
                padding: "14px 16px",
                boxShadow: "var(--shadow-popover)",
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>{t.title}</div>
                {t.detail && (
                  <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 3 }}>{t.detail}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="vl-btn vl-btn-ghost vl-btn-xs"
                style={{ minHeight: 28, padding: "0 6px" }}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Global Modals */}
      <AddTransactionModal />
      <CommandPalette />
    </div>
  );
}
