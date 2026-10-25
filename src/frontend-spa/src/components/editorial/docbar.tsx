import type React from "react";
import { EllipsisVertical, List, Lock, LockOpen, Pencil, Trash2, Undo2, Upload } from "lucide-react";
import { IconButton } from "../ui/icon-button";
import { Menu, MenuItem } from "../ui/menu";
import { Pill } from "../ui/pill";
import { PublicationStatus } from "./publication-status";

/** The document bar: facts on the left, commands on the right, never mixed.
 * Destructive actions stay behind the labelled menu (the confirmation
 * dialogs are E4 scope; for now the menu item confirms with the styled
 * inline state). Ported from editorial/Docbar. */
export function Docbar({
  eyebrow,
  isDraft,
  locked,
  canManage,
  ownerLabel,
  badge,
  onLockToggle,
  onPublishToggle,
  onCancelDraft,
  onDelete,
  extraCommand,
}: {
  eyebrow: string;
  isDraft: boolean;
  locked: boolean;
  canManage: boolean;
  ownerLabel?: string | null;
  badge?: string | null;
  onLockToggle: () => Promise<void>;
  onPublishToggle: () => Promise<void>;
  onCancelDraft: () => Promise<void>;
  onDelete: () => Promise<void>;
  /** The caller's document-specific command slot, after the shared commands. */
  extraCommand?: React.ReactNode;
}) {
  return (
    <div className="docbar">
      <div className="docbarStatus">
        <span className="eyebrow">{eyebrow}</span>
        <PublicationStatus isDraft={isDraft} />
        {ownerLabel ? <Pill variant="plain">{ownerLabel}</Pill> : null}
        {badge ? <Pill variant="forest">{badge}</Pill> : null}
      </div>
      {canManage ? (
        <div className="docbarCommands">
          <IconButton
            icon={<Pencil />}
            label="Modifica"
            variant="primary"
            data-testid="document-edit"
          />
          <IconButton
            icon={locked ? <Lock /> : <LockOpen />}
            label={locked ? "Sblocca" : "Blocca"}
            variant="secondary"
            data-testid="document-lock"
            onClick={onLockToggle}
          />
          <IconButton
            icon={isDraft ? <Upload /> : <Undo2 />}
            label={isDraft ? "Pubblica" : "Riporta a bozza"}
            variant="secondary"
            data-testid="document-publication"
            onClick={onPublishToggle}
          />
          {extraCommand ?? null}
          {extraCommand ?? null}
        <Menu
            variant="rail"
            trigger={
              <IconButton
                icon={<EllipsisVertical />}
                label="Altre azioni"
                variant="secondary"
                data-testid="docbar-more"
              />
            }
          >
            {isDraft ? (
              <MenuItem
                icon={<Trash2 size={18} />}
                label="Annulla bozza"
                danger
                data-testid="document-cancel-draft"
                onSelect={onCancelDraft}
              />
            ) : (
              <MenuItem
                icon={<Trash2 size={18} />}
                label="Elimina"
                danger
                data-testid="document-delete"
                onSelect={onDelete}
              />
            )}
            <MenuItem icon={<List size={18} />} label="Scorciatoie" onSelect={() => {}} />
          </Menu>
        </div>
      ) : null}
    </div>
  );
}
