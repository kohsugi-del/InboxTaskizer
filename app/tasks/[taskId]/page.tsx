import { supabaseAdmin } from "@/lib/supabase/server";
import TaskEditForm from "@/components/tasks/TaskEditForm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function TaskEditPage({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  const { taskId } = await params;

  const sb = supabaseAdmin;

  const { data: task, error } = await sb
    .from("tasks")
    .select(
      "id, project_id, title, type, priority, status, progress, start_date, due_date, description",
    )
    .eq("id", taskId)
    .single();

  if (error) return <pre>{error.message}</pre>;
  if (!task) return <main style={{ padding: 24 }}>Not found</main>;

  return (
    <main style={{ padding: 24, maxWidth: 900 }}>
      <a href={task.project_id ? `/projects/${task.project_id}` : "/projects"}>
        ← 戻る
      </a>
      <h1 style={{ marginTop: 12 }}>タスク編集</h1>
      <TaskEditForm task={task} />
    </main>
  );
}
