import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

/** The play tracks, as the manual prints them: a framed card with the boxes
 * left and the track name right. Characters show three rows (Ferite, Fatica,
 * Consumo), NPC four (Fatica, Ferite, Usura, Morale); the panel itself does
 * not know which, it renders the rows it is given, so the two sheets share one
 * control and differ only in data and rights.
 *
 * The client is the only writer of its own reads, so saves are ordered by
 * arrival: a response that belongs to an older edit never overwrites a newer
 * one (last write wins). */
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
}: {
  config: TracksConfig;
  documentKey: unknown[];
  /** The marks are play state: whoever may write the sheet marks them. */
  canManage: boolean;
  /** The capacities belong to the sheet's design: only in edit mode. */
  editable: boolean;
}) {
  const queryKey = [...documentKey, "tracks"];
  const tracks = useQuery({ queryKey, queryFn: config.load });

  const [state, setState] = useState<TracksState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const write = useRef(0);

  useEffect(() => {
    if (tracks.data) setState(tracks.data.tracks);
  }, [tracks.data]);

  if (tracks.isError) throw tracks.error;
  if (!state) return null;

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

  return (
    <div className="tracksCard" data-testid="document-tracks">
      {config.rows.map((row) => {
        const track = state[row.key] ?? { capacity: 0, marked: 0 };
        const empty = track.capacity === 0;
        return (
          <div className="tracksRow" key={row.key}>
            <div className="tracksMarks">
              {Array.from({ length: track.capacity }, (_, index) => {
                const filled = index < track.marked;
                return (
                  <button
                    key={index}
                    type="button"
                    className="tracksMark"
                    data-filled={filled ? "true" : undefined}
                    aria-label={`${row.label} ${index + 1}`}
                    aria-pressed={filled}
                    disabled={!canManage}
                    onClick={() => setMarked(row.key, filled ? index : index + 1)}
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
                    aria-label={`Togli un segno a ${row.label}`}
                    disabled={empty}
                    onClick={() => adjust(row.key, -1)}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    aria-label={`Aggiungi un segno a ${row.label}`}
                    disabled={track.capacity >= config.capacity}
                    onClick={() => adjust(row.key, +1)}
                  >
                    +
                  </button>
                </>
              ) : null}
            </div>
            <span className="tracksLabel">
              {row.label}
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
