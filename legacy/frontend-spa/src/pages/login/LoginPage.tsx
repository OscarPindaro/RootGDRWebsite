import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router";
import type { FormEvent } from "react";
import { useState } from "react";

import { getJson, postJson } from "../../lib/api";
import { meQuery } from "../../lib/session";
import { Alert } from "../../components/ui/alert";
import { Button, ButtonLink } from "../../components/ui/button";
import { Divider } from "../../components/ui/divider";
import { Field } from "../../components/ui/field";
import { MediaFrame } from "../../components/ui/media-frame";
import styles from "./login.module.css";

type AuthOptions = {
  appName: string;
  google: boolean;
  devLogin: boolean;
  devLoginEmail: string | null;
};

/* Ported from pages/login/Login.jinja: an atlas cover beside a colophon panel
 * hosting the form. The htmx form posts are replaced by fetch calls to the
 * JSON auth endpoints; cookies come back HttpOnly from the server. */
export function LoginPage() {
  const [search, setSearch] = useSearchParams();
  const is_register = search.get("mode") === "register";
  const navigate = useNavigate();

  const options = useQuery({
    queryKey: ["auth-options"],
    queryFn: () => getJson<AuthOptions>("/auth/options"),
  });

  return (
    <div className={styles.page}>
      <section className={styles.cover} aria-label={options.data?.appName}>
        <span className="eyebrow">Atlante di campagna</span>
        <p className={`display-sm ${styles.coverName}`}>{options.data?.appName}</p>
        <div className="rule-accent" />
        <p className="lede">
          Ogni campagna è un volume: personaggi, luoghi, sessioni, storie e pagine di
          riferimento raccolti sotto un'unica copertina.
        </p>
        <MediaFrame
          ratio="landscape"
          src="/static/img/plate-1.svg"
          alt=""
          className={styles.coverPlate}
        />
        <span className={`eyebrow ${styles.coverFoot}`}>Accesso riservato</span>
      </section>

      <section className={styles.panel} aria-labelledby="login-heading">
        <div className={styles.inner}>
          <span className="eyebrow">{is_register ? "Registrazione" : "Accesso"}</span>
          <h1 className={styles.title} id="login-heading">
            {is_register ? "Crea il tuo account" : "Accedi"}
          </h1>
          <p className={styles.subtitle}>
            {is_register ? "Inserisci i tuoi dati per registrarti." : "Inserisci la tua email e la password."}
          </p>
          {is_register ? (
            <RegisterForm onOk={() => navigate("/worlds")} />
          ) : (
            <LoginForm onOk={() => navigate("/worlds")} />
          )}
          <p className={styles.switchLine}>
            {is_register ? (
              <>
                Hai già un account? <a href="/login">Accedi</a>
              </>
            ) : (
              <>
                Non hai un account?{" "}
                <a
                  href="/login?mode=register"
                  onClick={(event) => {
                    event.preventDefault();
                    setSearch({ mode: "register" });
                  }}
                >
                  Registrati
                </a>
              </>
            )}
          </p>

          {options.data?.google ? (
            <>
              <Divider label="oppure" />
              <ButtonLink
                variant="secondary"
                size="md"
                block
                href="/auth/google"
                icon={<GoogleGlyph />}
              >
                Continua con Google
              </ButtonLink>
            </>
          ) : null}

          {options.data?.devLogin ? (
            <>
              <Divider label="dev" />
              <p className={styles.subtitle}>
                Modalità sviluppo — inserisci la tua email per accedere senza password.
              </p>
              <DevLoginForm initialEmail={options.data?.devLoginEmail ?? ""} onOk={() => navigate("/worlds")} />
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}

/* The two forms live in a small shared error boundary: a failed post reports
 * the server's own detail text in a danger alert, like the htmx summary block
 * the current page renders after a replacement. */
type FormErrorProps = { error: string | null };

function FormError({ error }: FormErrorProps) {
  if (!error) return null;
  return (
    <div className={styles.summary} tabIndex={-1} data-login-error>
      <Alert variant="danger">{error}</Alert>
    </div>
  );
}

async function submitForm(
  form: HTMLFormElement,
  url: string,
): Promise<void> {
  const payload = Object.fromEntries(new FormData(form).entries());
  await postJson(url, payload);
}

async function handlePost(
  form: HTMLFormElement,
  url: string,
  errorSetter: (message: string | null) => void,
  settle: () => void,
): Promise<void> {
  errorSetter(null);
  try {
    await submitForm(form, url);
    settle();
  } catch (cause) {
    errorSetter(cause instanceof Error ? cause.message : "Errore inatteso");
  }
}

/** Login/register set the session; before handing over, cache the refreshed
 * identity so the guard on the destination answers from the cache. */
function makeSettle(queryClient: ReturnType<typeof useQueryClient>, onOk: () => void) {
  return async () => {
    try {
      await queryClient.fetchQuery(meQuery);
    } catch {
      // Handover proceeds; the destination guard re-checks anyway.
    }
    onOk();
  };
}

async function handlePostEvent(
  event: FormEvent<HTMLFormElement>,
  url: string,
  setError: (message: string | null) => void,
  onOk: () => void,
): Promise<void> {
  event.preventDefault();
  await handlePost(event.currentTarget, url, setError, onOk);
}

function LoginForm({ onOk }: { onOk: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const settle = makeSettle(queryClient, onOk);
  return (
    <form
      className={styles.form}
      method="post"
      action="/auth/login"
      onSubmit={(event) =>
        void handlePostEvent(event, "/auth/login", setError, settle)
      }
    >
      <FormError error={error} />
      <Field label="Email" name="email" type="email" placeholder="jane@example.com" required autoComplete="email" />
      <Field label="Password" name="password" type="password" placeholder="La tua password" required autoComplete="current-password" />
      <Button type="submit" variant="primary" size="md" block>
        Accedi
      </Button>
    </form>
  );
}

function RegisterForm({ onOk }: { onOk: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const settle = makeSettle(queryClient, onOk);
  return (
    <form
      className={styles.form}
      method="post"
      action="/auth/register"
      onSubmit={(event) =>
        void handlePostEvent(event, "/auth/register", setError, settle)
      }
    >
      <FormError error={error} />
      <Field label="Nome" name="name" type="text" placeholder="Jane Doe" required autoComplete="name" />
      <Field label="Email" name="email" type="email" placeholder="jane@example.com" required autoComplete="email" />
      <Field label="Password" name="password" type="password" placeholder="Almeno 8 caratteri" required minLength={8} autoComplete="new-password" />
      <Button type="submit" variant="primary" size="md" block>
        Crea account
      </Button>
    </form>
  );
}

function DevLoginForm({ initialEmail, onOk }: { initialEmail: string; onOk: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const settle = makeSettle(queryClient, onOk);
  return (
    <form
      className={styles.form}
      method="post"
      action="/auth/dev-login"
      onSubmit={(event) =>
        void handlePostEvent(event, "/auth/dev-login", setError, settle)
      }
    >
      {error ? (
        <div className={styles.summary} tabIndex={-1}>
          <Alert variant="danger">{error}</Alert>
        </div>
      ) : null}
      <Field label="Email" name="email" id="dev-login-email" type="email" required autoComplete="email" value={initialEmail} />
      <Button type="submit" variant="secondary" size="md" block>
        Accesso di sviluppo
      </Button>
    </form>
  );
}

const googleGlyph = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" fill="#EA4335"/>
  </svg>
);

function GoogleGlyph() {
  return googleGlyph;
}
