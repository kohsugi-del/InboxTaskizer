"use client";

import { useActionState } from "react";
import { updateTask } from "@/actions/tasks";

type Task = {
  id: string;
  project_id: string | null;
  title: string;
  description: string | null;
  type: string;
  priority: string;
  status: string;
  progress: number;
  start_date: string | null;
  due_date: string | null;
};

const initialState = { ok: true as const, message: "" };

export default function TaskEditForm({ task }: { task: Task }) {
  const [state, action] = useActionState(updateTask, initialState);

  return (
    <div style={{ marginTop: 12 }}>
      <form action={action} style={{ display: "grid", gap: 12 }}>
        <input type="hidden" name="id" value={task.id} />
        <input type="hidden" name="project_id" value={task.project_id ?? ""} />

        <div style={card}>
          <div style={label}>タスク名</div>
          <input
            name="title"
            defaultValue={task.title}
            style={input}
            placeholder="タスク名"
          />
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 12,
          }}
        >
          <div style={card}>
            <div style={label}>種別</div>
            <select name="type" defaultValue={task.type} style={input}>
              <option value="maintenance">保守</option>
              <option value="estimate">見積</option>
              <option value="consult">相談</option>
              <option value="build">作成</option>
            </select>
          </div>

          <div style={card}>
            <div style={label}>優先度</div>
            <select name="priority" defaultValue={task.priority} style={input}>
              <option value="low">低</option>
              <option value="normal">中</option>
              <option value="high">高</option>
              <option value="urgent">緊急</option>
            </select>
          </div>

          <div style={card}>
            <div style={label}>ステータス</div>
            <select name="status" defaultValue={task.status} style={input}>
              <option value="backlog">backlog</option>
              <option value="todo">todo</option>
              <option value="doing">doing</option>
              <option value="review">review</option>
              <option value="waiting">waiting</option>
              <option value="done">done</option>
              <option value="cancelled">cancelled</option>
            </select>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 12,
          }}
        >
          <div style={card}>
            <div style={label}>進捗（0〜100）</div>
            <input
              type="number"
              name="progress"
              min={0}
              max={100}
              defaultValue={task.progress ?? 0}
              style={input}
            />
          </div>

          <div style={card}>
            <div style={label}>開始日</div>
            <input
              type="date"
              name="start_date"
              defaultValue={task.start_date ?? ""}
              style={input}
            />
          </div>

          <div style={card}>
            <div style={label}>期限日</div>
            <input
              type="date"
              name="due_date"
              defaultValue={task.due_date ?? ""}
              style={input}
            />
          </div>
        </div>

        <div style={card}>
          <div style={label}>説明</div>
          <textarea
            name="description"
            defaultValue={task.description ?? ""}
            style={{ ...input, height: 120, resize: "vertical" }}
            placeholder="メモ、補足、対応内容など"
          />
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button type="submit" style={primaryBtn}>
            保存
          </button>

          {!state.ok ? (
            <span style={{ color: "var(--danger)", fontWeight: 900 }}>
              {state.message}
            </span>
          ) : state.message ? (
            <span style={{ color: "var(--success)", fontWeight: 900 }}>
              {state.message}
            </span>
          ) : null}
        </div>
      </form>
    </div>
  );
}

const card: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 12,
  padding: 12,
  background: "var(--card)",
  boxShadow: "0 1px 2px rgba(0,0,0,0.35)",
};

const label: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 900,
  color: "var(--muted)",
  marginBottom: 6,
};

const input: React.CSSProperties = {
  width: "100%",
  padding: "10px 10px",
  borderRadius: 10,
  border: "1px solid var(--border)",
  background: "var(--background)",
  color: "var(--foreground)",
  outline: "none",
};

const primaryBtn: React.CSSProperties = {
  padding: "10px 14px",
  borderRadius: 10,
  border: "1px solid color-mix(in srgb, var(--primary) 45%, var(--border) 55%)",
  background: "var(--primary-bg)",
  fontWeight: 900,
  cursor: "pointer",
  color: "var(--foreground)",
};
