"use client";

import { useState } from "react";
import TaskizeModal from "./TaskizeModal";
import { taskizeFromMail } from "@/actions/tasks";

type MailRow = {
  id: string;
  subject: string | null;
  task_id?: string | null;
};

export default function InboxTaskize({ mail }: { mail: MailRow }) {
  const [open, setOpen] = useState(false);

  // 課題化済みなら表示を変える
  if (mail.task_id) {
    return (
      <span className="inline-flex items-center rounded-md border border-white/10 px-3 py-2 text-sm text-white/60">
        課題化済み
      </span>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center rounded-md border border-gray-600 px-3 py-2 text-sm hover:bg-gray-800"
      >
        課題化
      </button>

      <TaskizeModal
        open={open}
        subject={mail.subject ?? "(no subject)"}
        onClose={() => setOpen(false)}
        onConfirm={async ({ projectId, type, priority, due_date, note }) => {
          const fd = new FormData();
          fd.set("projectId", projectId);
          fd.set("mailId", mail.id);
          fd.set("subject", mail.subject ?? "(no subject)");
          fd.set("type", type);
          fd.set("priority", priority);
          fd.set("due_date", due_date);
          fd.set("note", note);
          await taskizeFromMail(fd);
        }}
      />
    </>
  );
}
