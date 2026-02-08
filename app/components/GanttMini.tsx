"use client";

import React, { useMemo } from "react";

type Task = {
  id: string;
  title: string;
  status: string;
  priority: string;
  start_date: string | null;
  due_date: string | null;
};

export default function GanttMini({ tasks }: { tasks: Task[] }) {
  const DAY_W = 34;
  const RANGE_DAYS = 14;
  const today = new Date();

  function toYmd(d: Date) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
  function diffDays(a: Date, b: Date) {
    return Math.floor((a.getTime() - b.getTime()) / 86400000);
  }
  function clampDate(date: Date, min: Date, max: Date) {
    const t = date.getTime();
    return new Date(Math.min(Math.max(t, min.getTime()), max.getTime()));
  }
  function isSameDate(a: Date, b: Date) {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }
  function isWeekend(d: Date) {
    const w = d.getDay();
    return w === 0 || w === 6;
  }
  function barColor(t: Task) {
    const s = (t.status ?? "").toLowerCase();
    const p = (t.priority ?? "").toLowerCase();
    if (s === "done") return "#334155";
    if (s === "waiting") return "#a16207";
    if (s === "review") return "#7c3aed";
    if (s === "doing") return "#0284c7";
    // todoはpriorityで
    if (p === "urgent") return "#ef4444";
    if (p === "high") return "#f97316";
    if (p === "normal") return "#22c55e";
    if (p === "low") return "#10b981";
    return "#22c55e";
  }

  const { start, end, days } = useMemo(() => {
    const s = new Date(today);
    const e = new Date(today);
    e.setDate(e.getDate() + RANGE_DAYS - 1);
    const list = Array.from({ length: RANGE_DAYS }, (_, i) => {
      const d = new Date(s);
      d.setDate(s.getDate() + i);
      return d;
    });
    return { start: s, end: e, days: list };
  }, []);

  // 期限が近い＆重要度高い順に上位を表示（ミニなので絞る）
  const view = useMemo(() => {
    const filtered = tasks
      .map((t) => {
        if (!t.start_date || !t.due_date) return null;
        const s0 = new Date(t.start_date);
        const e0 = new Date(t.due_date);
        if (e0 < start || s0 > end) return null;

        const cs = clampDate(s0, start, end);
        const ce = clampDate(e0, start, end);
        const left = diffDays(cs, start);
        const width = diffDays(ce, cs) + 1;

        const pr = (t.priority ?? "").toLowerCase();
        const prScore =
          pr === "urgent" ? 4 : pr === "high" ? 3 : pr === "normal" ? 2 : 1;
        const dueScore = t.due_date
          ? -diffDays(new Date(t.due_date), today)
          : -999;

        return {
          ...t,
          _left: left,
          _width: width,
          _score: prScore * 1000 + dueScore,
        };
      })
      .filter(Boolean) as any[];

    return filtered.sort((a, b) => b._score - a._score).slice(0, 8);
  }, [tasks, start, end]);

  return (
    <section
      style={{
        background: "#0b1220",
        color: "#e5e7eb",
        border: "1px solid rgba(255,255,255,0.10)",
        borderRadius: 16,
        padding: 14,
        boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 900, color: "#f8fafc" }}>
            ミニガント（2週間）
          </div>
          <div style={{ fontSize: 12, color: "rgba(229,231,235,0.70)" }}>
            {toYmd(start)} 〜 {toYmd(end)}
          </div>
        </div>
        <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)" }}>
          重要タスクを上位表示
        </div>
      </div>

      <div
        style={{
          overflowX: "auto",
          marginTop: 10,
          borderRadius: 12,
          border: "1px solid rgba(255,255,255,0.10)",
          background: "#0a1020",
        }}
      >
        <div style={{ minWidth: 220 + days.length * DAY_W }}>
          <div
            style={{
              display: "flex",
              borderBottom: "1px solid rgba(255,255,255,0.10)",
            }}
          >
            <div
              style={{
                width: 220,
                padding: "8px 10px",
                fontSize: 12,
                fontWeight: 800,
                color: "#f8fafc",
                borderRight: "1px solid rgba(255,255,255,0.10)",
              }}
            >
              タスク
            </div>
            {days.map((d) => (
              <div
                key={d.toISOString()}
                style={{
                  width: DAY_W,
                  height: 34,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 11,
                  fontWeight: isSameDate(d, today) ? 900 : 600,
                  color: isSameDate(d, today)
                    ? "#fff"
                    : "rgba(229,231,235,0.78)",
                  borderRight: "1px solid rgba(255,255,255,0.06)",
                  background: isWeekend(d)
                    ? "rgba(255,255,255,0.04)"
                    : "transparent",
                }}
              >
                {d.getDate()}
              </div>
            ))}
          </div>

          {view.length === 0 ? (
            <div
              style={{
                padding: 12,
                fontSize: 12,
                color: "rgba(229,231,235,0.70)",
              }}
            >
              2週間内に該当するタスクがありません
            </div>
          ) : (
            view.map((t) => (
              <div
                key={t.id}
                style={{
                  display: "flex",
                  borderTop: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <div
                  style={{
                    width: 220,
                    padding: "8px 10px",
                    borderRight: "1px solid rgba(255,255,255,0.10)",
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: "#f8fafc",
                      lineHeight: 1.25,
                    }}
                  >
                    {t.title}
                  </div>
                  <div
                    style={{
                      marginTop: 3,
                      fontSize: 11,
                      color: "rgba(229,231,235,0.65)",
                    }}
                  >
                    {t.status} / {t.priority}
                  </div>
                </div>

                <div
                  style={{ position: "relative", display: "flex", height: 42 }}
                >
                  {days.map((d) => (
                    <div
                      key={d.toISOString()}
                      style={{
                        width: DAY_W,
                        height: 42,
                        borderRight: "1px solid rgba(255,255,255,0.06)",
                        background: isWeekend(d)
                          ? "rgba(255,255,255,0.03)"
                          : "transparent",
                      }}
                    >
                      {isSameDate(d, today) && (
                        <div
                          style={{
                            width: 2,
                            height: "100%",
                            margin: "0 auto",
                            background: "rgba(56,189,248,0.65)",
                          }}
                        />
                      )}
                    </div>
                  ))}

                  <div
                    style={{
                      position: "absolute",
                      top: "50%",
                      transform: "translateY(-50%)",
                      left: t._left * DAY_W + 6,
                      width: Math.max(10, t._width * DAY_W - 12),
                      height: 16,
                      borderRadius: 999,
                      background: barColor(t),
                      boxShadow: "0 6px 14px rgba(0,0,0,0.35)",
                      outline: "1px solid rgba(255,255,255,0.18)",
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
