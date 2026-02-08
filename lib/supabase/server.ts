// lib/supabase/server.ts
import "server-only";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

// =========================
// 1) 管理用（Service Role）
// =========================
// ✅ サーバー専用：Service Role で叩く管理用クライアント
// ※ 絶対に Client Component に import しない（server actions / route handlers のみ）
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);

// =========================
// 2) ログインユーザー用（RLS）
// =========================
// ✅ App Router の cookie セッションから「ログイン中ユーザー」を取得できるクライアント
// ※ Server Component / Route Handler で使う
// ※ Server Component / Route Handler で使う
export async function createSupabaseServer() {
  const cookieStore = await cookies(); // ★OK（async関数内）

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return createServerClient(url, anon, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Component から set できないケースがあるので握る
        }
      },
    },
  });
}
