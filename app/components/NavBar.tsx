import Link from "next/link";

type Props = {
  projectId?: string;
  projectName?: string;
  current?: "dashboard" | "projects" | "kanban" | "gantt" | "inbox";
};

const baseBtn: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: 10,
  border: "1px solid rgba(255,255,255,0.15)",
  background: "rgba(255,255,255,0.06)",
  color: "#f8fafc",
  textDecoration: "none",
  fontWeight: 800,
  fontSize: 13,
};

const activeBtn: React.CSSProperties = {
  ...baseBtn,
  background: "rgba(56,189,248,0.20)",
  border: "1px solid rgba(56,189,248,0.35)",
};

function NavLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active?: boolean;
}) {
  return (
    <Link href={href} style={active ? activeBtn : baseBtn}>
      {label}
    </Link>
  );
}

export default function NavBar({ projectId, projectName, current }: Props) {
  return (
    <div
      style={{
        display: "flex",
        gap: 8,
        flexWrap: "wrap",
        marginBottom: 12,
      }}
    >
      <NavLink
        href="/dashboard"
        label="Dashboard"
        active={current === "dashboard"}
      />

      <NavLink href="/inbox" label="Inbox" active={current === "inbox"} />

      <NavLink
        href="/projects"
        label="Projects"
        active={current === "projects"}
      />

      {projectId && (
        <>
          <NavLink
            href={`/projects/${projectId}`}
            label={projectName ? `Kanban：${projectName}` : "Kanban"}
            active={current === "kanban"}
          />
          <NavLink
            href={`/projects/${projectId}/gantt`}
            label="計画ガント"
            active={current === "gantt"}
          />
        </>
      )}
    </div>
  );
}
