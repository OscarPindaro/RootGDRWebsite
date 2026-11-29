import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ApiError, post, useApi } from "./api";

export function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: options } = useApi<{ google: boolean; devLogin: boolean; devLoginEmail: string | null }>("/auth/options");
  const candidate = params.get("next") ?? "";
  const afterLogin = /^\/worlds(?:[/?]|$)/.test(candidate) ? candidate : "/worlds";
  const register = params.get("mode") === "register";

  async function submit(event: FormEvent<HTMLFormElement>, mode: string) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await post(`/auth/${mode}`, values);
      navigate(afterLogin, { replace: true });
    } catch (cause) {
      setError(cause instanceof ApiError && cause.status < 500
        ? "Accesso non riuscito. Controlla i dati e riprova."
        : "Connessione non disponibile. Riprova.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="unavailable login">
    <header className="masthead"><small>Root GDR</small><h1>{register ? "Crea il tuo account" : "Accedi"}</h1></header>
    <form onSubmit={event => void submit(event, register ? "register" : "login")}>
      {register && <label>Nome<input name="name" autoComplete="name" required /></label>}
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password"
        minLength={register ? 8 : undefined} autoComplete={register ? "new-password" : "current-password"} required /></label>
      <button className="button primary" disabled={busy}>{register ? "Registrati" : "Accedi"}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    <Link to={`/login?${new URLSearchParams({ next: afterLogin, ...(register ? {} : { mode: "register" }) })}`}>
      {register ? "Accedi con un account esistente" : "Registrati"}
    </Link>
    {options?.google && <a href="/auth/google">Continua con Google</a>}
    {options?.devLogin && <form onSubmit={event => void submit(event, "dev-login")}>
      <label>Email di sviluppo<input name="email" type="email" defaultValue={options.devLoginEmail ?? ""} required /></label>
      <button className="button" disabled={busy}>Accesso di sviluppo</button>
    </form>}
  </main>;
}
