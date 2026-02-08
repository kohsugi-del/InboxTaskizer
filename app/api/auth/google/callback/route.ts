import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

function must(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is missing`);
  return v;
}

async function exchangeToken(code: string) {
  const appUrl = must("NEXT_PUBLIC_APP_URL");
  const clientId = must("GOOGLE_CLIENT_ID");
  const clientSecret = must("GOOGLE_CLIENT_SECRET");
  const redirectUri = `${appUrl}/api/auth/google/callback`;

  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) throw new Error(`token exchange failed: ${await res.text()}`);

  return (await res.json()) as {
    access_token: string;
    expires_in: number;
    refresh_token?: string;
    scope: string;
    token_type: string;
    id_token?: string;
  };
}

async function fetchEmail(accessToken: string) {
  // userinfo から email を取る
  const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { email?: string };
  return json.email ?? null;
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!code)
    return NextResponse.json({ error: "missing code" }, { status: 400 });

  // 1) state 照合（CSRF対策）
  const savedState = req.cookies.get("google_oauth_state")?.value;
  if (!savedState || !state || savedState !== state) {
    return NextResponse.json({ error: "invalid state" }, { status: 400 });
  }

  // 2) Supabaseのログインユーザーを取得（cookieセッションから）
  const supabase = await createSupabaseServer(); // ★ await を付ける
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) {
    // 未ログインでcallbackに来た場合
    return NextResponse.redirect(
      new URL("/settings/integrations?ok=1", url.origin),
    );
  }
  const userId = userData.user.id;

  // 3) Google token 交換
  const token = await exchangeToken(code);

  const expiryAt = new Date(Date.now() + token.expires_in * 1000).toISOString();
  const email = await fetchEmail(token.access_token);

  // 4) gmail_connections に upsert
  // refresh_token は毎回返らないことがあるので「返ってきた時だけ上書き」
  // → 既存refresh_tokenを残す
  const existing = await supabase
    .from("gmail_connections")
    .select("refresh_token")
    .eq("user_id", userId)
    .maybeSingle();

  const refresh = token.refresh_token ?? existing.data?.refresh_token ?? null;

  const { error: upsertErr } = await supabase.from("gmail_connections").upsert(
    {
      user_id: userId,
      provider: "google",
      access_token: token.access_token,
      refresh_token: refresh,
      expiry_at: expiryAt,
      scope: token.scope,
      email_address: email,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (upsertErr) {
    return NextResponse.json(
      { error: "failed to save token", detail: upsertErr.message },
      { status: 500 },
    );
  }

  // state cookie削除
  const res = NextResponse.redirect(
    new URL("/settings/integrations?ok=1", url.origin),
  );
  res.cookies.set("google_oauth_state", "", { path: "/", maxAge: 0 });
  return res;
}
