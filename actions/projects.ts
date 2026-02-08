"use server";

import { supabaseAdmin } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createProject(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("name is required");

  const sb = supabaseAdmin;
  const { error } = await sb
    .from("projects")
    .insert({ name, status: "active" });
  if (error) throw new Error(error.message);

  revalidatePath("/projects");
}

export async function deleteProject(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "");
  const confirmName = String(formData.get("confirmName") ?? "").trim();

  if (!projectId) throw new Error("projectId is required");

  // プロジェクト名を取り直して照合（confirm用）
  const { data: p, error: pErr } = await supabaseAdmin
    .from("projects")
    .select("id,name")
    .eq("id", projectId)
    .single();

  if (pErr) throw new Error(pErr.message);
  if (!p) throw new Error("project not found");
  if (confirmName !== p.name) throw new Error("プロジェクト名が一致しません");

  // ⚠ 先に tasks を消す（FK制約がある場合に必要）
  await supabaseAdmin.from("tasks").delete().eq("project_id", projectId);

  const { error } = await supabaseAdmin
    .from("projects")
    .delete()
    .eq("id", projectId);
  if (error) throw new Error(error.message);

  revalidatePath("/projects");
}
