"use server";

import { supabaseAdmin } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

/**
 * 作成（FormData版）
 * - Dashboardの「クイック追加」でも
 * - プロジェクト内の「追加」でも
 * 同じActionで動かせる設計
 */
export async function createTask(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "");
  const title = String(formData.get("title") ?? "").trim();

  const type = String(formData.get("type") ?? "consult");
  const priority = String(formData.get("priority") ?? "normal");

  const startDateRaw = String(formData.get("start_date") ?? "").trim();
  const dueDateRaw = String(formData.get("due_date") ?? "").trim();

  if (!projectId) throw new Error("projectId is required");
  if (!title) throw new Error("title is required");

  const start_date = startDateRaw ? startDateRaw : null; // "YYYY-MM-DD" or null
  const due_date = dueDateRaw ? dueDateRaw : null; // "YYYY-MM-DD" or null

  // start <= due の軽いチェック（両方ある場合）
  if (start_date && due_date && start_date > due_date) {
    throw new Error("開始日は期限日より前にしてください");
  }

  const sb = supabaseAdmin;
  const { error } = await sb.from("tasks").insert({
    project_id: projectId,
    title,
    type,
    priority,
    status: "todo",
    start_date,
    due_date,
  });

  if (error) throw new Error(error.message);

  // ✅ 画面更新
  revalidatePath("/dashboard");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/gantt`);
}

/**
 * ステータス更新（FormData版）
 */
const ALLOWED = [
  "backlog",
  "todo",
  "doing",
  "review",
  "waiting",
  "done",
  "cancelled",
] as const;
type Status = (typeof ALLOWED)[number];

export async function updateTaskStatus(formData: FormData) {
  const taskId = String(formData.get("taskId") ?? "");
  const status = String(formData.get("status") ?? "");

  if (!taskId) throw new Error("taskId is required");
  if (!ALLOWED.includes(status as Status)) throw new Error("invalid status");

  const sb = supabaseAdmin;
  const { data: task, error: tErr } = await sb
    .from("tasks")
    .select("id,project_id")
    .eq("id", taskId)
    .single();

  if (tErr) throw new Error(tErr.message);

  const { error } = await sb.from("tasks").update({ status }).eq("id", taskId);
  if (error) throw new Error(error.message);

  // ✅ 画面更新
  revalidatePath("/dashboard");
  revalidatePath(`/projects/${task.project_id}`);
  revalidatePath(`/projects/${task.project_id}/gantt`);
}

type ActionState = { ok: boolean; message?: string };

const STATUS = [
  "backlog",
  "todo",
  "doing",
  "review",
  "waiting",
  "done",
  "cancelled",
] as const;
const TYPE = ["maintenance", "estimate", "consult", "build"] as const;
const PRIORITY = ["low", "normal", "high", "urgent"] as const;

function asDateOrNull(v: string) {
  const s = v.trim();
  return s ? s : null; // YYYY-MM-DD or null
}

function isType(v: string): v is (typeof TYPE)[number] {
  return TYPE.includes(v as any);
}
function isPriority(v: string): v is (typeof PRIORITY)[number] {
  return PRIORITY.includes(v as any);
}

/**
 * Inboxのメールから課題化（FormData版）
 * - 課題化ボタン押下 → 簡単設定モーダル → 確定でこのActionを叩く
 *
 * 前提（推奨）:
 * - tasks テーブルに source_mail_id（text/uuid）列があると重複防止できる
 * - inbox側（例: inbox_mails）に task_id/taskized_at があると運用がラク（無くてもOK）
 */
export async function taskizeFromMail(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "");
  const mailId = String(formData.get("mailId") ?? "");
  const subject = String(formData.get("subject") ?? "").trim();

  const typeRaw = String(formData.get("type") ?? "consult");
  const priorityRaw = String(formData.get("priority") ?? "normal");
  const dueDateRaw = String(formData.get("due_date") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  if (!projectId) throw new Error("projectId is required");
  if (!mailId) throw new Error("mailId is required");
  if (!subject) throw new Error("subject is required");

  const type = isType(typeRaw) ? typeRaw : "consult";
  const priority = isPriority(priorityRaw) ? priorityRaw : "normal";
  const due_date = asDateOrNull(dueDateRaw);

  // すでに課題化済みを防ぐ（tasksに source_mail_id がある前提）
  // ※ tasksにその列が無い場合は、ここをコメントアウトするか別ロジックに変えてください
  const { data: exist, error: exErr } = await supabaseAdmin
    .from("tasks")
    .select("id")
    .eq("source_mail_id", mailId)
    .maybeSingle();

  if (exErr) throw new Error(exErr.message);
  if (exist?.id) throw new Error("このメールはすでに課題化されています");

  // tasks を作成
  const { data: inserted, error } = await supabaseAdmin
    .from("tasks")
    .insert({
      project_id: projectId,
      title: subject,
      description: note || null,
      type,
      priority,
      status: "todo",
      start_date: null,
      due_date,
      source_mail_id: mailId, // ★ tasksにこの列が必要（推奨）
    })
    .select("id,project_id")
    .single();

  if (error) throw new Error(error.message);

  // Inbox側を「課題化済み」にする（テーブル名/カラムはあなたのDBに合わせて変更）
  // 例）inboxテーブルが `inbox_mails` で、id=mailId が存在する想定
  // もしテーブル/列が無いなら、このブロックは削除orコメントアウトでOK
  await supabaseAdmin
    .from("inbox_messages")
    .update({
      task_id: inserted.id,
      taskized_at: new Date().toISOString(),
    })
    .eq("id", mailId);

  // ✅ 画面更新
  revalidatePath("/dashboard");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/gantt`);
  revalidatePath("/inbox");
}

/**
 * 詳細編集（useActionState用）
 */
export async function updateTask(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const projectId = String(formData.get("project_id") ?? ""); // revalidate用（任意）
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  const type = String(formData.get("type") ?? "consult");
  const priority = String(formData.get("priority") ?? "normal");
  const status = String(formData.get("status") ?? "todo");

  const progressRaw = String(formData.get("progress") ?? "0").trim();
  const start_date = asDateOrNull(String(formData.get("start_date") ?? ""));
  const due_date = asDateOrNull(String(formData.get("due_date") ?? ""));

  if (!id) return { ok: false, message: "id is required" };
  if (!title) return { ok: false, message: "タスク名を入力してください" };
  if (!TYPE.includes(type as any))
    return { ok: false, message: "typeが不正です" };
  if (!PRIORITY.includes(priority as any))
    return { ok: false, message: "priorityが不正です" };
  if (!STATUS.includes(status as any))
    return { ok: false, message: "statusが不正です" };

  const p = Number(progressRaw);
  if (!Number.isFinite(p) || p < 0 || p > 100) {
    return { ok: false, message: "進捗は0〜100で入力してください" };
  }

  // start <= due の軽いチェック（両方ある場合）
  if (start_date && due_date && start_date > due_date) {
    return { ok: false, message: "開始日は期限日より前にしてください" };
  }

  const sb = supabaseAdmin;
  const { error } = await sb
    .from("tasks")
    .update({
      title,
      description: description || null,
      type,
      priority,
      status,
      progress: Math.round(p),
      start_date,
      due_date,
    })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  // ✅ 画面更新
  revalidatePath(`/tasks/${id}`);
  revalidatePath("/dashboard");
  if (projectId) {
    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/gantt`);
  } else {
    // projectIdが渡ってこないケースでも、最低限ガント一覧などを更新したい場合に備える
    revalidatePath(`/gantt`);
  }

  return { ok: true, message: "保存しました" };
}

/**
 * Kanban DnD 移動（position詰め直し）
 */
export async function moveTask(params: {
  taskId: string;
  toStatus: string;
  toIndex: number; // 0-based
  projectId: string;
}) {
  const { taskId, toStatus, toIndex, projectId } = params;

  // 1) 対象タスクの現在の status/position を取得
  const { data: current, error: e1 } = await supabaseAdmin
    .from("tasks")
    .select("id,status,position")
    .eq("id", taskId)
    .single();

  if (e1) throw e1;

  const fromStatus = current.status as string;

  // 2) 移動先列のタスクを position順で取得
  const { data: dest, error: e2 } = await supabaseAdmin
    .from("tasks")
    .select("id,position")
    .eq("project_id", projectId)
    .eq("status", toStatus)
    .order("position", { ascending: true });

  if (e2) throw e2;

  // 3) 並び替え配列を作って、toIndex に taskId を挿入
  const destIds = (dest ?? []).map((x) => x.id).filter((id) => id !== taskId);
  const insertIndex = Math.max(0, Math.min(toIndex, destIds.length));
  destIds.splice(insertIndex, 0, taskId);

  // 4) 移動先列の position を詰め直し、taskIdだけ status も更新
  for (let i = 0; i < destIds.length; i++) {
    const id = destIds[i];
    const updates: Record<string, any> = { position: i };
    if (id === taskId) updates.status = toStatus;

    const { error } = await supabaseAdmin
      .from("tasks")
      .update(updates)
      .eq("id", id);
    if (error) throw error;
  }

  // 5) 別列移動の時、元の列の position を詰める
  if (fromStatus !== toStatus) {
    const { data: src, error: e3 } = await supabaseAdmin
      .from("tasks")
      .select("id")
      .eq("project_id", projectId)
      .eq("status", fromStatus)
      .order("position", { ascending: true });

    if (e3) throw e3;

    const srcIds = (src ?? []).map((x) => x.id).filter((id) => id !== taskId);
    for (let i = 0; i < srcIds.length; i++) {
      const { error } = await supabaseAdmin
        .from("tasks")
        .update({ position: i })
        .eq("id", srcIds[i]);
      if (error) throw error;
    }
  }

  // ✅ 画面更新（プロジェクト + ガント + ダッシュボード）
  revalidatePath("/dashboard");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/gantt`);
}
