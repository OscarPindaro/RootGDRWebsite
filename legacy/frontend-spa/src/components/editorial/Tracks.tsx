import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

/** The play tracks, as the manual prints them: a titled card with the boxes
 * left and the track name right. Characters show three rows (Ferite, Fatica,
 * Consumo), NPC four (Fatica, Ferite, Usura, Morale); the panel renders the
 * rows it is given, so the two sheets share one control and differ only in
 * data and rights.
 *
 * The client is the only writer of its own reads, so saves are ordered by
 * arrival: a response that belongs to an older edit never overwrites a newer
 * one (last write wins).
 *
 * Keyboard, on the card: `←`/`→` mark or unmark, `⇧ ←`/`⇧ →` take a box off or
 * put one on, `↑`/`↓` change row and leave the card at its ends. */
export type TrackValue = { capacity: number; marked: number };
export type TracksState = Record<string, TrackValue>;

export type TrackRow = { key: string; label: string };

export type TracksConfig = {
  rows: TrackRow[];
  /** The most boxes one track can carry; the row wraps past it. */
  capacity: number;
  load: () => Promise<{ version: number; tracks: TracksState }>;
  save: (tracks: TracksState) => Promise<unknown>;
};

export function TracksPanel({
  config,
  documentKey,
  canManage,
  editable,
  selected,
  onFocus,
  onSelect,
  onLeave,
}: {
  config: TracksConfig;
  documentKey: unknown[];
  /** The marks are play state: whoever may write the sheet marks them. */
  canManage: boolean;
  /** The capacities belong to the sheet's design: only in edit mode. */
  editable: boolean;
  selected: boolean;
  onFocus: (element: HTMLElement | null) => void;
  onSelect: () => void;
  onLeave: (direction: -1 | 1) => void;
}) {
  const queryKey = [...documentKey, "tracks"];
  const tracks = useQuery({ queryKey, queryFn: config.load });

  const [state, setState] = useState<TracksState | null>(null);
  const [row, setRow] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const write = useRef(0);

  useEffect(() => {
    if (tracks.data) setState(tracks.data.tracks);
  }, [tracks.data]);

  if (tracks.isError) throw tracks.error;
  if (!state) return null;

  const hasContent = config.rows.some((entry) => (state[entry.key]?.capacity ?? 0) > 0);
  if (!hasContent && !editable) return null;

  const commit = async (next: TracksState) => {
    const sequence = ++write.current;
    setState(next);
    setError(null);
    try {
      await config.save(next);
    } catch (cause) {
      if (sequence === write.current) {
        setError(cause instanceof Error ? cause.message : "Errore inatteso");
        setState(tracks.data?.tracks ?? next);
      }
    }
  };

  const setMarked = (key: string, marked: number) => {
    const track = state[key];
    void commit({
      ...state,
      [key]: { ...track, marked: Math.max(0, Math.min(marked, track.capacity)) },
    });
  };

  const adjust = (key: string, delta: number) => {
    const track = state[key];
    const capacity = Math.max(0, Math.min(track.capacity + delta, config.capacity));
    void commit({
      ...state,
      [key]: { capacity, marked: Math.min(track.marked, capacity) },
    });
  };

  const current = config.rows[Math.min(row, config.rows.length - 1)];

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!canManage || !selected) return;
    const track = state[current.key];
    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (event.shiftKey) {
        if (editable) adjust(current.key, 1);
      } else {
        setMarked(current.key, Math.min(track.marked + 1, track.capacity));
      }
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (event.shiftKey) {
        if (editable) adjust(current.key, -1);
      } else {
        setMarked(current.key, Math.max(track.marked - 1, 0));
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (row < config.rows.length - 1) setRow(row + 1);
      else onLeave(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (row > 0) setRow(row - 1);
      else onLeave(-1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      setMarked(current.key, Math.min(track.marked + 1, track.capacity));
    } else if (event.key === "Escape") {
      event.preventDefault();
      onSelect();
    }
  };

  return (
    <div
      className={`tracksCard ${selected ? "tracksCardSelected" : ""}`}
      data-testid="document-tracks"
      tabIndex={-1}
      ref={onFocus}
      onPointerDown={canManage ? onSelect : undefined}
      onKeyDown={onKeyDown}
    >
      <span className="tracksTitle">Tracciati</span>
      {config.rows.map((entry, index) => {
        const track = state[entry.key] ?? { capacity: 0, marked: 0 };
        return (
          <div
            className="tracksRow"
            key={entry.key}
            data-focused={selected && index === Math.min(row, config.rows.length - 1) ? "true" : undefined}
          >
            <div className="tracksMarks">
              {Array.from({ length: track.capacity }, (_, mark) => {
                const filled = mark < track.marked;
                return (
                  <button
                    key={mark}
                    type="button"
                    className="tracksMark"
                    data-filled={filled ? "true" : undefined}
                    aria-label={`${entry.label} ${mark + 1}`}
                    aria-pressed={filled}
                    tabIndex={-1}
                    disabled={!canManage}
                    onClick={() => setMarked(entry.key, filled ? mark : mark + 1)}
                  />
                );
              })}
            </div>
            {/* The stepper keeps its place at the right edge: growing the track
                must not move the control away from the pointer. */}
            <div className="tracksStepper">
              {editable ? (
                <>
                  <button
                    type="button"
                    aria-label={`Togli un segno a ${entry.label}`}
                    tabIndex={-1}
                    disabled={track.capacity === 0}
                    onClick={() => adjust(entry.key, -1)}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    aria-label={`Aggiungi un segno a ${entry.label}`}
                    tabIndex={-1}
                    disabled={track.capacity >= config.capacity}
                    onClick={() => adjust(entry.key, +1)}
                  >
                    +
                  </button>
                </>
              ) : null}
            </div>
            <span className="tracksLabel">
              {entry.label}
              {canManage ? (
                <span className="tracksCount">
                  {track.marked}/{track.capacity}
                </span>
              ) : null}
            </span>
          </div>
        );
      })}
      {error ? (
        <p className="emptyStateDescription" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
