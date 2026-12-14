"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Compass, Database, Graph, Vault } from "@phosphor-icons/react";

const NAV_ITEMS = [
  { href: "/mend", label: "Mend Bench", icon: Compass },
  { href: "/datanets", label: "DataNets", icon: Database },
  { href: "/vault", label: "DPO Vault", icon: Vault },
  { href: "/graphs", label: "Graphs", icon: Graph },
] as const;

export function OpticalHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 48);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className="sticky top-0 z-[100] w-full border-b border-[var(--border-subtle)] bg-[rgba(243,242,236,0.92)] backdrop-blur-md transition-[background-color,box-shadow] duration-200"
      style={{
        boxShadow: scrolled ? "0 6px 20px -12px rgba(20, 22, 19, 0.16)" : "none",
      }}
    >
      <div
        className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 sm:px-8"
        style={{
          minHeight: scrolled ? 56 : 68,
          transition: "min-height 180ms cubic-bezier(0.23, 1, 0.32, 1)",
        }}
      >
        <Link
          href="/mend"
          className="inline-flex min-h-[44px] items-center gap-2.5 text-[var(--text-primary)] no-underline"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[7px] bg-[var(--structural)] text-[var(--on-structural)] shadow-xs"
          >
            <svg viewBox="0 0 36 36" width="24" height="24" className="h-6 w-6" fill="none">
              <path
                d="M9 25V11L18 20L27 11V25"
                stroke="#F3F2EC"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="18" cy="10" r="3" fill="#BD2F16" stroke="#FBFAF7" strokeWidth="1" />
            </svg>
          </span>
          <span className="font-display text-[1.125rem] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
            TraceMend
          </span>
        </Link>

        <nav
          aria-label="Primary TraceMend routes"
          className="flex flex-wrap items-center gap-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-tray)] p-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || (item.href === "/mend" && pathname === "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="relative inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-3 text-[0.875rem] font-medium no-underline transition-colors duration-150"
                style={{
                  color: active ? "var(--on-structural)" : "var(--text-secondary)",
                }}
              >
                {active && (
                  <motion.span
                    layoutId="nav-caliper"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-[6px] bg-[var(--structural)]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  size={16}
                  weight={active ? "fill" : "regular"}
                  aria-hidden="true"
                  className="relative z-10 shrink-0"
                />
                <span className="relative z-10 whitespace-nowrap">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-data inline-flex min-h-[34px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[0.75rem] font-medium tracking-[0.02em] text-[var(--text-primary)]">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--ship)]" />
            REPPO
          </span>
          <Link
            href="/graphs"
            className="font-data inline-flex min-h-[34px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[0.75rem] font-medium tracking-[0.02em] text-[var(--text-primary)] no-underline transition-colors duration-150 hover:border-[var(--border-strong)]"
          >
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            SERV V3 SHARDING
          </Link>
        </div>
      </div>
    </header>
  );
}
