import type React from "react";
import {
  EllipsisVertical,
  FileCheck2,
  FileX2,
  List,
  Pencil,
  Trash2,
} from "lucide-react";
import { IconButton } from "../ui/icon-button";
import { Menu, MenuItem } from "../ui/menu";
import { Pill } from "../ui/pill";
import { PublicationStatus } from "./publication-status";

/** The document bar: facts on the left, commands on the right, never mixed.
 * The pencil toggles editing (the page is readonly at rest, every change
 * autosaves); publication is a command, not a lock; the destructive actions
 * stay behind the labelled menu, "Scorciatoie" first and the destructive item
 * last, behind its confirm bar. Ported from editorial/Docbar. */
export function Docbar({
  eyebrow,
  isDraft,
  canManage,
  ownerLabel,
  badge,
  editMode,
  onEditToggle,
  onPublishToggle,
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
  onCancelDraft: () => Promise<void>;
  onDelete: () => Promise<void>;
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
            label={editMode ? "Fine modifica" : "Modifica"}
            variant="primary"
            selected={editMode}
            data-testid="document-edit"
            onClick={onEditToggle}
          />
          <IconButton
            icon={isDraft ? <FileCheck2 /> : <FileX2 />}
            label={isDraft ? "Pubblica" : "Riporta a bozza"}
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
            <MenuItem icon={<List size={18} />} label="Scorciatoie" onSelect={() => {}} />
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
          </Menu>
        </div>
      ) : null}
    </div>
  );
}
