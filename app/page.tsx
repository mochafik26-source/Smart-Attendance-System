"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import ColumnResizing from "./Components/table";
import Calendar from "./Components/Calendar";
import type { ScanEvent, Student } from "./lib/types.ts";

function StatCard({
  label,
  value,
  sub,
  accent,
  icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent: string;
  icon: ReactNode;
}) {
  return (
    <div className="panel p-5 relative overflow-hidden">
      <div
        className="absolute -right-6 -top-6 w-24 h-24 rounded-full blur-2xl opacity-25 pointer-events-none"
        style={{ background: accent }}
      />
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
          {label}
        </span>
        <span
          className="w-8 h-8 rounded-lg grid place-items-center"
          style={{ background: `${accent}22`, color: accent }}
        >
          {icon}
        </span>
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight">{value}</div>
      {sub && <div className="mt-1 text-[11px] text-[var(--muted)]">{sub}</div>}
    </div>
  );
}

export default function Home() {
  const [students, setStudents] = useState<Student[]>([]);
  const [scans, setScans] = useState<ScanEvent[]>([]);
  const [clock, setClock] = useState<Date | null>(null);

  useEffect(() => {
    setClock(new Date());
    const id = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const handleStudentsChange = useCallback((data: Student[]) => {
    setStudents(data);
  }, []);

  const handleScan = useCallback((event: ScanEvent) => {
    setScans((prev) => [event, ...prev].slice(0, 8));
  }, []);

  const stats = useMemo(() => {
    const total = students.length;
    const present = students.filter((s) => s.status === "present").length;
    const waiting = students.filter((s) => s.status === "waiting").length;
    const absent = students.filter((s) => s.status === "Absent").length;
    const rate = total ? Math.round((present / total) * 100) : 0;
    return { total, present, waiting, absent, rate };
  }, [students]);

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-white/[0.07] bg-[#0e1119]/80 backdrop-blur px-4 py-6 sticky top-0 h-screen">
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 rounded-xl grid place-items-center bg-[var(--accent)] shadow-[0_0_24px_-6px_rgba(124,92,255,0.9)]">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 7V5a2 2 0 0 1 2-2h2" />
              <path d="M16 3h2a2 2 0 0 1 2 2v2" />
              <path d="M20 17v2a2 2 0 0 1-2 2h-2" />
              <path d="M8 21H6a2 2 0 0 1-2-2v-2" />
              <path d="M9 12h6" />
              <circle cx="12" cy="8" r="1.5" />
            </svg>
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">Smart Attendance</div>
            <div className="text-[11px] text-[var(--muted)]">RFID · ESP32</div>
          </div>
        </div>

        <div className="mt-9 text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] px-3">
          Workspace
        </div>
        <nav className="mt-3 space-y-1">
          {[
            { href: "#overview", label: "Overview", active: true },
            { href: "#students", label: "Students", active: false },
            { href: "#schedule", label: "Schedule", active: false },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                item.active
                  ? "bg-[var(--accent-soft)] text-[#c4b5ff] border border-[rgba(124,92,255,0.28)]"
                  : "text-[var(--muted)] hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  item.active ? "bg-[var(--accent)]" : "bg-white/20"
                }`}
              />
              {item.label}
            </a>
          ))}
        </nav>

        <div className="mt-auto">
          <div className="rounded-2xl p-4 bg-white/[0.03] border border-white/[0.07]">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="live-dot" />
              ESP32 Reader
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
              Scans are sent to <span className="font-mono text-[#c9d2e8]">/api/sensor</span> and
              confirmed through <span className="font-mono text-[#c9d2e8]">/api/controle</span>.
            </p>
            <div className="mt-3 pt-3 border-t border-white/[0.06] text-[10px] text-[var(--muted)]">
              Firmware: <span className="font-mono">firmware/SmartAttendance</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main id="overview" className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] mx-auto w-full">
        {/* Topbar */}
        <header className="flex items-center justify-between gap-4 flex-wrap mb-7">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight">Attendance Overview</h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium bg-[rgba(34,197,94,0.12)] text-[#4ade80] border border-[rgba(34,197,94,0.25)]">
                <span className="live-dot !w-1.5 !h-1.5" />
                Live
              </span>
            </div>
            <p className="text-xs text-[var(--muted)] mt-1">
              Real-time student check-in powered by RFID cards and an ESP32.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-sm font-mono font-medium">
                {clock ? clock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--:--"}
              </div>
              <div className="text-[11px] text-[var(--muted)]">
                {clock ? clock.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }) : "..."}
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl grid place-items-center bg-white/[0.05] border border-white/[0.08] text-[var(--muted)]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
              </svg>
            </div>
          </div>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <StatCard
            label="Total Students"
            value={stats.total}
            sub="Registered RFID cards"
            accent="#7c5cff"
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            }
          />
          <StatCard
            label="Present"
            value={stats.present}
            sub={`${stats.rate}% attendance rate`}
            accent="#22c55e"
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m20 6-11 11-5-5" />
              </svg>
            }
          />
          <StatCard
            label="Waiting"
            value={stats.waiting}
            sub="Not yet scanned"
            accent="#f59e0b"
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            }
          />
          <StatCard
            label="Absent"
            value={stats.absent}
            sub="Missed last session"
            accent="#f43f5e"
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M15 9l-6 6M9 9l6 6" />
              </svg>
            }
          />
        </div>

        {/* Attendance rate bar */}
        <div className="panel px-5 py-4 mb-6 flex items-center gap-4">
          <span className="text-xs font-medium text-[var(--muted)] whitespace-nowrap">
            Session attendance
          </span>
          <div className="flex-1 h-2 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${stats.rate}%`,
                background: "linear-gradient(90deg, #7c5cff, #22c55e)",
              }}
            />
          </div>
          <span className="text-xs font-mono font-semibold">{stats.rate}%</span>
        </div>

        {/* Table + Live reader */}
        <div id="students" className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px] gap-6 mb-6">
          <ColumnResizing
            onStudentsChange={handleStudentsChange}
            onScan={handleScan}
          />

          <aside className="panel flex flex-col overflow-hidden">
            <div className="panel-header">
              <div>
                <div className="panel-title">RFID Reader</div>
                <div className="panel-subtitle">Live scan activity</div>
              </div>
              <span className="live-dot" />
            </div>

            <div className="p-5">
              <div className="rounded-xl p-4 bg-[rgba(124,92,255,0.08)] border border-[rgba(124,92,255,0.22)]">
                <div className="text-[11px] uppercase tracking-wider text-[#b9a6ff] font-medium">
                  Waiting for card
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-[var(--muted)]">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b9a6ff" strokeWidth="2" strokeLinecap="round">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M7 9h10M7 13h6" />
                  </svg>
                  Tap an RFID card on the RC522 reader
                </div>
              </div>

              <div className="mt-5 text-[11px] uppercase tracking-wider text-[var(--muted)] font-medium">
                Recent scans
              </div>
              <div className="mt-3 space-y-2">
                {scans.length === 0 ? (
                  <div className="text-xs text-[var(--muted)] py-6 text-center border border-dashed border-white/[0.08] rounded-xl">
                    No scans yet
                  </div>
                ) : (
                  scans.map((s, i) => (
                    <div
                      key={`${s.uid}-${s.time}-${i}`}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              s.granted ? "bg-[#22c55e]" : "bg-[#f43f5e]"
                            }`}
                          />
                          <span className="font-mono text-[11px] truncate">{s.uid}</span>
                        </div>
                        <div className="text-[10px] text-[var(--muted)] mt-0.5 truncate pl-3.5">
                          {s.granted ? s.studentName ?? "Granted" : s.reason ?? "Denied"}
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-[var(--muted)] shrink-0">
                        {s.time}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-auto px-5 py-4 border-t border-white/[0.06] text-[11px] text-[var(--muted)] leading-relaxed">
              Keep this dashboard open while scanning — the browser validates cards
              and sends the LED decision back to the ESP32.
            </div>
          </aside>
        </div>

        {/* Schedule */}
        <div id="schedule">
          <Calendar />
        </div>

        <footer className="mt-8 pb-4 text-center text-[11px] text-[var(--muted)]">
          Smart Attendance System · ESP32 · RC522 · Next.js · SQLite
        </footer>
      </main>
    </div>
  );
}
