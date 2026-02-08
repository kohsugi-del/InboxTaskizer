"use client";

import { useState } from "react";
import TaskizeModal from "@/app/inbox/TaskizeModal"; // ←あなたの配置に合わせて
import { taskizeFromMail } from "@/actions/tasks";

export default function TaskifyButton({
  inboxId,
  subject,
}: {
  inboxId: number;
  subject: string;
}) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <button
        onClick={() => {
          setMsg(null);
          setOpen(true);
        }}
        className="inline-flex items-center rounded-md border px-4 py-2 text-sm"
      >
        課題化
      </button>

      <TaskizeModal
        open={open}
        subject={subject}
        onClose={() => setOpen(false)}
        onConfirm={async ({ projectId, type, priority, due_date, note }) => {
          try {
            const fd = new FormData();
            fd.set("projectId", projectId); // ★ここが必須
            fd.set("mailId", String(inboxId)); // ★ tasks.source_mail_id に入る値
            fd.set("subject", subject);
            fd.set("type", type);
            fd.set("priority", priority);
            fd.set("due_date", due_date);
            fd.set("note", note);

            await taskizeFromMail(fd);
            setMsg("課題化しました");
          } catch (e: any) {
            setMsg(e?.message ?? String(e));
          }
        }}
      />

      {msg && <div className="text-sm">{msg}</div>}
    </div>
  );
}
