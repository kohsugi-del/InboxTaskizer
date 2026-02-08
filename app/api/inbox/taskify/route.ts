import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

function mustEnv(name: string) {
  const v = process.env[name];
  if (!v || !v.trim()) throw new Error(`${name} is missing`);
  return v.trim();
}

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServer();

    // 1) ログインユーザー
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    const user = userData?.user;
    if (userErr || !user) {
      return NextResponse.json(
        { ok: false, error: "need_login" },
        { status: 401 },
      );
    }

    // 2) パラメータ
    const body = await request.json().catch(() => ({}));
    const inboxId = Number(body?.inbox_id);
    if (!inboxId) {
      return NextResponse.json(
        { ok: false, error: "missing_inbox_id" },
        { status: 400 },
      );
    }

    // 3) Inbox 取得（本人のものだけ）
    const { data: msg, error: msgErr } = await supabase
      .from("inbox_messages")
      .select(
        "id, subject, snippet, from_name, from_email, received_at, provider, provider_message_id",
      )
      .eq("id", inboxId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (msgErr) throw msgErr;
    if (!msg) {
      return NextResponse.json(
        { ok: false, error: "message_not_found" },
        { status: 404 },
      );
    }

    // 4) 固定Project
    const projectId = mustEnv("DEFAULT_PROJECT_ID");

    console.log("========== TASKIFY DEBUG ==========");
    console.log("user.id:", user.id);
    console.log("projectId:", projectId);
    console.log("inboxId:", inboxId);
    console.log("===================================");

    // 5) 二重課題化チェック（同じ inbox_message_id + project_id）
    const { data: existing } = await supabase
      .from("inbox_task_links")
      .select("task_id")
      .eq("inbox_message_id", msg.id)
      .eq("project_id", projectId)
      .maybeSingle();

    if (existing?.task_id) {
      return NextResponse.json({
        ok: true,
        task_id: existing.task_id,
        already: true,
      });
    }

    // 6) tasks に insert（※ tasks のカラムはあなたのスキーマに合わせて調整OK）
    const title = msg.subject ?? "(no subject)";
    const descLines = [
      `From: ${msg.from_name ?? ""} ${msg.from_email ? `<${msg.from_email}>` : ""}`.trim(),
      `Received: ${msg.received_at ?? "-"}`,
      `Provider: ${msg.provider ?? "gmail"}`,
      `MessageID: ${msg.provider_message_id ?? "-"}`,
      "",
      msg.snippet ?? "",
    ];
    const description = descLines.join("\n");

    const { data: inserted, error: insErr } = await supabase
      .from("tasks")
      .insert({
        project_id: projectId,
        title,
        description,
        // created_by: user.id,  // もし tasks にあるなら有効化
        // status: "open",       // もしあるなら
      })
      .select("id")
      .single();

    if (insErr) throw insErr;

    // 7) link 保存
    const { error: linkErr } = await supabase.from("inbox_task_links").insert({
      user_id: user.id,
      inbox_message_id: msg.id,
      project_id: projectId,
      task_id: inserted.id,
    });

    if (linkErr) throw linkErr;

    return NextResponse.json({
      ok: true,
      task_id: inserted.id,
      already: false,
    });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message ?? String(e) },
      { status: 500 },
    );
  }
}
