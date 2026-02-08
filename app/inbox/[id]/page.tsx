import Link from "next/link";
import { createSupabaseServer } from "@/lib/supabase/server";
import TaskifyButton from "./TaskifyButton";

export default async function InboxDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const inboxId = Number(id);

  const supabase = await createSupabaseServer();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;

  if (!user) {
    return (
      <div className="p-6 space-y-3">
        <p>ログインしてください。</p>
        <Link className="underline" href="/login">
          /loginへ
        </Link>
      </div>
    );
  }

  const { data: msg, error } = await supabase
    .from("inbox_messages")
    .select("*")
    .eq("id", inboxId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <div className="rounded-md border p-3">⚠️ {error.message}</div>
      </div>
    );
  }

  if (!msg) {
    return (
      <div className="p-6 space-y-3">
        <div className="rounded-md border p-3">メールが見つかりません</div>
        <Link className="underline" href="/inbox">
          戻る
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Inbox Detail</h1>
        <Link className="underline text-sm" href="/inbox">
          戻る
        </Link>
      </div>

      <div className="rounded-xl border p-4 space-y-2">
        <div className="font-semibold break-words">
          {msg.subject ?? "(no subject)"}
        </div>
        <div className="text-xs text-gray-600">
          From: {msg.from_name ?? ""}{" "}
          {msg.from_email ? `<${msg.from_email}>` : ""}
        </div>
        <div className="text-xs text-gray-600">
          Received: {msg.received_at ?? "-"} / Star:{" "}
          {msg.is_starred ? "Yes" : "No"} / Read: {msg.is_read ? "Yes" : "No"}
        </div>
        {msg.snippet && (
          <div className="text-sm text-gray-700">{msg.snippet}</div>
        )}
      </div>

      <div className="rounded-xl border p-4">
        <div className="font-semibold mb-2">課題化</div>
        <TaskifyButton
          inboxId={msg.id}
          subject={msg.subject ?? "(no subject)"}
        />
      </div>
    </div>
  );
}
