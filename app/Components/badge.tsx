"use client";

import React, { useEffect, useRef, useState } from "react";
import type { AttendanceStatus } from "../lib/types.ts";

const OPTIONS: AttendanceStatus[] = ["waiting", "present", "Absent", "Redirected"];

const STYLES: Record<string, { bg: string; text: string; dot: string; border: string }> = {
  present: {
    bg: "rgba(34, 197, 94, 0.12)",
    text: "#4ade80",
    dot: "#22c55e",
    border: "rgba(34, 197, 94, 0.28)",
  },
  waiting: {
    bg: "rgba(245, 158, 11, 0.12)",
    text: "#fbbf24",
    dot: "#f59e0b",
    border: "rgba(245, 158, 11, 0.28)",
  },
  Absent: {
    bg: "rgba(244, 63, 94, 0.12)",
    text: "#fb7185",
    dot: "#f43f5e",
    border: "rgba(244, 63, 94, 0.28)",
  },
  Redirected: {
    bg: "rgba(56, 189, 248, 0.12)",
    text: "#38bdf8",
    dot: "#38bdf8",
    border: "rgba(56, 189, 248, 0.28)",
  },
};

function toneFor(status: string) {
  return STYLES[status] ?? STYLES.waiting;
}

export default function Badge({
  onChange,
  val,
}: {
  onChange: (value: AttendanceStatus) => void;
  val: string;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(val);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setValue(val);
  }, [val]);

  useEffect(() => {
    if (!open) return;
    function onDocumentClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, [open]);

  const tone = toneFor(value);

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="inline-flex items-center gap-2 h-8 min-w-[116px] justify-between px-3 rounded-full text-xs font-medium transition-all cursor-pointer"
        style={{
          background: tone.bg,
          color: tone.text,
          border: `1px solid ${tone.border}`,
        }}
      >
        <span className="inline-flex items-center gap-2">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: tone.dot }}
          />
          {value}
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`opacity-70 transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="M5 7.5 10 12.5 15 7.5" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute right-0 mt-2 w-40 z-30 rounded-xl overflow-hidden py-1"
          style={{
            background: "#1b2130",
            border: "1px solid rgba(255,255,255,0.12)",
            boxShadow: "0 18px 40px -12px rgba(0,0,0,0.75)",
          }}
        >
          {OPTIONS.map((item) => {
            const itemTone = toneFor(item);
            return (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected={value === item}
                onClick={() => {
                  setValue(item);
                  onChange(item);
                  setOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left cursor-pointer transition-colors hover:bg-white/[0.06]"
                style={{ color: itemTone.text }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: itemTone.dot }}
                />
                <span className="flex-1">{item}</span>
                {value === item && <span className="opacity-70">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
