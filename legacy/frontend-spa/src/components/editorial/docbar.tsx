import type React from "react";
import {
  EllipsisVertical,
  FileCheck2,
  FileX2,
  Keyboard,
  Link2,
  Pencil,
  Trash2,
} from "lucide-react";
import { IconButton } from "../ui/icon-button";
import { Menu, MenuItem } from "../ui/menu";
import { Pill } from "../ui/pill";
import { PublicationStatus } from "./publication-status";
import { shortcutFor } from "../../lib/shortcuts";

/** The document bar: facts on the left, commands on the right, never mixed.
 * The pencil toggles editing (the page is readonly at rest, every change
 * autosaves) and, while the mode is on, the status region says so. Publication
 * is a command, not a lock; the destructive actions stay behind the labelled
 * menu, "Scorciatoie" first and the destructive item last, behind its confirm
 * bar. Every command prints its key, so the bar teaches the keyboard. */
export function Docbar({
  eyebrow,
  isDraft,
  canManage,
  ownerLabel,
  badge,
  editMode,
  onEditToggle,
  onPublishToggle,
  onCopyLink,
  onShortcuts,
  onCancelDraft,
  onDelete,
  extraCommand,
}: {
  eyebrow: string;
  isDraft: boolean;
  canManage: boolean;
  ownerLabel?: string | null;
  badge?: string | null;
  editMode?: boolean;
  onEditToggle?: () => Promise<void> | void;
  onPublishToggle: () => Promise<void>;
  onCopyLink: () => void;
  onShortcuts: () => void;
  onCancelDraft: () => Promise<void>;
  onDelete: () => Promise<void>;
  extraCommand?: React.ReactNode;
}) {
  return (
    <div className="docbar" data-editing={editMode ? "true" : undefined}>
      <div className="docbarStatus">
        <span className="eyebrow">{eyebrow}</span>
        <PublicationStatus isDraft={isDraft} />
        {ownerLabel ? <Pill variant="plain">{ownerLabel}</Pill> : null}
        {badge ? <Pill variant="forest">{badge}</Pill> : null}
        {editMode ? (
          <span className="editStamp" data-testid="edit-stamp">
            Modifica attiva
          </span>
        ) : null}
      </div>
      {canManage ? (
        <div className="docbarCommands">
          <IconButton
            icon={<Pencil />}
            label={editMode ? "Fine modifica (E)" : "Modifica (E)"}
            variant="primary"
            selected={editMode}
            data-testid="document-edit"
            onClick={onEditToggle}
          />
          <IconButton
            icon={isDraft ? <FileCheck2 /> : <FileX2 />}
            label={isDraft ? "Pubblica (P)" : "Riporta a bozza (P)"}
            variant="secondary"
            data-testid="document-publish"
            onClick={onPublishToggle}
          />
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
            <MenuItem
              icon={<Keyboard size={18} />}
              label="Scorciatoie"
              shortcut={shortcutFor("sheet")}
              data-testid="docbar-shortcuts"
              onSelect={onShortcuts}
            />
            <MenuItem
              icon={<Link2 size={18} />}
              label="Copia link"
              shortcut={shortcutFor("link")}
              data-testid="docbar-copy-link"
              onSelect={onCopyLink}
            />
            {isDraft ? (
              <MenuItem
                icon={<Trash2 size={18} />}
                label="Annulla bozza"
                shortcut={shortcutFor("delete")}
                danger
                data-testid="document-cancel-draft"
                onSelect={onCancelDraft}
              />
            ) : (
              <MenuItem
                icon={<Trash2 size={18} />}
                label="Elimina"
                shortcut={shortcutFor("delete")}
                danger
                data-testid="document-delete"
                onSelect={onDelete}
              />
            )}
          </Menu>
        </div>
      ) : null}
    </div>
  );
}
