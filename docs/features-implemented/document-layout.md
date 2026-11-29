# Document layout

Every content detail page — Character, NPC, Place, Story, Session, Page — lays
its document and its citations out the same way, so the six pages share one
reflow contract and one spacing contract.

## What it does

- The page is two movements in one grid: the **identity column** on the left
  (the 4:5 portrait and, where the kind has them, the play tracks under it) and
  the **text** on the right — name, title and the whole body. The prose takes
  the entire text column. There is no summary field: a document says what it is
  in its body.
- **Citations** close the page: the documents that reference this one are a row
  of cards under both columns, each carrying the kind it comes from and the
  tint of the item. No citations, no rule.
- The two columns reflow to one when the document column can no longer hold a
  15rem portrait and a readable text column. On a phone the portrait keeps a
  plate's size (13rem) instead of taking the width, and the tracks card follows
  it at the same width.
- A kind without an identity image (Session, Story, Page) renders no identity
  column and the text takes the whole width.

## How it is built

- `DocumentPage` (`legacy/frontend-spa/src/components/editorial/document.tsx`)
  renders `.documentSized` → `.documentLayout` → `.documentFaceColumn` +
  `.documentId`, then `<Links>`.
- `.documentSized` is the named inline-size container (`document-column`) the
  reflow query measures; the thresholds are in rem, so they follow the reader's
  default text size.
- The rules live in `legacy/frontend-spa/src/styles/editorial.css`: the layout,
  the face box (`.documentFace`, the printed 4:5), the identity column, the
  tracks card, and the citations row.
- The portrait is a button that opens the image panel; at rest it is a picture.

## Used by

`pages/characters/CharacterDetailPage`, `pages/npcs/NpcDetailPage`,
`pages/places/PlaceDetailPage`, `pages/sessions`, `pages/stories`,
`pages/pages` — all through `DocumentPage`.

## Limits

- The portrait is always square-cropped to 4:5; an uploaded image is not
  letterboxed.
- The citations row is a flat list of cards: it does not group by kind once
  there are many, and it does not paginate.
