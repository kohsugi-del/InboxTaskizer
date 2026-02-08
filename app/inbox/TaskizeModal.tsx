"use client";

import { useEffect, useMemo, useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase/client";

type TaskType = "maintenance" | "estimate" | "build" | "consult";
type TaskPriority = "low" | "normal" | "high" | "urgent";

type Props = {
  open: boolean;
  subject: string;
  onClose: () => void;
  onConfirm: (v: {
    projectId: string;
    type: TaskType;
    priority: TaskPriority;
    due_date: string; // "" or YYYY-MM-DD
    note: string;
  }) => Promise<void>;
};

type Project = { id: string; name: string };

export default function TaskizeModal({
  open,
  subject,
  onClose,
  onConfirm,
}: Props) {
  // Supabase client（毎回newしない）
  const supabase = useMemo(() => createSupabaseBrowser(), []);

  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState<string>("");

  const [type, setType] = useState<TaskType>("consult");
  const [priority, setPriority] = useState<TaskPriority>("normal");
  const [dueDate, setDueDate] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [loadingProjects, setLoadingProjects] = useState<boolean>(false);

  // open になったタイミングで初期化（必要に応じて）
  useEffect(() => {
    if (!open) return;

    // ※「前回の入力を残したい」ならここは消してください
    setType("consult");
    setPriority("normal");
    setDueDate("");
    setNote("");
    setProjectId(""); // open時はいったん未選択にする（取得後に自動選択）
  }, [open]);

  // open の時だけ projects を取得
  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    (async () => {
      setLoadingProjects(true);
      try {
        const { data, error } = await supabase
          .from("projects")
          .select("id,name")
          .order("created_at", { ascending: false });

        if (cancelled) return;

        if (error) {
          console.error("projects fetch error:", error);
          setProjects([]);
          return;
        }

        const list = (data ?? []) as Project[];
        setProjects(list);

        // projectId が未選択なら先頭を自動選択
        if (!projectId && list.length > 0) {
          setProjectId(list[0].id);
        }
      } finally {
        if (!cancelled) setLoadingProjects(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // projectId を依存に入れると「setProjectId→再取得」になりやすいので入れない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, supabase]);

  if (!open) return null;

  const submit = async () => {
    if (!projectId) return;

    setSaving(true);
    try {
      await onConfirm({
        projectId,
        type,
        priority,
        due_date: dueDate, // "" でもOK
        note,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const pillBase =
    "inline-flex items-center gap-2 px-3 py-2 rounded-md border transition select-none " +
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/40";

  const pill = (active: boolean) =>
    `${pillBase} ${
      active
        ? "border-sky-300/70 bg-sky-400/20 text-white shadow-[0_0_0_1px_rgba(56,189,248,0.25)]"
        : "border-white/15 bg-transparent text-white/80 hover:bg-white/5 hover:text-white"
    }`;

  const Check = ({ show }: { show: boolean }) => (
    <span
      className={`text-xs ${show ? "opacity-100" : "opacity-0"} transition-opacity`}
      aria-hidden="true"
    >
      ✓
    </span>
  );

  const canSubmit = !saving && !!projectId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-xl border border-white/10 bg-[#0b1220] text-white shadow-xl">
        <div className="p-5 border-b border-white/10">
          <div className="text-sm text-white/60">課題化の前に設定</div>
          <div className="mt-1 font-semibold break-words">{subject}</div>
        </div>

        <div className="p-5 space-y-4">
          {/* プロジェクト選択 */}
          <div>
            <div className="text-sm text-white/70 mb-2">
              プロジェクト（必須）
            </div>

            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-md bg-transparent border border-white/20 px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/40"
              disabled={loadingProjects || projects.length === 0}
            >
              <option value="" className="text-black">
                {loadingProjects ? "読み込み中..." : "選択してください"}
              </option>
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="text-black">
                  {p.name}
                </option>
              ))}
            </select>

            {projects.length === 0 && !loadingProjects && (
              <div className="mt-2 text-xs text-white/50">
                projects が空です（先にプロジェクトを作成してください）
              </div>
            )}
          </div>

          {/* 種別 */}
          <div>
            <div className="text-sm text-white/70 mb-2">種別</div>
            <div className="flex gap-2 flex-wrap">
              {[
                { v: "maintenance" as const, label: "保守" },
                { v: "estimate" as const, label: "見積" },
                { v: "build" as const, label: "作成" },
                { v: "consult" as const, label: "相談" },
              ].map((x) => {
                const active = type === x.v;
                return (
                  <button
                    key={x.v}
                    type="button"
                    onClick={() => setType(x.v)}
                    className={pill(active)}
                    aria-pressed={active}
                  >
                    <Check show={active} />
                    {x.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 優先度 */}
          <div>
            <div className="text-sm text-white/70 mb-2">優先度</div>
            <div className="flex gap-2 flex-wrap">
              {[
                { v: "low" as const, label: "低" },
                { v: "normal" as const, label: "中" },
                { v: "high" as const, label: "高" },
                { v: "urgent" as const, label: "緊急" },
              ].map((x) => {
                const active = priority === x.v;
                return (
                  <button
                    key={x.v}
                    type="button"
                    onClick={() => setPriority(x.v)}
                    className={pill(active)}
                    aria-pressed={active}
                  >
                    <Check show={active} />
                    {x.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 期限 */}
          <div>
            <div className="text-sm text-white/70 mb-2">期限（任意）</div>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-md bg-transparent border border-white/20 px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/40"
            />
          </div>

          {/* メモ */}
          <div>
            <div className="text-sm text-white/70 mb-2">メモ（任意）</div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              className="w-full rounded-md bg-transparent border border-white/20 p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/40"
              placeholder="例：見積の期限は水曜午前、先方に確認必要"
            />
          </div>
        </div>

        <div className="p-5 border-t border-white/10 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md border border-white/20 hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/40"
            disabled={saving}
          >
            キャンセル
          </button>

          <button
            type="button"
            onClick={submit}
            className="px-4 py-2 rounded-md border border-sky-300/60 hover:bg-sky-400/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/40"
            disabled={!canSubmit}
            title={!projectId ? "プロジェクトを選択してください" : undefined}
          >
            {saving ? "課題化中..." : "この内容で課題化"}
          </button>
        </div>
      </div>
    </div>
  );
}
