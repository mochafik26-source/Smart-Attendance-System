"use client";

import React, { useEffect, useRef, useState } from "react";
import { DayPilot, DayPilotCalendar } from "@daypilot/daypilot-lite-react";
import UpdateState from "../lib/Update";

const DEFAULT_EVENTS = [
  {
    id: 1,
    text: "PIE",
    start: "2026-04-30T10:00:00",
    end: "2026-04-30T12:00:00",
    tags: {},
  },
  {
    id: 2,
    text: "M110",
    start: "2026-04-30T13:00:00",
    end: "2026-04-30T18:00:00",
    tags: {},
  },
  {
    id: 3,
    text: "M111",
    start: "2026-05-01T08:00:00",
    end: "2026-05-01T12:00:00",
    tags: {},
  },
];

export default function Calendar() {
  const passedRef = useRef<string[]>([]);
  const [calendar, setCalendar] = useState<DayPilot.Calendar>();
  const [fakeTime, setFakeTime] = useState<Date>(() => new Date());
  const [events, setEvents] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);

  async function loadStudents() {
    try {
      const res = await fetch("/api/students", { cache: "no-store" });
      setStudents(await res.json());
    } catch (err) {
      console.error("❌ load students (calendar):", err);
    }
  }

  useEffect(() => {
    loadStudents();
    const saved = localStorage.getItem("fakeTime");
    if (saved) setFakeTime(new Date(saved));

    const savedEvents = localStorage.getItem("events");
    setEvents(savedEvents ? JSON.parse(savedEvents) : DEFAULT_EVENTS);
  }, []);

  useEffect(() => {
    localStorage.setItem("fakeTime", fakeTime.toISOString());
  }, [fakeTime]);

  useEffect(() => {
    if (!calendar) return;
    calendar.update({
      startDate: "2026-04-30",
      events,
    });
  }, [calendar, events]);

  // End-of-session attendance rollover
  useEffect(() => {
    const interval = setInterval(async () => {
      for (const event of events) {
        const end = new Date(event.end);
        if (fakeTime <= end) continue;
        if (passedRef.current.includes(event.text)) continue;

        try {
          const res = await fetch("/api/students", { cache: "no-store" });
          const dbStudents = await res.json();

          for (const student of dbStudents) {
            if (student.status === "present") {
              await UpdateState(student.id, "status", "waiting");
            } else if (student.status === "waiting" && student.age === 0) {
              await UpdateState(student.id, "status", "Absent");
            }
          }

          passedRef.current.push(event.text);
          loadStudents();
        } catch (err) {
          console.error("❌ end-of-class update:", err);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [events, fakeTime]);

  const onTimeRangeSelected = async (args: any) => {
    const modal = await DayPilot.Modal.prompt("New class:", "Class");
    calendar?.clearSelection();
    if (modal.canceled) return;

    const newEvent = {
      start: args.start,
      end: args.end,
      id: DayPilot.guid(),
      text: modal.result,
      tags: {},
    };

    const updated = [...events, newEvent];
    setEvents(updated);
    localStorage.setItem("events", JSON.stringify(updated));
    calendar?.events.add(newEvent);
  };

  const onBeforeEventRender = (args: any) => {
    const now = new DayPilot.Date(fakeTime);
    const start = new DayPilot.Date(args.data.start);
    const end = new DayPilot.Date(args.data.end);
    const active = now >= start && now <= end;

    if (active) {
      args.data.backColor = "#7c5cff";
      args.data.fontColor = "#ffffff";
      args.data.borderColor = "#9d85ff";
      if (!String(args.data.text).startsWith("●")) {
        args.data.text = `● ${args.data.text}`;
      }
    } else {
      args.data.backColor = "#232b3d";
      args.data.fontColor = "#d4dcf0";
      args.data.borderColor = "rgba(255,255,255,0.12)";
      args.data.text = String(args.data.text).replace(/^●\s*/, "");
    }
  };

  const [config] = useState({
    viewType: "Week" as const,
    durationBarVisible: false,
    headerHeight: 42,
    hourHeight: 46,
    startHour: 7,
    endHour: 20,
    businessBeginsHour: 8,
    businessEndsHour: 18,
    showAllHours: false,
    timeFormat: "Clock24Hours" as const,
    eventBorderRadius: 8,
  });

  return (
    <section className="panel overflow-hidden">
      <div className="panel-header flex-wrap">
        <div>
          <div className="panel-title">Class Schedule</div>
          <div className="panel-subtitle">
            Drag on the grid to add a class · Sessions automatically roll over attendance
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() =>
              setFakeTime((p) => new Date(p.getTime() + 60 * 60 * 1000))
            }
            className="btn-soft px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            +1 Hour
          </button>
          <button
            type="button"
            onClick={() => setFakeTime(new Date())}
            className="btn-soft px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            Now
          </button>
          <button
            type="button"
            onClick={() => setFakeTime(new Date("2026-10-02T11:30:00"))}
            className="btn-soft px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            Test Overlap
          </button>
          <button
            type="button"
            onClick={() => setFakeTime(new Date("2030-01-01T10:00:00"))}
            className="btn-soft px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            No Class
          </button>
          <span className="font-mono text-[11px] text-[var(--muted)] ml-1 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.06]">
            {fakeTime.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="sa-calendar p-4 overflow-x-auto">
        <DayPilotCalendar
          {...config}
          controlRef={setCalendar}
          onTimeRangeSelected={onTimeRangeSelected}
          onBeforeEventRender={onBeforeEventRender}
        />
      </div>
    </section>
  );
}
