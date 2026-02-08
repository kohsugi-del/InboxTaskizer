import Link from "next/link";
import { createSupabaseServer } from "@/lib/supabase/server";

type SearchParams = {
  ok?: string | string[];
  e?: string | string[];
};

function first(v?: string | string[]) {
  if (!v) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

export default async function IntegrationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams; // ★これが重要

  const supabase = await createSupabaseServer();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;

  if (!user) {
    return (
      <div className="p-6">
        <p>ログインしてください。</p>
        <Link className="underline" href="/login">
          /loginへ
        </Link>
      </div>
    );
  }

  const { data: conn } = await supabase
    .from("gmail_connections")
    .select("email_address, scope, expiry_at, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  const connected = !!conn;

  const ok = first(params?.ok);
  const eRaw = first(params?.e);
  const e = eRaw ? decodeURIComponent(eRaw) : undefined;

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-bold">Integrations</h1>

      {ok === "1" && (
        <div className="rounded-md border p-3">✅ Google接続を保存しました</div>
      )}

      {e && <div className="rounded-md border p-3">⚠️ {e}</div>}

      <div className="rounded-xl border p-4 space-y-2">
        <div className="font-semibold">Gmail</div>

        {connected ? (
          <div className="text-sm space-y-1">
            <div>接続済み: {conn?.email_address ?? "(email不明)"}</div>
            <div>期限: {conn?.expiry_at ?? "-"}</div>
            <div>更新: {conn?.updated_at ?? "-"}</div>
          </div>
        ) : (
          <div className="text-sm">未接続</div>
        )}

        <div className="pt-2">
          <Link
            href="/api/auth/google/start"
            className="inline-flex items-center rounded-md border px-4 py-2"
          >
            Googleで接続
          </Link>
        </div>
      </div>
    </div>
  );
}
