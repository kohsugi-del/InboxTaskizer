import { NextResponse } from "next/server";

export const runtime = "nodejs";

function must(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is missing`);
  return v;
}

export async function GET() {
  const appUrl = must("NEXT_PUBLIC_APP_URL");
  const clientId = must("GOOGLE_CLIENT_ID");

  // CSRF対策のstate（callbackで照合する）
  const state = crypto.randomUUID();

  // refresh_token を確実に取りたいので offline + consent
  const scope = [
    "openid",
    "email",
    "profile",
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.modify", // ★スター解除に必要
  ].join(" ");

  const redirectUri = `${appUrl}/api/auth/google/callback`;

  const url =
    `https://accounts.google.com/o/oauth2/v2/auth` +
    `?client_id=${encodeURIComponent(clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&response_type=code` +
    `&scope=${encodeURIComponent(scope)}` +
    `&access_type=offline` +
    `&prompt=consent` +
    `&state=${encodeURIComponent(state)}`;

  // state を httpOnly cookie に保存（10分）
  const res = NextResponse.redirect(url);
  res.cookies.set("google_oauth_state", state, {
    httpOnly: true,
    secure: appUrl.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });

  return res;
}
