import { isRouteErrorResponse, useNavigate, useRouteError } from "react-router";
import { Button } from "../../components/ui/button";
import styles from "./error.module.css";

/** A failed navigation lands here instead of a framework payload. Ported
 * from pages/errors/ErrorPage: standalone (no shell), the error can happen
 * before the rail has a world and an anonymous visitor must read it too. */
export function ErrorPage() {
  const error = useRouteError();
  const navigate = useNavigate();
  // Rendered as an ErrorBoundary: the error carries the status. Rendered as
  // the catch-all element (no error): this *is* the not-found page.
  const status = isRouteErrorResponse(error)
    ? error.status
    : error
      ? 500
      : 404;
  const heading = status === 404 ? "Pagina non trovata" : "Qualcosa è andato storto";
  const message =
    status === 404
      ? "L'indirizzo che hai aperto non esiste in questo archivio."
      : "Un errore inatteso ha interrotto la pagina. Riprova.";
  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <span className="eyebrow">Errore {status}</span>
        <p className={`display-sm ${styles.code}`} aria-hidden="true">
          {status}
        </p>
        <h1 className={styles.title}>{heading}</h1>
        <p className={`lede ${styles.message}`}>{message}</p>
        <div className={styles.actions}>
          <Button
            variant="primary"
            size="md"
            onClick={() => navigate("/worlds")}
          >
            Vai ai mondi
          </Button>
          <Button variant="secondary" size="md" onClick={() => navigate("/login")}>
            Accedi
          </Button>
        </div>
      </div>
    </main>
  );
}
