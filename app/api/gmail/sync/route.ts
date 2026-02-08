import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

type GmailTokenResponse = {
  access_token: string;
  expires_in: number;
  token_type: string;
  scope?: string;
};

function env(name: string) {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : undefined;
}

function mustEnv(name: string) {
  const v = env(name);
  if (!v) throw new Error(`${name} is missing`);
  return v;
}

function parseFrom(fromHeader?: string | null) {
  if (!fromHeader)
    return { name: null as string | null, email: null as string | null };
  // 例: "Name" <a@b.com>  /  a@b.com
  const m = fromHeader.match(/^(?:"?([^"]*)"?\s)?<?([^<>@\s]+@[^<>@\s]+)>?$/);
  if (!m) return { name: null, email: fromHeader };
  const name = m[1]?.trim() || null;
  const email = m[2]?.trim() || null;
  return { name, email };
}

function getHeader(headers: any[] | undefined, name: string) {
  if (!headers) return null;
  const h = headers.find(
    (x) => (x.name || "").toLowerCase() === name.toLowerCase(),
  );
  return (h?.value as string) ?? null;
}

async function refreshAccessToken(refreshToken: string) {
  const clientId = mustEnv("GOOGLE_CLIENT_ID");
  const clientSecret = mustEnv("GOOGLE_CLIENT_SECRET");

  const body = new URLSearchParams();
  body.set("client_id", clientId);
  body.set("client_secret", clientSecret);
  body.set("refresh_token", refreshToken);
  body.set("grant_type", "refresh_token");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`token refresh failed: ${res.status} ${t}`);
  }

  return (await res.json()) as GmailTokenResponse;
}

async function gmailList(accessToken: string, maxResults: number) {
  const url = new URL(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages",
  );
  url.searchParams.set("maxResults", String(maxResults));
  url.searchParams.set("includeSpamTrash", "false");

  // ★ スター付きだけ同期したい
  url.searchParams.set("q", "is:starred");

  console.log("[gmailList] url =", url.toString());

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`gmail list failed: ${res.status} ${t}`);
  }

  return (await res.json()) as {
    messages?: { id: string; threadId: string }[];
  };
}

async function gmailGet(accessToken: string, id: string) {
  const url = new URL(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}`,
  );
  // snippet が欲しいので metadata でOK（raw本文までは要らない）
  url.searchParams.set("format", "metadata");
  url.searchParams.set("metadataHeaders", "From");
  url.searchParams.set("metadataHeaders", "Subject");
  url.searchParams.set("metadataHeaders", "Date");

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`gmail get failed: ${res.status} ${t}`);
  }

  return await res.json();
}

/**
 * GETでもPOSTでも同期できるようにする（ローカルで叩きやすくする）
 * 例: /api/gmail/sync?max=20
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const max = Number(u.searchParams.get("max") ?? "20");
  return POST(
    new Request(u.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ max }),
    }),
  );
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

    // 2) 接続情報
    const { data: conn, error: connErr } = await supabase
      .from("gmail_connections")
      .select("access_token, refresh_token, expiry_at, scope, email_address")
      .eq("user_id", user.id)
      .maybeSingle();

    if (connErr) throw connErr;
    if (!conn)
      return NextResponse.json(
        { ok: false, error: "not_connected" },
        { status: 400 },
      );

    // 3) トークン更新（期限切れ対応）
    let accessToken = conn.access_token as string | null;
    const refreshToken = conn.refresh_token as string | null;

    const expiry = conn.expiry_at ? new Date(conn.expiry_at).getTime() : 0;
    const now = Date.now();
    const almostExpired = expiry && expiry - now < 2 * 60 * 1000; // 2分前を期限切れ扱い

    if ((!accessToken || almostExpired) && refreshToken) {
      const refreshed = await refreshAccessToken(refreshToken);
      accessToken = refreshed.access_token;

      const newExpiry = new Date(
        Date.now() + refreshed.expires_in * 1000,
      ).toISOString();

      await supabase
        .from("gmail_connections")
        .update({ access_token: accessToken, expiry_at: newExpiry })
        .eq("user_id", user.id);
    }

    if (!accessToken) {
      return NextResponse.json(
        { ok: false, error: "no_access_token" },
        { status: 400 },
      );
    }

    // 4) 件数（デフォルト 20）
    const body = await request.json().catch(() => ({}));
    const max = Math.min(Math.max(Number(body?.max ?? 20), 1), 100);

    // 5) Gmail から取得（スター付きのみ）
    const list = await gmailList(accessToken, max);
    const msgs = list.messages ?? [];

    // 6) 詳細→Inboxにupsert
    const rows: any[] = [];
    for (const m of msgs) {
      const detail = await gmailGet(accessToken, m.id);

      const headers = detail?.payload?.headers ?? [];
      const from = getHeader(headers, "From");
      const subject = getHeader(headers, "Subject");
      const dateStr = getHeader(headers, "Date");

      const { name: fromName, email: fromEmail } = parseFrom(from);
      const receivedAt = dateStr ? new Date(dateStr).toISOString() : null;

      // labelIds による既読/スター判定
      const labelIds: string[] = detail?.labelIds ?? [];
      const isRead = !labelIds.includes("UNREAD");
      const isStarred = labelIds.includes("STARRED");

      rows.push({
        user_id: user.id,
        provider: "gmail",
        provider_message_id: detail.id,
        thread_id: detail.threadId ?? null,
        gmail_history_id: detail.historyId ? Number(detail.historyId) : null,
        from_email: fromEmail,
        from_name: fromName,
        subject: subject ?? null,
        snippet: detail.snippet ?? null,
        received_at: receivedAt,

        // ★ ここはすでにOK（スター・既読をDBに保存）
        is_read: isRead,
        is_starred: isStarred,

        // ★ 将来「label:Task」運用にしたくなったら役立つ
        label_ids: labelIds,

        raw: detail,
      });
    }

    if (rows.length) {
      const { error: upErr } = await supabase
        .from("inbox_messages")
        .upsert(rows, { onConflict: "user_id,provider,provider_message_id" });

      if (upErr) throw upErr;
    }

    return NextResponse.json({
      ok: true,
      fetched: msgs.length,
      upserted: rows.length,
      filter: "is:starred",
    });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message ?? String(e) },
      { status: 500 },
    );
  }
}
