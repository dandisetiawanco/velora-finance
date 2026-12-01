"use client";

import React, { useEffect, useRef, useState } from "react";
import { formatIDR } from "@/lib/money";

interface AnimatedCounterProps {
  value: number;
  signed?: boolean;
  compact?: boolean;
  durationMs?: number;
  className?: string;
}

export function AnimatedCounter({
  value,
  signed = false,
  compact = false,
  durationMs = 380,
  className,
}: AnimatedCounterProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = value;
    if (startVal === value) {
      setDisplay(value);
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + (value - startVal) * eased);
      setDisplay(nextVal);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  return (
    <span className={`tabular-nums ${className ?? ""}`}>
      {formatIDR(display, { signed, compact })}
    </span>
  );
}
