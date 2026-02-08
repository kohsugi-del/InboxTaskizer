"use client";

import React, { useMemo, useState } from "react";

type Task = {
  id: string;
  title: string;
  status: string; // todo/doing/review/waiting/done
  priority: string; // low/normal/high/urgent
  start_date: string | null;
  due_date: string | null;
};

type Props = { tasks: Task[] };

// ✅ Kanbanのキーはそのまま、表示だけ日本語に
const COLUMNS = [
  { key: "todo", label: "未着手" },
  { key: "doing", label: "進行中" },
  { key: "review", label: "確認待ち" },
  { key: "waiting", label: "保留" },
  { key: "done", label: "完了" },
] as const;

type ColKey = (typeof COLUMNS)[number]["key"];

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}
function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}
function toYmd(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function clampDate(date: Date, min: Date, max: Date) {
  const t = date.getTime();
  return new Date(Math.min(Math.max(t, min.getTime()), max.getTime()));
}
function diffDays(a: Date, b: Date) {
  return Math.floor((a.getTime() - b.getTime()) / 86400000);
}
function isWeekend(d: Date) {
  const w = d.getDay();
  return w === 0 || w === 6;
}
function isSameDate(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// --- 行高（優先度/状態） ---
function rowHeightPx(t: Task) {
  const s = (t.status ?? "").toLowerCase();
  const p = (t.priority ?? "").toLowerCase();

  if (s === "done") return 44;
  if (p === "urgent") return 64;
  if (p === "high") return 56;
  if (p === "normal") return 50;
  if (p === "low") return 46;
  return 50;
}

// --- バー色（状態優先＋未着手は優先度で差） ---
function barColor(t: Task) {
  const s = (t.status ?? "").toLowerCase();
  const p = (t.priority ?? "").toLowerCase();

  if (s === "done") return "#334155"; // 完了
  if (s === "waiting") return "#a16207"; // 保留
  if (s === "review") return "#7c3aed"; // 確認待ち
  if (s === "doing") return "#0284c7"; // 進行中
  if (s === "todo") {
    if (p === "urgent") return "#ef4444"; // 緊急
    if (p === "high") return "#f97316"; // 高
    if (p === "normal") return "#22c55e"; // 中
    if (p === "low") return "#10b981"; // 低
  }

  if (p === "urgent") return "#ef4444";
  if (p === "high") return "#f97316";
  return "#22c55e";
}

function barOutline() {
  return "1px solid rgba(255,255,255,0.18)";
}

// ✅ priority の日本語化（ガント側表示用）
function priorityJa(p: string) {
  switch ((p ?? "").toLowerCase()) {
    case "low":
      return "低";
    case "normal":
      return "中";
    case "high":
      return "高";
    case "urgent":
      return "緊急";
    default:
      return p || "-";
  }
}

export default function GanttMonth({ tasks }: Props) {
  const [monthOffset, setMonthOffset] = useState(0);

  // 折りたたみ（完了は初期で畳む）
  const [collapsed, setCollapsed] = useState<Record<ColKey, boolean>>({
    todo: false,
    doing: false,
    review: false,
    waiting: false,
    done: true,
  });

  const DAY_W = 44;
  const today = new Date();

  const { monthStart, monthEnd, days, monthLabel } = useMemo(() => {
    const target = addMonths(new Date(), monthOffset);
    const ms = startOfMonth(target);
    const me = endOfMonth(target);

    const count = me.getDate();
    const list = Array.from({ length: count }, (_, i) => {
      const d = new Date(ms);
      d.setDate(ms.getDate() + i);
      return d;
    });

    return {
      monthStart: ms,
      monthEnd: me,
      days: list,
      monthLabel: `${ms.getFullYear()}年${ms.getMonth() + 1}月`,
    };
  }, [monthOffset]);

  const viewTasks = useMemo(() => {
    return tasks
      .map((t) => {
        if (!t.start_date || !t.due_date) return null;

        const s0 = new Date(t.start_date);
        const e0 = new Date(t.due_date);
        if (Number.isNaN(s0.getTime()) || Number.isNaN(e0.getTime()))
          return null;

        const start = s0.getTime() <= e0.getTime() ? s0 : e0;
        const end = s0.getTime() <= e0.getTime() ? e0 : s0;

        if (end < monthStart || start > monthEnd) return null;

        const cs = clampDate(start, monthStart, monthEnd);
        const ce = clampDate(end, monthStart, monthEnd);

        const leftDays = diffDays(cs, monthStart);
        const widthDays = diffDays(ce, cs) + 1;

        return {
          ...t,
          _leftDays: leftDays,
          _widthDays: widthDays,
          _cs: cs,
          _ce: ce,
          _start: start,
          _end: end,
        };
      })
      .filter(Boolean) as Array<
      Task & {
        _leftDays: number;
        _widthDays: number;
        _cs: Date;
        _ce: Date;
        _start: Date;
        _end: Date;
      }
    >;
  }, [tasks, monthStart, monthEnd]);

  const grouped = useMemo(() => {
    const map = new Map<ColKey, typeof viewTasks>();
    for (const c of COLUMNS) map.set(c.key, []);
    for (const t of viewTasks) {
      const k = (t.status ?? "todo").toLowerCase() as ColKey;
      if (map.has(k)) map.get(k)!.push(t);
      else map.get("todo")!.push(t);
    }
    return map;
  }, [viewTasks]);

  function toggle(col: ColKey) {
    setCollapsed((prev) => ({ ...prev, [col]: !prev[col] }));
  }

  return (
    <section
      style={{
        background: "#0b1220",
        color: "#e5e7eb",
        border: "1px solid rgba(255,255,255,0.10)",
        borderRadius: 16,
        padding: 16,
        boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
      }}
    >
      {/* ヘッダー */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc" }}>
            ガント（列ごとに折りたたみ）
          </div>
          <div style={{ fontSize: 13, color: "rgba(229,231,235,0.75)" }}>
            {monthLabel}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <button
            onClick={() => setMonthOffset((v) => v - 1)}
            style={{
              background: "rgba(255,255,255,0.06)",
              color: "#f8fafc",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 10,
              padding: "6px 10px",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            ← 前月
          </button>
          <button
            onClick={() => setMonthOffset(0)}
            style={{
              background: "rgba(255,255,255,0.06)",
              color: "#f8fafc",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 10,
              padding: "6px 10px",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            今月
          </button>
          <button
            onClick={() => setMonthOffset((v) => v + 1)}
            style={{
              background: "rgba(255,255,255,0.06)",
              color: "#f8fafc",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 10,
              padding: "6px 10px",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            翌月 →
          </button>

          <div
            style={{
              fontSize: 12,
              color: "rgba(229,231,235,0.65)",
              marginLeft: 6,
            }}
          >
            {toYmd(monthStart)} 〜 {toYmd(monthEnd)}
          </div>
        </div>
      </div>

      {/* 本体 */}
      <div
        style={{
          marginTop: 12,
          overflowX: "auto",
          borderRadius: 14,
          border: "1px solid rgba(255,255,255,0.10)",
          background: "#0a1020",
        }}
      >
        <div style={{ minWidth: 260 + days.length * DAY_W }}>
          {/* 日付ヘッダー */}
          <div
            style={{
              position: "sticky",
              top: 0,
              zIndex: 10,
              display: "flex",
              borderBottom: "1px solid rgba(255,255,255,0.10)",
              background: "#0a1020",
            }}
          >
            <div
              style={{
                width: 260,
                flexShrink: 0,
                padding: "10px 12px",
                fontSize: 13,
                fontWeight: 800,
                color: "#f8fafc",
                borderRight: "1px solid rgba(255,255,255,0.10)",
              }}
            >
              タスク
            </div>

            <div style={{ display: "flex" }}>
              {days.map((d) => {
                const weekend = isWeekend(d);
                const isT = monthOffset === 0 && isSameDate(d, today);
                return (
                  <div
                    key={d.toISOString()}
                    title={toYmd(d)}
                    style={{
                      width: DAY_W,
                      height: 40,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      color: isT ? "#ffffff" : "rgba(229,231,235,0.78)",
                      fontWeight: isT ? 800 : 600,
                      borderRight: "1px solid rgba(255,255,255,0.06)",
                      background: weekend
                        ? "rgba(255,255,255,0.04)"
                        : "transparent",
                    }}
                  >
                    {d.getDate()}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 列ごとのグループ */}
          {COLUMNS.map((col) => {
            const items = grouped.get(col.key) ?? [];
            const isClosed = collapsed[col.key];

            return (
              <div
                key={col.key}
                style={{ borderTop: "1px solid rgba(255,255,255,0.10)" }}
              >
                {/* グループ見出し */}
                <button
                  onClick={() => toggle(col.key)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "10px 12px",
                    background: "rgba(255,255,255,0.03)",
                    border: "none",
                    cursor: "pointer",
                    color: "#f8fafc",
                    textAlign: "left",
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 10 }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 900 }}>
                      {isClosed ? "▶" : "▼"} {col.label}
                    </span>
                    <span
                      style={{
                        fontSize: 12,
                        color: "rgba(229,231,235,0.75)",
                        border: "1px solid rgba(255,255,255,0.12)",
                        background: "rgba(255,255,255,0.04)",
                        padding: "2px 8px",
                        borderRadius: 999,
                      }}
                    >
                      {items.length}件
                    </span>
                  </div>

                  <div
                    style={{ fontSize: 12, color: "rgba(229,231,235,0.65)" }}
                  >
                    {isClosed ? "クリックで展開" : "クリックで折りたたみ"}
                  </div>
                </button>

                {/* 行 */}
                {!isClosed && (
                  <>
                    {items.length === 0 ? (
                      <div
                        style={{
                          padding: "10px 12px",
                          fontSize: 13,
                          color: "rgba(229,231,235,0.70)",
                        }}
                      >
                        この列に当月対象のタスクはありません
                      </div>
                    ) : (
                      items.map((t) => {
                        const H = rowHeightPx(t);
                        const clamped =
                          t._start < monthStart || t._end > monthEnd;

                        return (
                          <div
                            key={t.id}
                            style={{
                              display: "flex",
                              borderTop: "1px solid rgba(255,255,255,0.08)",
                            }}
                          >
                            {/* 左 */}
                            <div
                              style={{
                                width: 260,
                                flexShrink: 0,
                                padding: "10px 12px",
                                borderRight: "1px solid rgba(255,255,255,0.10)",
                              }}
                            >
                              <div
                                style={{
                                  fontSize: 13,
                                  fontWeight: 800,
                                  color: "#f8fafc",
                                  lineHeight: 1.25,
                                }}
                              >
                                {t.title}
                              </div>
                              <div
                                style={{
                                  marginTop: 4,
                                  fontSize: 12,
                                  color: "rgba(229,231,235,0.65)",
                                }}
                              >
                                {toYmd(t._start)} 〜 {toYmd(t._end)}
                                {clamped ? "（月外あり）" : ""}
                              </div>
                              <div
                                style={{
                                  marginTop: 4,
                                  fontSize: 12,
                                  color: "rgba(229,231,235,0.65)",
                                }}
                              >
                                優先度：
                                <span
                                  style={{ color: "#f8fafc", fontWeight: 800 }}
                                >
                                  {priorityJa(t.priority)}
                                </span>
                              </div>
                            </div>

                            {/* 右 */}
                            <div
                              style={{
                                position: "relative",
                                display: "flex",
                                height: H,
                              }}
                            >
                              {days.map((d) => {
                                const weekend = isWeekend(d);
                                const isT =
                                  monthOffset === 0 && isSameDate(d, today);
                                return (
                                  <div
                                    key={d.toISOString()}
                                    style={{
                                      width: DAY_W,
                                      height: H,
                                      borderRight:
                                        "1px solid rgba(255,255,255,0.06)",
                                      background: weekend
                                        ? "rgba(255,255,255,0.03)"
                                        : "transparent",
                                    }}
                                  >
                                    {/* 今日の縦ライン */}
                                    {isT && (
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
                                );
                              })}

                              {/* バー */}
                              <div
                                title={`${t.title} (${toYmd(t._start)}〜${toYmd(t._end)})`}
                                style={{
                                  position: "absolute",
                                  top: "50%",
                                  transform: "translateY(-50%)",
                                  left: t._leftDays * DAY_W + 6,
                                  width: Math.max(
                                    12,
                                    t._widthDays * DAY_W - 12,
                                  ),
                                  height: Math.max(
                                    16,
                                    Math.min(26, Math.round(H * 0.42)),
                                  ),
                                  borderRadius: 999,
                                  background: barColor(t),
                                  boxShadow: "0 6px 16px rgba(0,0,0,0.35)",
                                  outline: barOutline(),
                                }}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{ marginTop: 8, fontSize: 12, color: "rgba(229,231,235,0.60)" }}
      >
        ※
        状態（未着手/進行中/確認待ち/保留/完了）と優先度で、バー色・行高を変えています。
      </div>
    </section>
  );
}
