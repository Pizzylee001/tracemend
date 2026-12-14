"use client";

import { useState } from "react";
import { Pause, Play } from "@phosphor-icons/react";

interface ProtocolFooterProps {
  datanetCount?: number;
  podCount?: number;
}

export function ProtocolFooter({ datanetCount = 19, podCount = 60 }: ProtocolFooterProps) {
  const [paused, setPaused] = useState(false);

  const items = [
    `REPPO DATANETS LIVE: ${datanetCount} ACTIVE MARKETS`,
    `INDEXED POD EVIDENCE: ${podCount} VERIFIABLE RECORDS`,
    "SERV GRAPH 1 (AUDIT): gr_2056f8418c2183f8 (SCRIPT + JEV + GPT-6-LUNA)",
    "SERV GRAPH 2 (REPAIR): gr_2ee1f57cef888c9c (ALLOWLIST + DPO GATE)",
    "ENDPOINT: POST /v1/responses + SERVER POD ALLOWLIST VERIFIER",
  ];

  return (
    <footer className="ticker-shell mt-auto border-t border-[var(--border-subtle)] bg-[var(--bg-tray)] text-[var(--text-secondary)]">
      <div className="mx-auto flex max-w-[1360px] items-center gap-3 px-4 py-2 sm:px-8">
        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          aria-pressed={paused}
          aria-label={paused ? "Resume protocol telemetry ticker" : "Pause protocol telemetry ticker"}
          className="btn-ghost min-h-[44px] shrink-0 px-3 text-[0.75rem]"
        >
          {paused ? (
            <>
              <Play size={14} weight="fill" aria-hidden="true" />
              <span>Resume</span>
            </>
          ) : (
            <>
              <Pause size={14} weight="fill" aria-hidden="true" />
              <span>Pause</span>
            </>
          )}
        </button>

        <div className="min-w-0 flex-1 overflow-hidden">
          <div
            data-paused={paused ? "true" : "false"}
            className="ticker-track font-data items-center gap-6 text-[0.75rem] tracking-[0.02em]"
          >
            {[...items, ...items].map((item, idx) => (
              <span key={`${idx}-${item}`} className="inline-flex shrink-0 items-center gap-3 whitespace-nowrap">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--structural)]" />
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
