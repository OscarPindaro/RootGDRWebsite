import * as Dialog from "@radix-ui/react-dialog";
import * as Toast from "@radix-ui/react-toast";
import { ArrowLeft, ArrowRight, Check, Globe, ImageIcon, Menu, Search, X } from "lucide-react";
import { lazy, Suspense, useId, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties, FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { defaultCover, demoWorlds, normalize, palette } from "./worlds";
import type { CoverStyle, World } from "./worlds";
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

function CreateWorld({ worlds, onCreate, onCancel }: {
  worlds: World[]; onCreate: (world: World) => void; onCancel: () => void;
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
  const duplicate = worlds.some(world => normalize(world.name) === normalize(name));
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

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    const world: World = {
      id: crypto.randomUUID(), name: name.trim(), description, access: "Oggi", role: "master", newWorld: true,
      cover: { ...chosen, image },
    };
    window.setTimeout(() => onCreate(world), 350);
  }

  return <Toast.Provider>
    <Dialog.Portal>
      <Dialog.Overlay className="veil" onClick={() => { if (!busy) onCancel(); }} />
      <div className="dialog-position">
        <Dialog.Content className="dialog" aria-describedby={undefined}
          onEscapeKeyDown={event => { if (busy) event.preventDefault(); }}
          onInteractOutside={event => { if (busy) event.preventDefault(); }}>
          <Dialog.Title>Nuovo mondo</Dialog.Title>
          <form onSubmit={submit}>
            <fieldset disabled={busy}>
              <div className="name-block">
                <label htmlFor="world-name">Nome</label>
                <input id="world-name" name="name" value={name} onChange={event => setName(event.target.value)}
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
  const [worlds, setWorlds] = useState(demoWorlds);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<World>();
  const [navOpen, setNavOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const matches = worlds.filter(world => normalize(`${world.name} ${world.description}`).includes(normalize(search)));
  const pageCount = Math.ceil(matches.length / pageSize);
  const current = Math.min(page, pageCount || 1);
  const start = (current - 1) * pageSize;

  function create(world: World) {
    setWorlds(previous => [world, ...previous]);
    setOpen(false);
    if (!normalize(search)) setPage(1);
  }

  function paginate(next: number) {
    setPage(next);
    searchInput.current?.focus();
  }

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
        <a className="rail-active" href="/worlds" aria-current={!selected ? "page" : undefined}
          onClick={event => { event.preventDefault(); setSelected(undefined); setNavOpen(false); }}>
          <Globe size={17} /> Mondi
        </a>
      </nav>
      <div className="rail-foot">
        <button onClick={() => {
          setSelected(undefined);
          setNavOpen(false);
          requestAnimationFrame(() => searchInput.current?.focus());
        }}><Search size={18} /> Cerca</button>
        <div className="profile"><span className="avatar">OG</span><span>Oscar<small>Account demo</small></span></div>
      </div>
    </aside>
    <main id="main">
      {selected ? <>
        <button className="button quiet back" onClick={() => setSelected(undefined)}><ArrowLeft size={16} /> Tutti i mondi</button>
        <Masthead title={selected.name} eyebrow={selected.role === "master" ? "Master" : "Giocatore"} />
        {selected.description && <p className="world-description">{selected.description}</p>}
        {selected.newWorld && <section>
          <h2>Da dove iniziare</h2>
          <div className="first-steps">{["Personaggi", "Luoghi", "Sessioni"].map(label => <h3 key={label}>{label}</h3>)}</div>
        </section>}
      </> : <>
        <Masthead title="I tuoi mondi" eyebrow="Archivio" />
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <div className="operations">
            <input ref={searchInput} aria-label="Cerca per nome o descrizione" type="search"
              placeholder="Cerca per nome o descrizione" value={search} onChange={event => {
                setSearch(event.target.value); setPage(1);
              }} />
            <Dialog.Trigger asChild><button className="button primary new-world">Nuovo mondo</button></Dialog.Trigger>
          </div>
          {open && <CreateWorld worlds={worlds} onCreate={create} onCancel={() => setOpen(false)} />}
        </Dialog.Root>
        {matches.length ? <>
          <ul className="grid" aria-label="Mondi">
            {matches.slice(start, start + pageSize).map(world => <li key={world.id}>
              <article className="world-card">
                <Cover cover={world.cover} />
                <div className="card-body">
                  <p className="last-access">Ultimo accesso · {world.access}</p>
                  <h2><button className="card-link" onClick={() => {
                    setSelected(world); window.scrollTo(0, 0);
                  }}>{world.name}</button></h2>
                  <span className={`role ${world.role}`}>{world.role === "master" ? "Master" : "Giocatore"}</span>
                </div>
              </article>
            </li>)}
          </ul>
          <nav className="pagination" aria-label="Pagine dell’archivio">
            {pageCount > 1 && <div>
              <button className="button" aria-label="Pagina precedente" disabled={current === 1}
                onClick={() => paginate(current - 1)}><ArrowLeft size={15} /></button>
              {Array.from({ length: pageCount }, (_, i) => i + 1).map(value =>
                <button key={value} className={`button${value === current ? " primary" : ""}`}
                  aria-label={`Pagina ${value}`} aria-current={value === current ? "page" : undefined}
                  onClick={() => paginate(value)}>{value}</button>)}
              <button className="button" aria-label="Pagina successiva" disabled={current === pageCount}
                onClick={() => paginate(current + 1)}><ArrowRight size={15} /></button>
            </div>}
            <p>{start + 1}–{Math.min(start + pageSize, matches.length)} di {matches.length} {matches.length === 1 ? "mondo" : "mondi"}</p>
          </nav>
        </> : <section className="empty" aria-live="polite">
          <ImageIcon size={24} aria-hidden="true" />
          <h2>Nessun mondo corrisponde alla ricerca</h2>
          <button className="button" onClick={() => { setSearch(""); setPage(1); searchInput.current?.focus(); }}>
            Azzera ricerca
          </button>
        </section>}
      </>}
    </main>
  </>;
}

const archiveRoute = /^\/(?:worlds\/?)?$/.test(location.pathname);
createRoot(document.getElementById("root")!).render(archiveRoute ? <App /> :
  <main className="unavailable">
    <Masthead title="Pagina non disponibile" eyebrow="Root GDR" />
    <a href="/worlds">Vai all’archivio dei mondi</a>
  </main>);
