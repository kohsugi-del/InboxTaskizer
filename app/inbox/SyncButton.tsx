"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SyncButton() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function onSync() {
    try {
      setLoading(true);

      const res = await fetch("/api/gmail/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ max: 20 }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        alert(`同期に失敗: ${json?.error ?? res.statusText}`);
        return;
      }

      // ✅ 画面をそのまま更新（サーバーコンポーネントを再取得）
      router.refresh();
    } catch (e: any) {
      alert(`同期に失敗: ${e?.message ?? String(e)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onSync}
      disabled={loading}
      className="inline-flex items-center rounded-md border px-4 py-2 text-sm disabled:opacity-60"
    >
      {loading ? "同期中..." : "同期（スター付き）"}
    </button>
  );
}
