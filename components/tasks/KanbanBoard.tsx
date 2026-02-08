"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { moveTask } from "@/actions/tasks";

type Task = {
  id: string;
  title: string;
  status: string;
  type: string;
  priority: string;
  due_date: string | null;
  progress?: number | null;
  position?: number | null;
};

const COLUMNS = [
  { key: "todo", label: "ToDo" },
  { key: "doing", label: "Doing" },
  { key: "review", label: "Review" },
  { key: "waiting", label: "Waiting" },
  { key: "done", label: "Done" },
] as const;

const TYPE_LABEL: Record<string, string> = {
  maintenance: "保守",
  estimate: "見積",
  consult: "相談",
  build: "作成",
};

const PRIORITY_LABEL: Record<string, string> = {
  low: "低",
  normal: "中",
  high: "高",
  urgent: "緊急",
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function isOverdue(due: string | null): boolean {
  if (!due) return false;
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, "0");
  const d = String(today.getDate()).padStart(2, "0");
  const todayStr = `${y}-${m}-${d}`;
  return due < todayStr;
}

function columnBg(status: string) {
  switch (status) {
    case "todo":
      return "#1a2230";
    case "doing":
      return "#1f2937";
    case "review":
      return "#2a1f33";
    case "waiting":
      return "#33261f";
    case "done":
      return "#1b2b22";
    default:
      return "var(--panel)";
  }
}

const css = {
  board: {
    display: "flex",
    gap: 12,
    alignItems: "flex-start",
    overflowX: "auto",
    paddingBottom: 8,
  } as React.CSSProperties,

  column: {
    minWidth: 260,
    border: "1px solid var(--border)",
    borderRadius: 12,
    padding: 12,
    minHeight: 240,
  } as React.CSSProperties,

  columnHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  } as React.CSSProperties,

  columnTitle: {
    fontWeight: 900,
    fontSize: 13,
    letterSpacing: 0.2,
    color: "var(--foreground)",
  } as React.CSSProperties,

  countPill: {
    fontSize: 12,
    padding: "2px 8px",
    borderRadius: 999,
    border: "1px solid var(--border)",
    background: "var(--card)",
    color: "var(--foreground)",
    opacity: 0.9,
  } as React.CSSProperties,

  card: {
    position: "relative",
    border: "1px solid var(--border)",
    borderRadius: 12,
    padding: 12,
    background: "var(--card)",
    boxShadow: "0 1px 2px rgba(0,0,0,0.35)",
  } as React.CSSProperties,

  title: {
    fontWeight: 800,
    fontSize: 13,
    color: "var(--foreground)",
    lineHeight: 1.35,
    marginBottom: 8,
    wordBreak: "break-word",
    textDecoration: "none",
    display: "block",
  } as React.CSSProperties,

  metaRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
    alignItems: "center",
    marginBottom: 10,
  } as React.CSSProperties,

  tag: {
    fontSize: 11,
    padding: "2px 8px",
    borderRadius: 999,
    border: "1px solid var(--border)",
    background: "color-mix(in srgb, var(--card) 85%, var(--background) 15%)",
    color: "var(--foreground)",
    opacity: 0.95,
  } as React.CSSProperties,

  tagMuted: {
    fontSize: 11,
    padding: "2px 8px",
    borderRadius: 999,
    border: "1px solid var(--border)",
    background: "color-mix(in srgb, var(--panel) 80%, var(--background) 20%)",
    color: "var(--muted)",
  } as React.CSSProperties,

  tagDanger: {
    fontSize: 11,
    padding: "2px 8px",
    borderRadius: 999,
    border:
      "1px solid color-mix(in srgb, var(--danger) 45%, var(--border) 55%)",
    background: "color-mix(in srgb, var(--danger) 15%, var(--card) 85%)",
    color: "color-mix(in srgb, var(--danger) 90%, var(--foreground) 10%)",
    fontWeight: 900,
  } as React.CSSProperties,

  progressWrap: {
    height: 6,
    borderRadius: 999,
    overflow: "hidden",
    border: "1px solid var(--border)",
    background: "var(--background)",
    marginBottom: 10,
  } as React.CSSProperties,

  progressFill: (pct: number) =>
    ({
      width: `${pct}%`,
      height: "100%",
      background: "var(--primary)",
    }) as React.CSSProperties,

  dragging: {
    opacity: 0.55,
  } as React.CSSProperties,
};

function SortableCard({ t }: { t: Task }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: t.id,
    data: { status: t.status },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    ...(isDragging ? css.dragging : {}),
  };

  const typeLabel = TYPE_LABEL[t.type] ?? t.type;
  const prioLabel = PRIORITY_LABEL[t.priority] ?? t.priority;
  const overdue = isOverdue(t.due_date);
  const progress = clamp(Number(t.progress ?? 0), 0, 100);

  return (
    <div
      ref={setNodeRef}
      style={{ ...css.card, ...style }}
      {...attributes}
      {...listeners}
    >
      <Link href={`/tasks/${t.id}`} style={css.title}>
        {t.title}
      </Link>

      <div style={css.metaRow}>
        <span style={css.tag}>{typeLabel}</span>
        <span style={css.tag}>{prioLabel}</span>
        {t.due_date ? (
          <span style={overdue ? css.tagDanger : css.tagMuted}>
            期限: {t.due_date}
          </span>
        ) : (
          <span style={css.tagMuted}>期限: -</span>
        )}
      </div>

      <div style={css.progressWrap}>
        <div style={css.progressFill(progress)} />
      </div>

      <div style={{ fontSize: 11, color: "var(--muted)" }}>
        ドラッグで移動（クリックで詳細へ）
      </div>
    </div>
  );
}

export default function KanbanBoard({
  tasks,
  projectId,
}: {
  tasks: Task[];
  projectId: string;
}) {
  // ✅ Hydration対策：マウント後にだけ DnD を描画する
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const byStatus = (status: string) =>
    tasks
      .filter((t) => t.status === status)
      .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0));

  async function onDragEnd(e: DragEndEvent) {
    const activeId = String(e.active.id);
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!overId) return;
    if (activeId === overId) return;

    const fromStatus = String(e.active.data.current?.status ?? "");
    const overStatus = String(e.over?.data.current?.status ?? fromStatus);

    const destArr = byStatus(overStatus);
    const newIndex = destArr.findIndex((x) => x.id === overId);
    const toIndex = newIndex >= 0 ? newIndex : destArr.length;

    await moveTask({
      taskId: activeId,
      toStatus: overStatus,
      toIndex,
      projectId,
    });
  }

  // ✅ mounted前は「DnDなし表示」(SSRと一致させるため)
  if (!mounted) {
    return (
      <div style={css.board}>
        {COLUMNS.map((col) => (
          <div
            key={col.key}
            style={{ ...css.column, background: columnBg(col.key) }}
          >
            <div style={css.columnHeader}>
              <div style={css.columnTitle}>{col.label}</div>
              <span style={css.countPill}>{byStatus(col.key).length}</span>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              {byStatus(col.key).map((t) => (
                <div key={t.id} style={css.card}>
                  <Link href={`/tasks/${t.id}`} style={css.title}>
                    {t.title}
                  </Link>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>
                    読み込み中…
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragEnd={onDragEnd}
    >
      <div style={css.board}>
        {COLUMNS.map((col) => {
          const items = byStatus(col.key).map((t) => t.id);

          return (
            <div
              key={col.key}
              style={{ ...css.column, background: columnBg(col.key) }}
            >
              <div style={css.columnHeader}>
                <div style={css.columnTitle}>{col.label}</div>
                <span style={css.countPill}>{items.length}</span>
              </div>

              <SortableContext
                items={items}
                strategy={verticalListSortingStrategy}
              >
                <div style={{ display: "grid", gap: 10 }}>
                  {byStatus(col.key).map((t) => (
                    <SortableCard key={t.id} t={t} />
                  ))}
                </div>
              </SortableContext>
            </div>
          );
        })}
      </div>
    </DndContext>
  );
}
