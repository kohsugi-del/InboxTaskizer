import Link from "next/link";
import NavBar from "@/app/components/NavBar";
import { supabaseAdmin } from "@/lib/supabase/server";
import { createProject, deleteProject } from "@/actions/projects";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Project = {
  id: string;
  name: string;
  status: string | null;
  created_at: string;
};

const inputStyle: React.CSSProperties = {
  flex: 1,
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,0.12)",
  background: "rgba(255,255,255,0.06)",
  color: "#f8fafc",
  outline: "none",
};

const btnPrimary: React.CSSProperties = {
  padding: "10px 14px",
  borderRadius: 12,
  border: "1px solid rgba(56,189,248,0.35)",
  background: "rgba(56,189,248,0.20)",
  color: "#f8fafc",
  fontWeight: 900,
  cursor: "pointer",
};

const btnDanger: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid rgba(248,113,113,0.35)",
  background: "rgba(248,113,113,0.14)",
  color: "#fee2e2",
  fontWeight: 900,
  cursor: "pointer",
};

export default async function ProjectsPage() {
  const sb = supabaseAdmin;

  const { data: projects, error } = await sb
    .from("projects")
    .select("id,name,status,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <main style={{ padding: 18 }}>
        <NavBar current="projects" />
        <pre style={{ marginTop: 12, color: "#fca5a5" }}>{error.message}</pre>
      </main>
    );
  }

  return (
    <main style={{ padding: 18, width: "100%", maxWidth: "none" }}>
      <NavBar current="projects" />

      <div style={{ marginTop: 10 }}>
        <h1 style={{ margin: 0, color: "#f8fafc" }}>Projects</h1>
        <div
          style={{
            marginTop: 6,
            color: "rgba(229,231,235,0.70)",
            fontSize: 13,
          }}
        >
          プロジェクトを作成して、Kanban / 計画ガントへ進みます。
        </div>
      </div>

      {/* 追加フォーム */}
      <section
        style={{
          marginTop: 14,
          borderRadius: 16,
          border: "1px solid rgba(255,255,255,0.10)",
          background: "#0b1220",
          padding: 14,
          boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
          maxWidth: 860,
        }}
      >
        <div style={{ fontWeight: 900, color: "#f8fafc", fontSize: 14 }}>
          プロジェクトを追加
        </div>

        <form
          action={createProject}
          style={{ display: "flex", gap: 8, marginTop: 12 }}
        >
          <input
            name="name"
            placeholder="新しいプロジェクト名"
            style={inputStyle}
          />
          <button type="submit" style={btnPrimary}>
            ＋ 追加
          </button>
        </form>

        <div
          style={{
            marginTop: 8,
            fontSize: 12,
            color: "rgba(229,231,235,0.65)",
          }}
        >
          ※ 追加したら、一覧から Kanban / ガントへ移動できます。
        </div>
      </section>

      {/* 一覧 */}
      <section style={{ marginTop: 14 }}>
        {(!projects || projects.length === 0) && (
          <div
            style={{
              marginTop: 12,
              padding: 14,
              borderRadius: 14,
              border: "1px solid rgba(255,255,255,0.10)",
              background: "rgba(255,255,255,0.06)",
              color: "rgba(229,231,235,0.75)",
            }}
          >
            プロジェクトがまだありません。上のフォームから追加してください。
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: 12,
            marginTop: 12,
          }}
        >
          {(projects ?? []).map((p: Project) => (
            <div
              key={p.id}
              style={{
                borderRadius: 16,
                border: "1px solid rgba(255,255,255,0.10)",
                background: "rgba(255,255,255,0.06)",
                padding: 14,
                boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ fontWeight: 900, color: "#f8fafc" }}>
                  {p.name}
                </div>

                {p.status ? (
                  <span
                    style={{
                      marginLeft: "auto",
                      fontSize: 12,
                      padding: "2px 8px",
                      borderRadius: 999,
                      border: "1px solid rgba(255,255,255,0.12)",
                      color: "rgba(229,231,235,0.80)",
                      background: "rgba(0,0,0,0.20)",
                    }}
                  >
                    {p.status}
                  </span>
                ) : (
                  <span
                    style={{
                      marginLeft: "auto",
                      fontSize: 12,
                      color: "rgba(229,231,235,0.55)",
                    }}
                  >
                    -
                  </span>
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 8,
                  marginTop: 12,
                  flexWrap: "wrap",
                }}
              >
                <Link
                  href={`/projects/${p.id}`}
                  style={{
                    display: "inline-block",
                    padding: "10px 12px",
                    borderRadius: 12,
                    border: "1px solid rgba(56,189,248,0.35)",
                    background: "rgba(56,189,248,0.20)",
                    color: "#f8fafc",
                    textDecoration: "none",
                    fontWeight: 900,
                    fontSize: 13,
                  }}
                >
                  Kanbanへ →
                </Link>

                <Link
                  href={`/projects/${p.id}/gantt`}
                  style={{
                    display: "inline-block",
                    padding: "10px 12px",
                    borderRadius: 12,
                    border: "1px solid rgba(255,255,255,0.12)",
                    background: "rgba(255,255,255,0.06)",
                    color: "#f8fafc",
                    textDecoration: "none",
                    fontWeight: 900,
                    fontSize: 13,
                  }}
                >
                  計画ガント →
                </Link>
              </div>

              {/* 削除（確認付き） */}
              <form action={deleteProject} style={{ marginTop: 12 }}>
                <input type="hidden" name="projectId" value={p.id} />

                {/* confirmはクライアントJSが必要なので、最小で "name" を別入力させる方式（安全） */}
                <details
                  style={{
                    marginTop: 8,
                    borderRadius: 12,
                    border: "1px solid rgba(255,255,255,0.10)",
                    background: "rgba(0,0,0,0.25)",
                    padding: 10,
                  }}
                >
                  <summary
                    style={{
                      cursor: "pointer",
                      color: "rgba(229,231,235,0.75)",
                      fontSize: 12,
                    }}
                  >
                    削除（危険）
                  </summary>

                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 12,
                      color: "rgba(229,231,235,0.65)",
                    }}
                  >
                    削除するにはプロジェクト名を入力してください：
                  </div>

                  <input
                    name="confirmName"
                    placeholder={p.name}
                    style={{ ...inputStyle, marginTop: 8 }}
                  />

                  <button type="submit" style={{ ...btnDanger, marginTop: 10 }}>
                    削除する
                  </button>

                  <div
                    style={{
                      marginTop: 8,
                      fontSize: 12,
                      color: "rgba(248,113,113,0.80)",
                    }}
                  >
                    ※ 関連タスクも消す場合は actions
                    側で扱いを決めてください（カスケード or 事前削除）
                  </div>
                </details>
              </form>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
