import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/server";
import { createTask } from "@/actions/tasks";
import KanbanBoard from "@/components/tasks/KanbanBoard";
import NavBar from "@/app/components/NavBar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  const sb = supabaseAdmin;

  const { data: project, error: pErr } = await sb
    .from("projects")
    .select("id,name,status")
    .eq("id", projectId)
    .single();

  if (pErr) return <pre>{pErr.message}</pre>;
  if (!project) return <main style={{ padding: 24 }}>Not found</main>;

  const { data: tasks, error: tErr } = await sb
    .from("tasks")
    .select("id,title,status,type,priority,due_date,progress,position")
    .eq("project_id", projectId)
    .order("position", { ascending: true });

  if (tErr) return <pre>{tErr.message}</pre>;

  return (
    <main
      style={{
        padding: 18,
        width: "100%",
        maxWidth: "none",
      }}
    >
      <NavBar
        projectId={projectId}
        projectName={project.name}
        current="kanban"
      />
      {/* 上段：戻る＋右側導線 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <Link
          href="/projects"
          style={{ color: "#93c5fd", textDecoration: "none", fontSize: 14 }}
        >
          ← Projects
        </Link>

        <div style={{ marginLeft: "auto" }}>
          <Link
            href={`/projects/${projectId}/gantt`}
            style={{
              display: "inline-block",
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(255,255,255,0.06)",
              color: "#f8fafc",
              textDecoration: "none",
              fontWeight: 900,
              fontSize: 13,
            }}
          >
            計画ガントへ →
          </Link>
        </div>
      </div>

      {/* タイトル */}
      <div style={{ marginTop: 10 }}>
        <h1 style={{ margin: 0, color: "#f8fafc" }}>{project.name}</h1>
        <div
          style={{
            marginTop: 6,
            color: "rgba(229,231,235,0.70)",
            fontSize: 13,
          }}
        >
          主戦場：かんばん（ドラッグ移動で運用）
        </div>
      </div>

      {/* 追加フォーム（幅いっぱいでも読みやすいように内部だけ控えめ幅） */}
      <section
        style={{
          marginTop: 18,
          background: "#0b1220",
          border: "1px solid rgba(255,255,255,0.10)",
          borderRadius: 16,
          padding: 14,
          boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: 14,
            fontWeight: 900,
            color: "#f8fafc",
          }}
        >
          課題を追加
        </h2>

        <form
          action={createTask}
          style={{
            display: "grid",
            gap: 10,
            marginTop: 12,
            maxWidth: 860, // 入力は読みやすさのためにここだけ制限
          }}
        >
          <input type="hidden" name="projectId" value={projectId} />

          <input
            name="title"
            placeholder="タスク名（例：【見積】LP制作の概算）"
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(255,255,255,0.06)",
              color: "#f8fafc",
              outline: "none",
            }}
          />

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <label style={{ color: "rgba(229,231,235,0.75)", fontSize: 13 }}>
              種別:
              <select
                name="type"
                defaultValue="consult"
                style={{
                  marginLeft: 6,
                  padding: "8px 10px",
                  borderRadius: 10,
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.06)",
                  color: "#f8fafc",
                }}
              >
                <option value="maintenance">保守</option>
                <option value="estimate">見積</option>
                <option value="consult">相談</option>
                <option value="build">作成</option>
              </select>
            </label>

            <label style={{ color: "rgba(229,231,235,0.75)", fontSize: 13 }}>
              優先度:
              <select
                name="priority"
                defaultValue="normal"
                style={{
                  marginLeft: 6,
                  padding: "8px 10px",
                  borderRadius: 10,
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.06)",
                  color: "#f8fafc",
                }}
              >
                <option value="low">低</option>
                <option value="normal">中</option>
                <option value="high">高</option>
                <option value="urgent">緊急</option>
              </select>
            </label>

            <label style={{ color: "rgba(229,231,235,0.75)", fontSize: 13 }}>
              期限:
              <input
                type="date"
                name="due_date"
                style={{
                  marginLeft: 6,
                  padding: "8px 10px",
                  borderRadius: 10,
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.06)",
                  color: "#f8fafc",
                }}
              />
            </label>

            <button
              type="submit"
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                border: "1px solid rgba(56,189,248,0.35)",
                background: "rgba(56,189,248,0.20)",
                color: "#f8fafc",
                fontWeight: 900,
                cursor: "pointer",
              }}
            >
              ＋ 追加
            </button>
          </div>

          <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)" }}>
            ※ 追加後は「未着手」に入ります。ドラッグで状態を動かしてください。
          </div>
        </form>
      </section>

      {/* Kanban：横幅いっぱい＆スクロールしやすく */}
      <section style={{ marginTop: 18 }}>
        <h2 style={{ margin: "0 0 10px 0", color: "#f8fafc" }}>かんばん</h2>

        <div
          style={{
            width: "100%",
            overflowX: "auto",
            paddingBottom: 8,
          }}
        >
          <KanbanBoard tasks={tasks ?? []} projectId={project.id} />
        </div>
      </section>
    </main>
  );
}
