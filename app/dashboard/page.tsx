import DashboardTabs from "./DashboardTabs";
import { supabaseAdmin } from "@/lib/supabase/server";
import NavBar from "@/app/components/NavBar";

export default async function DashboardPage() {
  const { data: projects, error: pErr } = await supabaseAdmin
    .from("projects")
    .select("id,name")
    .order("created_at", { ascending: false });

  if (pErr) {
    console.error(pErr);
  }

  const { data: tasks, error: tErr } = await supabaseAdmin
    .from("tasks")
    .select("id,title,status,priority,start_date,due_date,project_id")
    .order("created_at", { ascending: false });

  if (tErr) {
    console.error(tErr);
  }

  return (
    <main style={{ padding: 18 }}>
      {/* ← ここに入れる */}
      <NavBar current="dashboard" />

      <div style={{ marginTop: 12 }}>
        <DashboardTabs projects={projects ?? []} tasks={tasks ?? []} />
      </div>
    </main>
  );
}
