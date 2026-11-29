import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Avatar } from "../../components/ui/avatar";
import { Pill } from "../../components/ui/pill";
import { Button } from "../../components/ui/button";
import { getJson, postJson } from "../../lib/api";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
};

/** The admin area: the users ledger and the invitations, over the JSON API.
 * Ported from pages/admin/AdminDashboard (+ invite dialog + revoke). The
 * role pills read the role tokens. */
export function AdminPage() {
  const queryClient = useQueryClient();
  const users = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => getJson<{ data: AdminUser[] }>("/api/users/"),
  });
  const invitations = useQuery({
    queryKey: ["invitations"],
    queryFn: async () => {
      // The invitations list is a paged response like the others.
      const response = await getJson<{ data: { id: string; email: string }[] }>(
        "/api/invitations/",
      );
      return response.data;
    },
  });
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const invite = useMutation({
    mutationFn: async () => {
      await postJson("/api/invitations/", { email });
      setEmail("");
      await queryClient.invalidateQueries({ queryKey: ["invitations"] });
    },
    onSuccess: () => setMessage(null),
    onError: (cause) =>
      setMessage(cause instanceof Error ? cause.message : "Errore inatteso"),
  });

  return (
    <main>
      <div className="sectionHead">
        <div>
          <span className="eyebrow">Amministrazione</span>
          <h2>Utenti</h2>
        </div>
      </div>
      <div style={{ maxWidth: "26rem", marginBottom: "2rem" }}>
        <div className="docbarCommands">
          <input
            className="faceOption"
            style={{ height: "2.75rem", padding: "0 0.75rem", width: "100%" }}
            type="email"
            placeholder="jane@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-label="Invita per email"
          />
          <Button
            variant="primary"
            size="sm"
            busy={invite.isPending}
            disabled={!email}
            onClick={() => invite.mutate()}
          >
            Invita
          </Button>
        </div>
        {message ? <p className="emptyStateDescription" role="alert">{message}</p> : null}
      </div>
      {users.data ? (
        <div className="links">
          {users.data.data.map((user) => (
            <div className="linksGroup" key={user.id} style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
              <Avatar name={user.name} size={28} avatarUrl={null} />
              <span style={{ flex: 1 }}>
                <span className="entityCardName" style={{ fontSize: "0.95rem" }}>{user.name}</span>
                <span className="collection-meta" style={{ marginLeft: "0.7rem" }}>{user.email}</span>
              </span>
              <Pill variant={user.role === "admin" ? "roleAdmin" : "roleMember"}>{user.role}</Pill>
            </div>
          ))}
        </div>
      ) : null}
      {invitations.data && invitations.data.length > 0 ? (
        <section className="section">
          <div className="sectionHead">
            <div>
              <span className="eyebrow">In sospeso</span>
              <h2>Inviti</h2>
            </div>
          </div>
          {invitations.data.map((invitation) => (
            <div key={invitation.id} style={{ display: "flex", alignItems: "baseline", gap: "0.7rem", padding: "0.4rem 0" }}>
              <span className="collection-meta">{invitation.email}</span>
              <button
                type="button"
                className="btnTextDanger"
                style={{ border: "none", background: "none", color: "var(--status-danger)", cursor: "pointer", font: "inherit", fontSize: "var(--text-xs)" }}
                onClick={async () => {
                  await fetch(`/api/invitations/${invitation.id}`, { method: "DELETE" });
                  await queryClient.invalidateQueries({ queryKey: ["invitations"] });
                }}
              >
                Revoca
              </button>
            </div>
          ))}
        </section>
      ) : null}
    </main>
  );
}
