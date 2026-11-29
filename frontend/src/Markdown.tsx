import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { syntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { Decoration, EditorView, ViewPlugin, keymap, placeholder } from "@codemirror/view";
import type { DecorationSet, ViewUpdate } from "@codemirror/view";
import { useEffect, useRef } from "react";

const marks = new Set(["HeaderMark", "EmphasisMark", "CodeMark", "LinkMark"]);
const styles: Record<string, string> = {
  StrongEmphasis: "md-strong", Emphasis: "md-emphasis",
  InlineCode: "md-code", Link: "md-link",
};

function preview(view: EditorView): DecorationSet {
  const { state } = view;
  const active = state.selection.ranges.map(({ from, to }) => [
    state.doc.lineAt(from).number, state.doc.lineAt(to).number,
  ]);
  const ranges: ReturnType<Decoration["range"]>[] = [];
  const hide = Decoration.replace({});
  for (const bounds of view.visibleRanges) {
    syntaxTree(state).iterate({
      from: bounds.from, to: bounds.to,
      enter({ name, from, to, node }) {
        const line = state.doc.lineAt(from);
        if (state.doc.lineAt(to).number !== line.number ||
            active.some(([start, end]) => line.number >= start && line.number <= end)) return;
        const style = /^ATXHeading[1-6]$/.test(name) ? "md-heading" : styles[name];
        if (!style) return;
        const children = [];
        for (let child = node.firstChild; child; child = child.nextSibling) {
          if (marks.has(child.name)) children.push(child);
        }
        if (!children.length) return;
        const first = children[0];
        const last = children.at(-1)!;
        let start = first.to;
        let end = last.from;
        if (style === "md-heading") {
          if (state.sliceDoc(start, start + 1) === " ") start++;
          ranges.push(hide.range(first.from, start));
          end = children.length > 1 ? last.from : to;
          if (children.length > 1) ranges.push(hide.range(last.from, last.to));
        } else if (name === "Link") {
          const closing = children.find(child => state.sliceDoc(child.from, child.to) === "]");
          if (!closing) return;
          ranges.push(hide.range(first.from, first.to), hide.range(closing.from, to));
          end = closing.from;
        } else {
          for (const mark of children) ranges.push(hide.range(mark.from, mark.to));
        }
        if (start < end) ranges.push(Decoration.mark({ class: style }).range(start, end));
      },
    });
  }
  return Decoration.set(ranges, true);
}

const livePreview = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  constructor(view: EditorView) { this.decorations = preview(view); }
  update(update: ViewUpdate) {
    if (update.docChanged || update.selectionSet || update.viewportChanged ||
        syntaxTree(update.startState) !== syntaxTree(update.state)) this.decorations = preview(update.view);
  }
}, { decorations: plugin => plugin.decorations });

const activeLine = EditorView.decorations.compute(["selection", "doc"], state => {
  const start = state.doc.lineAt(state.selection.main.head).from;
  return Decoration.set([Decoration.line({ class: "md-active-line" }).range(start)]);
});

export default function Markdown({ onChange }: { onChange: (doc: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const view = new EditorView({
      parent: host.current!,
      state: EditorState.create({ extensions: [
        markdown(), livePreview, activeLine, EditorView.lineWrapping, history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        placeholder("Aggiungi una descrizione…"),
        EditorView.contentAttributes.of({ "aria-labelledby": "description-label", "aria-multiline": "true" }),
        EditorView.updateListener.of(update => {
          if (update.docChanged) onChange(update.state.doc.toString());
        }),
      ] }),
    });
    return () => view.destroy();
  }, [onChange]);
  return <div className="markdown" ref={host} />;
}
