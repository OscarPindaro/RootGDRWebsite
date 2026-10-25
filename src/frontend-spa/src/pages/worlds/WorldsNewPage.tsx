import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import type { FormEvent } from "react";
import { useState } from "react";
import { Masthead } from "../../components/editorial/masthead";
import { Button } from "../../components/ui/button";
import { Field } from "../../components/ui/field";
import { postJson } from "../../lib/api";
import type { WorldSummary } from "../../lib/worlds";
import { Alert } from "../../components/ui/alert";

export function WorldsNewPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    setBusy(true);
    setError(null);
    try {
      const world = await postJson<WorldSummary>("/api/worlds", payload);
      // The new world joins the list: refresh it before landing on the world.
      queryClient.removeQueries({ queryKey: ["worlds"] });
      navigate(`/worlds/${world.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Errore inatteso");
      setBusy(false);
    }
  };

  return (
    <main>
      <Masthead
        title="Nuovo mondo"
        eyebrow="Crea un volume"
        lede="Nome, descrizione e copertina. Potrai invitare i membri dopo averlo creato."
        crumbs={[
          { label: "Mondi", href: "/worlds" },
          { label: "Nuovo" },
        ]}
      />
      <form className="flex flex-col gap-6 max-w-[36rem]" onSubmit={submit}>
        {error ? <Alert variant="danger">{error}</Alert> : null}
        <Field
          label="Nome"
          name="name"
          required
          maxLength={255}
          placeholder="Le Cronache di Boscochiaro"
        />
        <Field
          label="Descrizione"
          name="description"
          type="textarea"
          required
          placeholder="Un bosco diviso fra quattro pretendenti."
          helper="Markdown. Puoi modificarla in seguito."
        />
        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" size="md" busy={busy} disabled={busy} data-testid="save-world">
            Crea mondo
          </Button>
          <Button variant="text" size="sm" onClick={() => navigate("/worlds")}>
            Annulla
          </Button>
        </div>
      </form>
    </main>
  );
}
