# Image history

Worlds, characters, NPCs and places keep immutable uploaded-image revisions while preserving their existing current-image URL.

## What it does

- Clicking the identity image opens the panel over the page: the preview and the
  upload on the left, the emoji set (or the twelve shapes of a place) and the
  tint strip on the right. A file dropped on the face — at rest or in the panel —
  is uploaded the same way; while a file is over the face, the frame turns to
  the accent colour.
- The `X` on the corner of an uploaded image drops it and returns the document
  to its emoji and tint. The revisions stay in the history, so the image is one
  click away from coming back.
- Every upload becomes a history revision and moves the owner's `image_file_id` current pointer. Previous revisions remain readable and can be restored.
- The history dialog lists thumbnails, original filenames, timestamps, uploader names and current state. Authorized users can restore or delete a revision, or clear the current pointer.
- Deleting a non-current revision removes its database file row and stored object. Deleting the current revision requires a same-owner replacement or `clear=true`; clearing `/current` retains all history.
- Deleting an entity purges all its revision objects. Deleting a world purges all revision objects in that world.

## How it is built

- Upload creates `FileModel` and `ImageRevisionModel` in the same database transaction, then updates the owner pointer. The shared API is `/api/worlds/{world_id}/images/{owner_kind}/{owner_id}/revisions` for `world`, `character`, `npc` and `place`.
- `GET /` lists newest first, `GET /{revision_id}/content` serves historical bytes with `nosniff`, `POST /{revision_id}/restore` restores, and DELETE routes remove or clear.
- `editorial.ImageEditor` supplies the picker, drag-and-drop surface and an
  accessible history dialog built on `common.Dialog`. Restore, delete-revision
  and remove-current-image each open the shared confirm dialog with their own
  copy; a failed request keeps it open and shows an adjacent live error instead
  of a native `window.confirm`. Character, NPC and place symbol/shape and tint
  controls PATCH the typed document API with `expected_version`. Mutations update
  the media and the revision list in place — no page reload (see
  [live-image-editor.md](live-image-editor.md)).
- The migration backfills each existing current image as its owner's first revision. Its downgrade removes history metadata while retaining current pointers and files.

## Notes and limits

- Uploads accept PNG, JPEG, GIF and WebP magic and at most 10 MiB of streamed bytes; filenames are sanitized.
- Reads follow normal content visibility. Mutations follow each feature's normal image-management permissions and reject revisions from another owner or world.
- Read-only and locked documents show only the image or generated fallback.
- The history command sits in a command row under the picture on character, NPC
  and place pages, and in the `Copertina` heading on World Settings, so it never
  covers the picture. The world cover preview uses the world list proportion
  (16 / 7); document faces keep the vertical 4 / 5.
- Filesystem and database transactions cannot be fully atomic on local storage. Failed uploads discard the new object when possible, and cleanup tolerates an already-missing object.
