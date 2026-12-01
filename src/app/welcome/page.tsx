"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { VeloraLogo } from "@/components/ui/VeloraLogo";

/**
 * Welcome & Demo Entry Screen faithfully matching FigCraft 02-01-welcome.png.
 */
export default function WelcomePage() {
  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
      }}
    >
      {/* Left Meta Blue Brand Hero matching FigCraft 02-01-welcome */}
      <section
        style={{
          position: "relative",
          overflow: "hidden",
          backgroundColor: "#0866FF",
          color: "#FFFFFF",
          padding: "clamp(32px, 5vw, 60px)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 36,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            width: 340,
            height: 340,
            borderRadius: "50%",
            backgroundColor: "#0047C7",
            top: -90,
            right: -90,
            opacity: 0.72,
          }}
        />

        <div style={{ position: "relative", zIndex: 1 }}>
          <VeloraLogo variant="on-blue" size={38} />
          <h1
            style={{
              margin: "48px 0 18px",
              fontSize: "clamp(40px, 5.2vw, 62px)",
              fontWeight: 800,
              letterSpacing: "-0.035em",
              lineHeight: 1.04,
            }}
          >
            Your money,
            <br />
            in focus.
          </h1>
          <p
            style={{
              margin: "0 0 26px",
              fontSize: 17,
              lineHeight: 1.55,
              color: "#DCEBFF",
              maxWidth: 460,
            }}
          >
            Make every rupiah count. Track personal cash flow, monthly budgets, savings goals, and studio invoices in one clear workspace.
          </p>

          <div
            style={{
              display: "inline-block",
              backgroundColor: "#FFD447",
              color: "#101828",
              border: "2px solid #101828",
              borderRadius: 12,
              padding: "10px 16px",
              fontWeight: 700,
              fontSize: 13.5,
              boxShadow: "3px 3px 0 #101828",
            }}
          >
            Clarity in every transaction. | Better decisions begin with clarity.
          </div>
        </div>

        {/* Expressive Geometric Shapes matching FigCraft 02-01-welcome */}
        <div
          aria-hidden="true"
          style={{
            position: "relative",
            zIndex: 1,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            minHeight: 150,
          }}
        >
          <div
            style={{
              width: 136,
              height: 136,
              borderRadius: 28,
              backgroundColor: "#BDF478",
              border: "2.5px solid #101828",
              transform: "rotate(-12deg)",
            }}
          />
          <div
            style={{
              width: 185,
              height: 185,
              borderRadius: "50%",
              backgroundColor: "#FF7139",
              marginBottom: -40,
            }}
          />
        </div>

        <div style={{ position: "relative", zIndex: 1, fontSize: 12.5, color: "#DCEBFF" }}>
          Engineered by <strong>NGOPREK DIGITAL</strong> | Connect. Collaborate. Create. |{" "}
          <a
            href="https://www.ngoprekdigital.site/"
            target="_blank"
            rel="noreferrer"
            style={{ color: "#FFFFFF", fontWeight: 700 }}
          >
            ngoprekdigital.site
          </a>
        </div>
      </section>

      {/* Right Demo Access Panel */}
      <main
        style={{
          backgroundColor: "var(--surface-card)",
          padding: "clamp(32px, 6vw, 72px)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 20,
          maxWidth: 580,
          margin: "0 auto",
          width: "100%",
        }}
      >
        <div>
          <h2
            style={{
              margin: "0 0 8px",
              fontSize: 32,
              fontWeight: 800,
              letterSpacing: "-0.025em",
            }}
          >
            Welcome to VELORA
          </h2>
          <p style={{ margin: 0, fontSize: 15, color: "var(--text-secondary)", lineHeight: 1.55 }}>
            Start directly in the pre-seeded local demonstration workspace with separated Personal and Ngoprek Digital Studio ledgers.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Link href="/" className="vl-btn vl-btn-orange" style={{ width: "100%", minHeight: 52, fontSize: 15.5 }}>
            <span>Explore Demo</span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>

          <Link href="/showcase" className="vl-btn vl-btn-outline" style={{ width: "100%", minHeight: 48 }}>
            <Play size={16} aria-hidden="true" />
            <span>Open TikTok Promotional Showcase</span>
          </Link>

          <Link href="/showcase/vertical" className="vl-btn vl-btn-lime" style={{ width: "100%", minHeight: 48 }}>
            <span>Open 9:16 Vertical Presentation (1080x1920)</span>
          </Link>
        </div>

        <div
          style={{
            padding: 18,
            borderRadius: 14,
            backgroundColor: "var(--surface-subtle)",
            border: "1px solid var(--border-default)",
            fontSize: 13,
            lineHeight: 1.55,
            color: "var(--text-secondary)",
          }}
        >
          <strong style={{ color: "var(--text-primary)", display: "block", marginBottom: 4 }}>
            Local Demonstration Workspace (Fictional IDR Dataset)
          </strong>
          Default Indonesian Rupiah formatting with tabular numerals, SQLite persistence, and zero external bank sync claims. No account registration or hardcoded credentials required.
        </div>
      </main>
    </div>
  );
}
