"use client";

import { useState } from "react";
import TaskizeModal from "@/app/components/TaskizeModal";
import { taskizeFromMail } from "@/actions/tasks"; // あなたのパスに合わせて

export function InboxTaskize({
  mail,
}: {
  mail: {
    id: string;
    subject: string;
    project_id: string;
    task_id?: string | null;
  };
}) {
  const [open, setOpen] = useState(false);

  // すでに課題化済みならボタンを出さない（または表示を変える）
  if (mail.task_id) {
    return <span className="text-xs text-white/60">課題化済み</span>;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="px-3 py-2 rounded-md border border-white/20 hover:bg-white/5"
      >
        課題化
      </button>

      <TaskizeModal
        open={open}
        subject={mail.subject}
        onClose={() => setOpen(false)}
        onConfirm={async ({ projectId, type, priority, due_date, note }) => {
          const fd = new FormData();
          fd.set("projectId", projectId);
          fd.set("mailId", mail.id);
          fd.set("subject", mail.subject);
          fd.set("type", type);
          fd.set("priority", priority);
          if (due_date) fd.set("due_date", due_date);
          if (note) fd.set("note", note);

          await taskizeFromMail(fd);

          // 成功したら閉じる（TaskizeModal側で閉じてるなら無くてもOK）
          setOpen(false);
        }}
      />
    </>
  );
}
