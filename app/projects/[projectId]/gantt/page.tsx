import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/server";
import GanttMonth from "@/app/components/GanttMonth";
import NavBar from "@/app/components/NavBar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ProjectGanttPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  const sb = supabaseAdmin;

  const { data: project, error: pErr } = await sb
    .from("projects")
    .select("id,name")
    .eq("id", projectId)
    .single();

  if (pErr) return <pre>{pErr.message}</pre>;
  if (!project) return <main style={{ padding: 24 }}>Not found</main>;

  const { data: tasks, error: tErr } = await sb
    .from("tasks")
    .select("id,title,status,priority,start_date,due_date,project_id")
    .eq("project_id", projectId)
    .order("due_date", { ascending: true });

  if (tErr) return <pre>{tErr.message}</pre>;

  return (
    <main style={{ padding: 18, width: "100%", maxWidth: "none" }}>
      <NavBar
        projectId={projectId}
        projectName={project.name}
        current="gantt"
      />
      {/* ナビ */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 10,
        }}
      >
        <Link
          href={`/projects/${projectId}`}
          style={{ color: "#93c5fd", textDecoration: "none", fontSize: 14 }}
        >
          ← かんばんに戻る
        </Link>

        <div style={{ marginLeft: "auto" }}>
          <Link
            href="/dashboard"
            style={{
              color: "#f8fafc",
              textDecoration: "none",
              fontSize: 13,
              fontWeight: 800,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(255,255,255,0.06)",
              padding: "8px 12px",
              borderRadius: 12,
            }}
          >
            Dashboardへ
          </Link>
        </div>
      </div>

      {/* タイトル */}
      <div style={{ marginBottom: 14 }}>
        <h1 style={{ margin: 0, color: "#f8fafc" }}>
          {project.name} — 計画ガント
        </h1>
        <div
          style={{
            marginTop: 6,
            color: "rgba(229,231,235,0.70)",
            fontSize: 13,
          }}
        >
          月単位でスケジュールを確認・調整する画面（横幅いっぱい表示）
        </div>
      </div>

      {/* ガント：横スクロール前提で大きく見せる */}
      <div style={{ width: "100%", overflowX: "auto" }}>
        <GanttMonth tasks={tasks ?? []} />
      </div>
    </main>
  );
}
