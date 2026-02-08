"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowser } from "@/lib/supabase/client";

export default function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createSupabaseBrowser();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signInWithGoogle() {
    setLoading(true);
    setError(null);

    const origin = window.location.origin;

    // loginページに ?next=... が付いてたらそれを優先（なければ /dashboard）
    const next = searchParams.get("next") ?? "/dashboard";

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        // callbackに next を渡す
        redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
    // 成功時はGoogleにリダイレクトされる
  }

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-bold">Login</h1>

      {error && <div className="rounded-md border p-3">⚠️ {error}</div>}

      <button
        onClick={signInWithGoogle}
        disabled={loading}
        className="inline-flex items-center rounded-md border px-4 py-2"
      >
        {loading ? "処理中..." : "Googleでログイン"}
      </button>

      <div className="text-sm text-gray-600">
        ログイン後、Dashboard に移動します。
      </div>

      <button
        onClick={() => router.push("/dashboard")}
        className="underline text-sm"
      >
        /dashboard へ
      </button>
    </div>
  );
}
