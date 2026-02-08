import Link from "next/link";
import { createSupabaseServer } from "@/lib/supabase/server";
import SyncButton from "./SyncButton";
import NavBar from "@/app/components/NavBar";

export default async function InboxPage() {
  const supabase = await createSupabaseServer();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;

  if (!user) {
    return (
      <div className="p-6 space-y-3">
        <p className="text-gray-200">ログインしてください。</p>
        <Link className="underline text-blue-400" href="/login">
          /loginへ
        </Link>
      </div>
    );
  }

  const { data: rows, error } = await supabase
    .from("inbox_messages")
    .select(
      "id, provider_message_id, subject, snippet, from_name, from_email, received_at, is_read, is_starred, created_at, task_id, taskized_at",
    )
    .eq("user_id", user.id)
    .eq("is_starred", true)
    .order("received_at", { ascending: false })
    .limit(50);

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <h1 className="text-xl font-bold text-white">Inbox</h1>
        <div className="rounded-md border p-3 text-red-300">
          ⚠️ {error.message}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-4 bg-[#0b1220] min-h-screen text-gray-200">
      <NavBar current="inbox" />
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Inbox</h1>
        <SyncButton />
      </div>

      <div className="text-sm text-gray-400">
        ここは <b>個人Inbox</b>（user_id単位）。「課題化」で project の tasks
        に変換します。
      </div>

      <div className="space-y-3">
        {(rows ?? []).map((m) => (
          <div
            key={m.id}
            className="rounded-xl border border-gray-700 bg-[#121a2b] p-4 space-y-2"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="font-semibold break-words text-white">
                  {!m.is_read ? "● " : ""}
                  {m.subject ?? "(no subject)"}
                </div>

                <div className="text-xs text-gray-400 mt-1">
                  From: {m.from_name ?? ""}{" "}
                  {m.from_email ? `<${m.from_email}>` : ""}
                </div>

                <div className="text-xs text-gray-500">
                  {m.received_at ?? m.created_at}
                  {m.is_starred ? "  ★" : ""}
                </div>
              </div>

              <Link
                href={`/inbox/${m.id}`}
                className="shrink-0 inline-flex items-center rounded-md border border-gray-600 px-3 py-2 text-sm hover:bg-gray-800"
              >
                詳細
              </Link>
            </div>

            {m.snippet && (
              <div className="text-sm text-gray-300">{m.snippet}</div>
            )}
          </div>
        ))}

        {(!rows || rows.length === 0) && (
          <div className="rounded-md border border-gray-700 p-4 text-sm text-gray-400">
            スター付きメールがまだありません。
          </div>
        )}
      </div>
    </div>
  );
}
