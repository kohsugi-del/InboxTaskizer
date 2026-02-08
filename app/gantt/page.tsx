import { supabaseAdmin } from "@/lib/supabase/server";
import GanttChart from "@/components/gantt/GanttChart";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function GanttPage() {
  const sb = supabaseAdmin;

  // start_date または due_date が入っているタスクだけ
  const { data: tasks, error } = await sb
    .from("tasks")
    .select(
      "id,title,project_id,start_date,due_date,status,progress,type,priority",
    )
    .or("start_date.not.is.null,due_date.not.is.null")
    .order("due_date", { ascending: true });

  if (error) return <pre>{error.message}</pre>;

  // プロジェクト名も表示したいので projects を取得（まとめて）
  const projectIds = Array.from(
    new Set((tasks ?? []).map((t) => t.project_id).filter(Boolean)),
  );
  const { data: projects } = projectIds.length
    ? await sb
        .from("projects")
        .select("id,name")
        .in("id", projectIds as string[])
    : { data: [] as { id: string; name: string }[] };

  const projectMap = new Map(
    (projects ?? []).map((p) => [p.id, p.name] as const),
  );

  const viewTasks = (tasks ?? []).map((t) => ({
    ...t,
    project_name: t.project_id
      ? (projectMap.get(t.project_id) ?? "（不明）")
      : "（未設定）",
  }));

  return (
    <main style={{ padding: 24, maxWidth: 1200 }}>
      <h1>Gantt</h1>
      <p style={{ opacity: 0.7, marginTop: 6 }}>
        start_date / due_date が入っているタスクのみ表示
      </p>

      <GanttChart tasks={viewTasks} />
    </main>
  );
}
