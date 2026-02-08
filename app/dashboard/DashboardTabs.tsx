"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import GanttMini from "@/app/components/GanttMini";
import { createTask } from "@/actions/tasks";

type Project = { id: string; name: string };
type Task = {
  id: string;
  title: string;
  status: string;
  priority: string;
  start_date: string | null;
  due_date: string | null;
  project_id: string;
};

export default function DashboardTabs({
  projects,
  tasks,
}: {
  projects: Project[];
  tasks: Task[];
}) {
  const [tab, setTab] = useState<"overview" | "mini-gantt">("overview");
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");

  const projectTasks = useMemo(
    () => tasks.filter((t) => t.project_id === projectId),
    [tasks, projectId],
  );

  const summary = useMemo(() => {
    const c = { backlog: 0, todo: 0, doing: 0, review: 0, waiting: 0, done: 0 };
    for (const t of projectTasks) {
      const s = (t.status ?? "todo").toLowerCase() as keyof typeof c;
      if (c[s] !== undefined) c[s] += 1;
    }
    return c;
  }, [projectTasks]);

  async function onQuickAdd(formData: FormData) {
    const title = String(formData.get("title") ?? "").trim();
    if (!title) return;
    if (!projectId) return;

    // ✅ createTask が FormData を受け取る前提に合わせる
    const fd = new FormData();
    fd.set("projectId", projectId);
    fd.set("title", title);

    // 既定値（必要なら actions 側でデフォルトでもOK）
    fd.set("status", "todo");
    fd.set("priority", "normal");

    // null の代わりに「空文字」or 未設定にする（FormDataはnullを持てない）
    // createTask 側が空文字を許容するなら set してOK
    // ここは「未設定」にしたいので set しないのが安全
    // fd.set("start_date", "");
    // fd.set("due_date", "");

    await createTask(fd);

    // 入力欄をクリアしたい場合（任意）
    // formData.set("title", ""); // FormData自体はDOMに反映されないので、必要ならrefでresetする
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
      {/* 上部：プロジェクト選択 + ナビ */}
      <div
        style={{
          display: "flex",
          gap: 10,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 900, color: "#f8fafc" }}>
          ダッシュボード
        </div>

        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          style={{
            background: "rgba(255,255,255,0.06)",
            color: "#f8fafc",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 10,
            padding: "6px 10px",
            fontSize: 13,
          }}
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id} style={{ background: "#0b1220" }}>
              {p.name}
            </option>
          ))}
        </select>

        <div
          style={{
            marginLeft: "auto",
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <Link
            href={`/projects/${projectId}`}
            style={{
              textDecoration: "none",
              background: "rgba(255,255,255,0.06)",
              color: "#f8fafc",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 10,
              padding: "6px 10px",
              fontSize: 13,
              fontWeight: 800,
            }}
          >
            かんばん（主戦場）へ
          </Link>
          <Link
            href={`/projects/${projectId}/gantt`}
            style={{
              textDecoration: "none",
              background: "rgba(255,255,255,0.06)",
              color: "#f8fafc",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 10,
              padding: "6px 10px",
              fontSize: 13,
              fontWeight: 800,
            }}
          >
            計画ガントへ
          </Link>
        </div>
      </div>

      {/* タブ */}
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => setTab("overview")}
          style={{
            background:
              tab === "overview"
                ? "rgba(56,189,248,0.18)"
                : "rgba(255,255,255,0.06)",
            color: "#f8fafc",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 999,
            padding: "6px 12px",
            fontSize: 13,
            cursor: "pointer",
            fontWeight: 900,
          }}
        >
          概要
        </button>
        <button
          type="button"
          onClick={() => setTab("mini-gantt")}
          style={{
            background:
              tab === "mini-gantt"
                ? "rgba(56,189,248,0.18)"
                : "rgba(255,255,255,0.06)",
            color: "#f8fafc",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 999,
            padding: "6px 12px",
            fontSize: 13,
            cursor: "pointer",
            fontWeight: 900,
          }}
        >
          ミニガント
        </button>
      </div>

      {/* コンテンツ */}
      <div style={{ marginTop: 12 }}>
        {tab === "overview" ? (
          <>
            {/* サマリ */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                gap: 10,
              }}
            >
              {[
                ["バックログ", summary.backlog],
                ["未着手", summary.todo],
                ["進行中", summary.doing],
                ["確認待ち", summary.review],
                ["保留", summary.waiting],
                ["完了", summary.done],
              ].map(([label, count]) => (
                <div
                  key={String(label)}
                  style={{
                    border: "1px solid rgba(255,255,255,0.10)",
                    background: "rgba(255,255,255,0.04)",
                    borderRadius: 14,
                    padding: 12,
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      color: "rgba(229,231,235,0.70)",
                      fontWeight: 800,
                    }}
                  >
                    {label}
                  </div>
                  <div
                    style={{ fontSize: 20, fontWeight: 900, color: "#f8fafc" }}
                  >
                    {count as any}
                  </div>
                </div>
              ))}
            </div>

            {/* 追加ボタン（クイック追加） */}
            <form
              action={onQuickAdd}
              style={{
                marginTop: 12,
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <input
                name="title"
                placeholder="課題を追加（タイトル）"
                style={{
                  flex: "1 1 280px",
                  background: "rgba(255,255,255,0.06)",
                  color: "#f8fafc",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 12,
                  padding: "10px 12px",
                  fontSize: 13,
                  outline: "none",
                }}
              />
              <button
                type="submit"
                style={{
                  background: "rgba(56,189,248,0.20)",
                  color: "#f8fafc",
                  border: "1px solid rgba(56,189,248,0.35)",
                  borderRadius: 12,
                  padding: "10px 14px",
                  fontSize: 13,
                  cursor: "pointer",
                  fontWeight: 900,
                }}
              >
                ＋ 追加
              </button>
            </form>

            <div
              style={{
                marginTop: 8,
                fontSize: 12,
                color: "rgba(229,231,235,0.65)",
              }}
            >
              ※ 詳細な編集・ドラッグ運用は「かんばん（主戦場）」で行う想定
            </div>
          </>
        ) : (
          <GanttMini tasks={projectTasks} />
        )}
      </div>
    </section>
  );
}
