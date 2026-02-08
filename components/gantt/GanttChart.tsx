"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";

type GanttTask = {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string;
  start_date: string | null; // YYYY-MM-DD
  due_date: string | null; // YYYY-MM-DD
  status: string;
  progress: number;
  type: string;
  priority: string;
};

function toDate(s: string) {
  return new Date(`${s}T00:00:00`);
}
function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
function daysBetween(a: Date, b: Date) {
  return Math.ceil((b.getTime() - a.getTime()) / 86400000);
}
function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}
function fmt(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

export default function GanttChart({ tasks }: { tasks: GanttTask[] }) {
  const [range, setRange] = useState<"30" | "90" | "180">("90");

  const { from, to, totalDays } = useMemo(() => {
    const today = new Date();
    const past = range === "30" ? 7 : range === "90" ? 30 : 60;
    const future = range === "30" ? 23 : range === "90" ? 60 : 120;

    const from = addDays(today, -past);
    const to = addDays(today, future);
    const totalDays = Math.max(1, daysBetween(from, to));
    return { from, to, totalDays };
  }, [range]);

  const groups = useMemo(() => {
    const m = new Map<string, GanttTask[]>();
    for (const t of tasks) {
      const key = t.project_name ?? "（未設定）";
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(t);
    }
    for (const [, arr] of m.entries()) {
      arr.sort((a, b) =>
        (a.due_date ?? "9999-12-31").localeCompare(b.due_date ?? "9999-12-31"),
      );
    }
    return Array.from(m.entries());
  }, [tasks]);

  return (
    <div style={{ marginTop: 16 }}>
      {/* ツールバー */}
      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <span style={{ fontWeight: 800, color: "var(--foreground)" }}>
          表示範囲
        </span>

        <button onClick={() => setRange("30")} style={rangeBtn(range === "30")}>
          30日
        </button>
        <button onClick={() => setRange("90")} style={rangeBtn(range === "90")}>
          90日
        </button>
        <button
          onClick={() => setRange("180")}
          style={rangeBtn(range === "180")}
        >
          180日
        </button>

        <span
          style={{ marginLeft: "auto", color: "var(--muted)", fontSize: 12 }}
        >
          {fmt(from)} 〜 {fmt(to)}
        </span>
      </div>

      {/* 外枠 */}
      <div
        style={{
          border: "1px solid var(--border)",
          borderRadius: 12,
          overflow: "hidden",
          background: "var(--panel)",
        }}
      >
        {/* ヘッダー */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "420px 1fr",
            background: "var(--panel)",
            color: "var(--foreground)",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <div
            style={{
              padding: 12,
              fontWeight: 900,
              borderRight: "1px solid var(--border)",
            }}
          >
            タスク
          </div>
          <div style={{ position: "relative", padding: 12 }}>
            <WeekTicks from={from} to={to} />
          </div>
        </div>

        {/* rows */}
        {groups.map(([projectName, arr]) => (
          <div key={projectName}>
            {/* project header */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "420px 1fr",
                borderTop: "1px solid var(--border)",
                background: "var(--card)",
                color: "var(--foreground)",
              }}
            >
              <div
                style={{
                  padding: "10px 12px",
                  fontWeight: 900,
                  borderRight: "1px solid var(--border)",
                }}
              >
                {projectName}
              </div>
              <div style={{ padding: "10px 12px" }} />
            </div>

            {arr.map((t) => {
              // start/end を補完（片方しかない場合）
              const s = t.start_date
                ? toDate(t.start_date)
                : t.due_date
                  ? addDays(toDate(t.due_date), -1)
                  : null;

              const e = t.due_date
                ? toDate(t.due_date)
                : t.start_date
                  ? addDays(toDate(t.start_date), 1)
                  : null;

              if (!s || !e) return null;

              const sClamped = new Date(
                clamp(s.getTime(), from.getTime(), to.getTime()),
              );
              const eClamped = new Date(
                clamp(e.getTime(), from.getTime(), to.getTime()),
              );

              const leftPct =
                ((daysBetween(from, sClamped) - 1) / totalDays) * 100;
              const widthPct =
                (Math.max(1, daysBetween(sClamped, eClamped)) / totalDays) *
                100;

              const progress = clamp(t.progress ?? 0, 0, 100);

              return (
                <div
                  key={t.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "420px 1fr",
                    borderTop: "1px solid var(--border)",
                    background: "var(--card)",
                    color: "var(--foreground)",
                  }}
                >
                  {/* 左：情報 */}
                  <div
                    style={{
                      padding: 12,
                      borderRight: "1px solid var(--border)",
                    }}
                  >
                    <Link
                      href={`/tasks/${t.id}`}
                      style={{
                        fontWeight: 800,
                        fontSize: 13,
                        color: "var(--foreground)",
                        textDecoration: "none",
                        display: "inline-block",
                      }}
                    >
                      {t.title}
                    </Link>

                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--muted)",
                        marginTop: 4,
                      }}
                    >
                      {t.type} / {t.priority} / {t.status} / {progress}%（
                      {t.start_date ?? "-"} → {t.due_date ?? "-"}）
                    </div>
                  </div>

                  {/* 右：バー */}
                  <div
                    style={{
                      position: "relative",
                      height: 56,
                      padding: "12px 12px",
                    }}
                  >
                    {/* ガイドライン */}
                    <div
                      style={{
                        position: "absolute",
                        left: 12,
                        right: 12,
                        top: 28,
                        height: 1,
                        background:
                          "color-mix(in srgb, var(--border) 75%, transparent 25%)",
                      }}
                    />

                    {/* バー本体 */}
                    <div
                      title={`${t.start_date ?? "-"} → ${t.due_date ?? "-"}`}
                      style={{
                        position: "absolute",
                        left: `calc(12px + ${leftPct} * (100% - 24px) / 100)`,
                        width: `calc(${widthPct} * (100% - 24px) / 100)`,
                        top: 16,
                        height: 20,
                        borderRadius: 999,
                        border: "1px solid var(--border)",
                        background: "var(--background)",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.35)",
                        overflow: "hidden",
                      }}
                    >
                      {/* 進捗 */}
                      <div
                        style={{
                          width: `${progress}%`,
                          height: "100%",
                          background: "var(--primary-bg)",
                        }}
                      />
                      {/* 進捗が見えにくい場合の縁取り */}
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          borderRadius: 999,
                          outline:
                            "1px solid color-mix(in srgb, var(--primary) 35%, transparent 65%)",
                          pointerEvents: "none",
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function rangeBtn(active: boolean): React.CSSProperties {
  return {
    padding: "6px 10px",
    borderRadius: 10,
    border: active
      ? "1px solid color-mix(in srgb, var(--primary) 45%, var(--border) 55%)"
      : "1px solid var(--border)",
    background: active ? "var(--primary-bg)" : "var(--card)",
    color: "var(--foreground)",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 900,
  };
}

function WeekTicks({ from, to }: { from: Date; to: Date }) {
  const totalDays = Math.max(
    1,
    Math.ceil((to.getTime() - from.getTime()) / 86400000),
  );
  const weeks = Math.ceil(totalDays / 7);

  return (
    <div style={{ position: "relative", height: 18 }}>
      {Array.from({ length: weeks + 1 }).map((_, i) => {
        const leftPct = ((i * 7) / totalDays) * 100;
        const labelDate = addDays(from, i * 7);

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `calc(${leftPct}%)`,
              top: 0,
              transform: "translateX(-50%)",
              fontSize: 11,
              color: "var(--muted)",
              whiteSpace: "nowrap",
              userSelect: "none",
            }}
          >
            {fmt(labelDate)}
          </div>
        );
      })}
    </div>
  );
}
