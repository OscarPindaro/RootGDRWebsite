import * as Dialog from "@radix-ui/react-dialog";
import * as Toast from "@radix-ui/react-toast";
import { ArrowLeft, ArrowRight, Check, Globe, ImageIcon, Menu, Search, X } from "lucide-react";
import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties, FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useParams, useSearchParams } from "react-router";
import { ApiError, api, useApi } from "./api";
import { Login } from "./Login";
import { defaultCover, palette, worldCover } from "./worlds";
import type { Account, CoverStyle, World, WorldOverview, WorldPage } from "./worlds";
import "./tokens.css";
import "./styles.css";

const pageSize = 12;
const Markdown = lazy(() => import("./Markdown"));
const artwork = [
  [[0, 0, 37, 84, 0], [0, 84, 37, 16, -2], [37, 0, 63, 41, 1], [37, 41, 26, 59, -1], [63, 41, 37, 59, 2]],
  [[0, 0, 63, 41, 0], [0, 41, 37, 59, 2], [37, 41, 26, 59, -1], [63, 0, 37, 84, 1], [63, 84, 37, 16, -2]],
  [[0, 0, 37, 92, 0], [37, 0, 26, 92, -1], [0, 92, 63, 8, 2], [63, 0, 37, 50, -2], [63, 50, 37, 50, 1]],
];

function Cover({ cover }: { cover: CoverStyle }) {
  return <span className="cover" aria-hidden="true">
    {cover.image ? <img src={cover.image} alt="" /> :
      <svg viewBox="1.4 1.4 157.2 87.2" preserveAspectRatio="none">
        {artwork[cover.variant % artwork.length].map(([x, y, w, h, swatch], index) => {
          const fill = swatch === -2 ? "var(--color-bg-default)" : swatch === -1 ? "var(--color-bg-paper)"
            : `var(--color-p-${cover.colors[swatch % cover.colors.length]}-base)`;
          return <rect key={index} x={x * 1.6} y={y * .9} width={w * 1.6} height={h * .9}
            style={{ fill }} />;
        })}
      </svg>}
  </span>;
}

function Masthead({ title, eyebrow }: { title: string; eyebrow: string }) {
  return <header className="masthead"><small>{eyebrow}</small><h1>{title}</h1></header>;
}

function CreateWorld({ onCreate, onCancel }: {
  onCreate: (name: string, description: string, cover: CoverStyle) => Promise<void>; onCancel: () => void;
}) {
  const initialPalette = defaultCover.colors;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [colors, setColors] = useState(initialPalette);
  const [previews, setPreviews] = useState(() => makePreviews(initialPalette, 0));
  const [chosen, setChosen] = useState<CoverStyle>(() => previews[0]);
  const [image, setImage] = useState<string>();
  const [filename, setFilename] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const readId = useRef(0);
  const errorId = useId();
  const [duplicate, setDuplicate] = useState(false);
  const valid = name.trim().length > 0 && !duplicate;
  const [generation, setGeneration] = useState(0);

  function makePreviews(values: number[], offset: number) {
    return artwork.map((_, index) => ({
      variant: (index + offset) % artwork.length,
      colors: values.map((_, j) => values[(j + index + offset) % values.length]),
    }));
  }

  async function readCover(file?: File) {
    if (!file) return;
    const id = ++readId.current;
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 5_000_000) {
      setToast("Scegli un JPG o PNG da massimo 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (readId.current !== id || typeof reader.result !== "string") return;
      setImage(reader.result);
      setFilename(file.name);
    };
    reader.onerror = () => {
      if (readId.current === id) setToast("Non è stato possibile leggere la copertina.");
    };
    reader.readAsDataURL(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setToast("");
    try {
      await onCreate(name.trim(), description, { ...chosen, image });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setDuplicate(true);
      else setToast(error instanceof ApiError && [401, 403].includes(error.status)
        ? "Non hai il permesso di creare un mondo." : "Creazione non riuscita. Riprova.");
    } finally {
      setBusy(false);
    }
  }

  return <Toast.Provider>
    <Dialog.Portal>
      <Dialog.Overlay className="veil" onClick={() => { if (!busy) onCancel(); }} />
      <div className="dialog-position">
        <Dialog.Content className="dialog" aria-describedby={undefined}
          onEscapeKeyDown={event => { if (busy) event.preventDefault(); }}
          onInteractOutside={event => { if (busy) event.preventDefault(); }}>
          <Dialog.Title>Nuovo mondo</Dialog.Title>
          <form onSubmit={event => void submit(event)}>
            <fieldset disabled={busy}>
              <div className="name-block">
                <label htmlFor="world-name">Nome</label>
                <input id="world-name" name="name" value={name} onChange={event => { setName(event.target.value); setDuplicate(false); }}
                  placeholder="Nome del mondo" required maxLength={255}
                  aria-invalid={duplicate} aria-describedby={duplicate ? errorId : undefined} />
                <p className="name-error" id={errorId} aria-live="polite">
                  {duplicate && "Hai già un mondo con questo nome nel tuo archivio."}
                </p>
              </div>
              <section>
                <label id="description-label">Descrizione (facoltativa)</label>
                <Suspense fallback={<div className="markdown" />}><Markdown onChange={setDescription} /></Suspense>
              </section>
              <fieldset className="cover-field">
                <legend>Copertina (facoltativa)</legend>
                <div className="cover-options">
                  <input ref={input} type="file" hidden accept="image/jpeg,image/png"
                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                      void readCover(event.target.files?.[0]);
                      event.target.value = "";
                    }} />
                  <button className="upload" type="button" onClick={() => input.current?.click()}
                    onDragOver={event => event.preventDefault()}
                    onDrop={event => { event.preventDefault(); void readCover(event.dataTransfer.files[0]); }}>
                    {image ? <><Cover cover={{ ...chosen, image }} /><span className="uploaded-name">{filename}</span></> :
                      <span><strong>Trascina un’immagine o clicca</strong><small>16:9 · JPG o PNG</small></span>}
                  </button>
                  <div className="generator">
                    <span className="label">Palette Mondrian</span>
                    <div className="swatches" role="group" aria-label="Colori della palette">
                      {palette.map(({ name, color }) => <button key={color} type="button" aria-label={name}
                        aria-pressed={colors.includes(color)} style={{ "--swatch": `var(--color-p-${color}-base)` } as CSSProperties}
                        onClick={() => setColors(values => values.includes(color)
                          ? values.length > 1 ? values.filter(value => value !== color) : values
                          : [...values, color])} />)}
                    </div>
                    <fieldset className="previews" aria-label="Anteprime della copertina">
                      {previews.map((cover, i) => <label className="preview" key={i}>
                        <input type="radio" name="preview" aria-label={`Anteprima ${i + 1}`}
                          checked={!image && cover === chosen} onChange={() => {
                            ++readId.current;
                            setImage(undefined);
                            setChosen(cover);
                          }} />
                        <Cover cover={cover} />
                        {!image && cover === chosen && <span className="selection-mark"><Check size={15} /></span>}
                      </label>)}
                    </fieldset>
                    <button className="button generate" type="button" onClick={() => {
                      const next = makePreviews(colors, generation + 1);
                      const selectedIndex = previews.indexOf(chosen);
                      if (!image && selectedIndex !== -1) next[selectedIndex] = chosen;
                      setPreviews(next);
                      setGeneration((generation + 1) % artwork.length);
                    }}>Genera</button>
                  </div>
                </div>
              </fieldset>
            </fieldset>
            <footer className="dialog-actions">
              <Dialog.Close className="button quiet" disabled={busy}>Annulla</Dialog.Close>
              <button className="button primary" disabled={!valid || busy} type="submit">
                {busy ? "Creazione…" : "Crea mondo"}
              </button>
            </footer>
          </form>
          <Toast.Root className="toast" open={!!toast} onOpenChange={open => { if (!open) setToast(""); }}>
            <Toast.Description>{toast}</Toast.Description>
            <Toast.Close className="icon-button" aria-label="Chiudi notifica"><X size={16} /></Toast.Close>
          </Toast.Root>
          <Toast.Viewport className="toast-viewport" />
        </Dialog.Content>
      </div>
    </Dialog.Portal>
  </Toast.Provider>;
}

function App() {
  const [navOpen, setNavOpen] = useState(false);
  const session = useApi<Account>("/auth/me");
  const location = useLocation();
  if (session.error instanceof ApiError && session.error.status === 401) {
    return <Navigate replace to={`/login?${new URLSearchParams({ next: location.pathname + location.search })}`} />;
  }
  if (!session.data) return <main className="unavailable"><Status error={session.error} retry={session.reload} /></main>;
  const account = session.data;

  return <>
    <a className="skip" href="#main">Vai al contenuto</a>
    <button className="mobile-menu button" aria-label={navOpen ? "Chiudi navigazione" : "Apri navigazione"}
      aria-expanded={navOpen} aria-controls="sidebar" onClick={() => setNavOpen(!navOpen)}>
      {navOpen ? <X size={20} /> : <Menu size={20} />}
    </button>
    <aside className={`rail${navOpen ? " rail-open" : ""}`} id="sidebar">
      <div className="rail-top">Root GDR</div>
      <div className="rail-title"><span className="seal" aria-hidden="true" /><div>Archivio<small>Root GDR</small></div></div>
      <nav aria-label="Archivio">
        <Link className="rail-active" to="/worlds" aria-current={location.pathname === "/worlds" ? "page" : undefined}
          onClick={() => setNavOpen(false)}>
          <Globe size={17} /> Mondi
        </Link>
      </nav>
      <div className="rail-foot">
        <Link className="rail-search" to="/worlds#search-worlds" onClick={() => {
          setNavOpen(false);
          requestAnimationFrame(() => document.getElementById("search-worlds")?.focus());
        }}><Search size={18} /> Cerca</Link>
        <div className="profile">
          <span className="avatar" aria-hidden="true">{account.name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}</span>
          <span>{account.name}<small>{account.email}</small></span>
        </div>
        <button className="sign-out" onClick={async () => {
          try { await api("/auth/logout", { method: "POST" }); session.reload(); }
          catch { /* Keep the current view when the session cannot be closed. */ }
        }}>Esci</button>
      </div>
    </aside>
    <main id="main">
      <Routes>
        <Route path="/worlds" element={<Archive />} />
        <Route path="/worlds/:id" element={<Overview />} />
        <Route path="/worlds/:id/:section/:entry?" element={<WorldSection account={account} />} />
        <Route path="*" element={<Missing />} />
      </Routes>
    </main>
  </>;
}

function Archive() {
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const current = Math.min(100_000, Math.max(1, Number.parseInt(params.get("page") ?? "1") || 1));
  const [query, setQuery] = useState(search);
  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), 180);
    return () => window.clearTimeout(timer);
  }, [search]);
  const queryParams = new URLSearchParams({ page: String(current), page_size: String(pageSize), q: query });
  const archive = useApi<WorldPage>(`/api/worlds/?${queryParams}`);
  const pageCount = Math.ceil((archive.data?.total ?? 0) / pageSize);
  const start = (current - 1) * pageSize;
  const searchInput = useRef<HTMLInputElement>(null);
  const location = useLocation();
  useEffect(() => {
    if (location.hash === "#search-worlds") searchInput.current?.focus();
  }, [location.hash]);
  useEffect(() => {
    if (archive.data && typeof location.state?.scroll === "number") window.scrollTo(0, location.state.scroll);
  }, [archive.data, location.state]);
  useEffect(() => {
    if (archive.data && query === search.trim() && current > (pageCount || 1)) {
      setParams(search ? { q: search, ...(pageCount > 1 ? { page: String(pageCount) } : {}) }
        : pageCount > 1 ? { page: String(pageCount) } : {}, { replace: true });
    }
  }, [archive.data, current, pageCount, query, search, setParams]);
  function pageLink(next: number) {
    return `?${new URLSearchParams({ ...(search ? { q: search } : {}), ...(next > 1 ? { page: String(next) } : {}) })}`;
  }
  const worlds = archive.data?.data ?? [];
  const pending = query !== search.trim() || (!archive.data && !archive.error);

  return <>
    <Masthead title="I tuoi mondi" eyebrow="Archivio" />
    <div className="operations">
      <input ref={searchInput} id="search-worlds" aria-label="Cerca per nome o descrizione" type="search"
        maxLength={255} placeholder="Cerca per nome o descrizione" value={search}
        onChange={event => setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })} />
    </div>
    {archive.error || pending ? <Status error={archive.error} retry={archive.reload} /> : worlds.length ? <>
          <ul className="grid" aria-label="Mondi">
            {worlds.map(world => <li key={world.id}>
              <article className="world-card">
                <Cover cover={worldCover(world)} />
                <div className="card-body">
                  <p className="last-access">Aggiornato · {new Date(world.updatedAt).toLocaleDateString("it-IT")}</p>
                  <h2><Link className="card-link" to={`/worlds/${world.id}`} state={{ archive: location.search, scroll: window.scrollY }}
                    onClick={() => window.scrollTo(0, 0)}>{world.name}</Link></h2>
                  <span className={`role ${world.viewerRole ?? ""}`}>{world.viewerRole === "master" ? "Master" : "Giocatore"}</span>
                </div>
              </article>
            </li>)}
          </ul>
          <nav className="pagination" aria-label="Pagine dell’archivio">
            {pageCount > 1 && <div>
              {current > 1 ? <Link className="button" aria-label="Pagina precedente" to={pageLink(current - 1)}
                onClick={() => searchInput.current?.focus()}><ArrowLeft size={15} /></Link>
                : <button className="button" aria-label="Pagina precedente" disabled><ArrowLeft size={15} /></button>}
              {Array.from({ length: Math.min(5, pageCount) }, (_, i) => Math.max(1, Math.min(current - 2, pageCount - 4)) + i).map(value =>
                <Link key={value} className={`button${value === current ? " primary" : ""}`}
                  aria-label={`Pagina ${value}`} aria-current={value === current ? "page" : undefined}
                  to={pageLink(value)} onClick={() => searchInput.current?.focus()}>{value}</Link>)}
              {current < pageCount ? <Link className="button" aria-label="Pagina successiva" to={pageLink(current + 1)}
                onClick={() => searchInput.current?.focus()}><ArrowRight size={15} /></Link>
                : <button className="button" aria-label="Pagina successiva" disabled><ArrowRight size={15} /></button>}
            </div>}
            <p>{start + 1}–{start + worlds.length} di {archive.data!.total} {archive.data!.total === 1 ? "mondo" : "mondi"}</p>
          </nav>
        </> : <section className="empty" aria-live="polite">
          <ImageIcon size={24} aria-hidden="true" />
          <h2>{search.trim() ? "Nessun mondo corrisponde alla ricerca" : "L’archivio è vuoto"}</h2>
          {search.trim() && <button className="button" onClick={() => { setParams({}); searchInput.current?.focus(); }}>
            Azzera ricerca
          </button>}
        </section>}
  </>;
}

function Status({ error, retry }: { error?: Error; retry?: () => void }) {
  if (!error) return <p className="status" role="status">Caricamento…</p>;
  if (error instanceof ApiError && [403, 404, 422].includes(error.status)) return <Missing />;
  return <div className="status" role="alert">
    <p>Impossibile caricare i dati.</p>
    {retry && <button className="button" onClick={retry}>Riprova</button>}
  </div>;
}

function Missing() {
  return <section><Masthead title="Pagina non disponibile" eyebrow="Root GDR" />
    <Link className="button" to="/worlds">Vai all’archivio dei mondi</Link></section>;
}

const sections = {
  characters: { title: "Personaggi", count: "personaggi" },
  npcs: { title: "PNG", count: "npc" },
  places: { title: "Luoghi", count: "luoghi" },
  sessions: { title: "Sessioni", count: "sessioni" },
  stories: { title: "Storie", count: "storie" },
} as const;
type Section = keyof typeof sections;
type Entry = { id: string; name?: string; title?: string; shortDescription?: string; imageUrl?: string | null };

function Overview() {
  const { id } = useParams();
  const location = useLocation();
  const world = useApi<WorldOverview>(`/api/worlds/${id}/overview`);
  const cast = useApi<{ data: Entry[] }>(world.data?.overview.counts.personaggi ? `/api/worlds/${id}/characters/` : null);
  if (!world.data) return <Status error={world.error} retry={world.reload} />;
  const { context, overview } = world.data;
  const latest = overview.diary[0];
  return <div className="overview">
    <Link className="button quiet back" to={`/worlds${location.state?.archive ?? ""}`} state={{ scroll: location.state?.scroll }}>
      <ArrowLeft size={16} /> Tutti i mondi
    </Link>
    <Masthead title={context.name} eyebrow={context.role} />
    {world.data.description_html && <div className="world-description" dangerouslySetInnerHTML={{ __html: world.data.description_html }} />}
    <nav className="world-links" aria-label="Sezioni del mondo">
      {(Object.entries(sections)).map(([key, section]) =>
        <Link key={key} className="button" to={key}>{section.title} <small>{overview.counts[section.count] ?? 0}</small></Link>)}
      {context.role === "Master" && <Link className="button" to="members">Membri e inviti</Link>}
    </nav>
    {!overview.counts.personaggi && !overview.counts.luoghi && !overview.counts.sessioni && context.role === "Master" &&
      <section><h2>Da dove iniziare</h2><div className="first-steps">
        {(["characters", "places", "sessions"] as const).map(key =>
          <Link key={key} to={key}>{sections[key].title}</Link>)}
      </div></section>}
    {(latest || overview.open_story || overview.current_place) && <div className="world-highlights">
      {latest && <Link to={latest.href}><small>Ultima sessione · {latest.when}</small><h2>{latest.title}</h2></Link>}
      {overview.open_story && <Link to={overview.open_story.href}><small>Storia attiva</small><h2>{overview.open_story.title}</h2></Link>}
      {overview.current_place && <Link to={overview.current_place.href}><small>Scena corrente</small><h2>{overview.current_place.title}</h2></Link>}
    </div>}
    {!!cast.data?.data.length && <section>
      <h2>Cast</h2><ul className="entry-list">{cast.data.data.slice(0, 7).map(member =>
        <li key={member.id}><Link to={`characters/${member.id}`}>{member.name ?? member.title}</Link></li>)}</ul>
    </section>}
  </div>;
}

function WorldSection({ account }: { account: Account }) {
  const { id, section, entry } = useParams();
  const key = section && Object.hasOwn(sections, section) ? section as Section : null;
  const data = useApi<{ data: Entry[] } | Entry>(key ? `/api/worlds/${id}/${key}/${entry ?? ""}` : null);
  const world = useApi<World>(section === "members" ? `/api/worlds/${id}?include_members=true` : null);
  const back = <Link className="button quiet back" to={entry ? `/worlds/${id}/${section}` : `/worlds/${id}`}><ArrowLeft size={16} /> Torna indietro</Link>;
  if (section === "members") {
    if (!world.data) return <>{back}<Status error={world.error} retry={world.reload} /></>;
    if (account.id !== world.data.createdBy.id && account.role !== "admin") return <Missing />;
    return <>{back}<Masthead title="Membri e inviti" eyebrow={world.data.name} />
      <table className="members"><thead><tr><th>Nome</th><th>Ruolo</th></tr></thead>
        <tbody>{world.data.members?.map(member => <tr key={member.user.id}>
          <td>{member.user.name}<small>{member.user.email}</small></td><td>{member.role === "master" ? "Master" : "Giocatore"}</td>
        </tr>)}</tbody></table></>;
  }
  if (!key) return <Missing />;
  if (!data.data) return <>{back}<Status error={data.error} retry={data.reload} /></>;
  if ("data" in data.data) return <>{back}<Masthead title={sections[key].title} eyebrow="Mondo" />
    {data.data.data.length ? <ul className="entry-list">{data.data.data.map(item =>
      <li key={item.id}><Link to={item.id}>{item.name ?? item.title}</Link></li>)}</ul>
      : <p className="status">Non ci sono ancora elementi in questa sezione.</p>}</>;
  return <>{back}<Masthead title={data.data.name ?? data.data.title ?? sections[key].title} eyebrow={sections[key].title} />
    {data.data.imageUrl && <img className="entry-image" src={data.data.imageUrl} alt="" />}
    {data.data.shortDescription && <p className="world-description">{data.data.shortDescription}</p>}</>;
}

createRoot(document.getElementById("root")!).render(
  <BrowserRouter><Routes>
    <Route path="/" element={<Navigate to="/worlds" replace />} />
    <Route path="/login" element={<Login />} />
    <Route path="*" element={<App />} />
  </Routes></BrowserRouter>,
);
