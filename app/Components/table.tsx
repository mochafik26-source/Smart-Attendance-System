"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Badge from "./badge";
import UpdateState from "../lib/Update";
import type { AttendanceStatus, ScanEvent, Student } from "../lib/types.ts";

const FILTERS: Array<"All" | AttendanceStatus> = [
  "All",
  "present",
  "waiting",
  "Absent",
  "Redirected",
];

export default function ColumnResizing({
  onStudentsChange,
  onScan,
}: {
  onStudentsChange?: (students: Student[]) => void;
  onScan?: (event: ScanEvent) => void;
} = {}) {
  const [students, setStudents] = useState<Student[]>([]);
  const [uid, setUid] = useState<string | null>(null);
  const lastUid = useRef<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"All" | AttendanceStatus>("All");
  const [lastScan, setLastScan] = useState<ScanEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [serverOnline, setServerOnline] = useState(true);

  const loadStudents = useCallback(async () => {
    try {
      const res = await fetch("/api/students", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load students");
      const data: Student[] = await res.json();
      setStudents(data);
      onStudentsChange?.(data);
      setServerOnline(true);
    } catch (err) {
      console.error("❌ load students:", err);
      setServerOnline(false);
    } finally {
      setLoading(false);
    }
  }, [onStudentsChange]);

  async function setLED(value: boolean) {
    await fetch("/api/controle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ led: value }),
    });
  }

  // Load students once
  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  // Poll RFID endpoint (GET consumes the UID once)
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/sensor", { cache: "no-store" });
        const data = await res.json();
        setServerOnline(true);
        if (data.uid) setUid(String(data.uid));
      } catch {
        setServerOnline(false);
      }
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  // Check UID only when it changes
  useEffect(() => {
    if (!uid) return;

    const scanned = uid.trim().toUpperCase();
    if (scanned === lastUid.current) return;
    lastUid.current = scanned;

    const student = students.find(
      (s) => String(s.name).trim().toUpperCase() === scanned,
    );

    const time = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    async function processScan() {
      if (
        student &&
        (student.status === "waiting" || student.status === "present")
      ) {
        console.log("✅ FOUND:", student.name);
        await setLED(true);
        await Promise.all([
          UpdateState(student.id, "status", "present"),
          UpdateState(student.id, "age", 1),
        ]);
        await loadStudents();

        const event: ScanEvent = {
          uid: scanned,
          granted: true,
          studentName: student.city,
          time,
        };
        setLastScan(event);
        onScan?.(event);
      } else {
        console.log("❌ NOT FOUND:", scanned);
        await setLED(false);
        if (student) await UpdateState(student.id, "age", 0);
        await loadStudents();

        const event: ScanEvent = {
          uid: scanned,
          granted: false,
          studentName: student?.city,
          time,
          reason: student ? "Already recorded / inactive" : "Unknown card",
        };
        setLastScan(event);
        onScan?.(event);
      }
    }

    processScan();
  }, [uid, students, loadStudents, onScan]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchesFilter = filter === "All" || s.status === filter;
      const matchesSearch =
        !q ||
        String(s.name).toLowerCase().includes(q) ||
        String(s.city).toLowerCase().includes(q) ||
        String(s.id).includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [students, filter, search]);

  return (
    <section className="panel overflow-visible">
      <div className="panel-header flex-wrap">
        <div>
          <div className="panel-title">Student Attendance</div>
          <div className="panel-subtitle">
            Cards matched against the database · Live RFID sync
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search UID or name..."
              className="input-dark pl-9 pr-3 py-2 text-xs w-52"
            />
          </div>

          <button
            type="button"
            onClick={loadStudents}
            className="btn-soft px-3 py-2 text-xs font-medium cursor-pointer"
            title="Refresh students"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Filter tabs + last scan indicator */}
      <div className="flex items-center justify-between gap-3 flex-wrap px-5 py-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-1.5 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                filter === f
                  ? "bg-[var(--accent-soft)] text-[#b9a6ff] border border-[rgba(124,92,255,0.35)]"
                  : "text-[var(--muted)] hover:text-white hover:bg-white/[0.04] border border-transparent"
              }`}
            >
              {f === "All" ? `All (${students.length})` : f}
            </button>
          ))}
        </div>

        {lastScan && (
          <div
            className={`scan-flash flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border ${
              lastScan.granted
                ? "bg-[rgba(34,197,94,0.1)] border-[rgba(34,197,94,0.28)] text-[#4ade80]"
                : "bg-[rgba(244,63,94,0.1)] border-[rgba(244,63,94,0.28)] text-[#fb7185]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                lastScan.granted ? "bg-[#22c55e]" : "bg-[#f43f5e]"
              }`}
            />
            <span className="font-mono">{lastScan.uid}</span>
            <span className="opacity-75">
              {lastScan.granted
                ? `→ ${lastScan.studentName ?? "Present"}`
                : `→ ${lastScan.reason ?? "Denied"}`}
            </span>
            <span className="opacity-50 font-mono">{lastScan.time}</span>
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-b-[18px]">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-[11px] uppercase tracking-wider text-[var(--muted)] bg-white/[0.02]">
              <th className="px-5 py-3 text-left font-medium">#</th>
              <th className="px-5 py-3 text-left font-medium">Card UID</th>
              <th className="px-5 py-3 text-left font-medium">Student</th>
              <th className="px-5 py-3 text-center font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-[var(--muted)]">
                  Loading students...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-[var(--muted)]">
                  No students match this filter.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-white/[0.05] hover:bg-white/[0.03] transition-colors"
                >
                  <td className="px-5 py-3.5 font-mono text-xs text-[var(--muted)]">
                    {String(row.id).padStart(2, "0")}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/[0.05] text-[#c9d2e8] border border-white/[0.06]">
                      {row.name}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-[#e6ebf7]">
                    <span className="inline-flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full grid place-items-center text-[11px] font-semibold bg-[var(--accent-soft)] text-[#b9a6ff] border border-[rgba(124,92,255,0.28)]">
                        {String(row.city || "?")
                          .split(" ")
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
                      </span>
                      {row.city}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <Badge
                      val={row.status}
                      onChange={(value) => {
                        UpdateState(row.id, "status", value);
                        setStudents((prev) =>
                          prev.map((s) =>
                            s.id === row.id ? { ...s, status: value } : s,
                          ),
                        );
                      }}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-5 py-3 text-[11px] text-[var(--muted)] border-t border-white/[0.06]">
        <span>
          Showing {filtered.length} of {students.length} students
        </span>
        <span>{serverOnline ? "API connected" : "API unreachable"}</span>
      </div>
    </section>
  );
}
