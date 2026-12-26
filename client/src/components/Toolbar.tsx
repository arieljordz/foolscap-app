import { useEditorState, type Editor } from "@tiptap/react";
import type { ReactNode } from "react";

const icon = (path: string) => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
    <path d={path} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ICONS = {
  bullets: icon("M8 5h9M8 10h9M8 15h9M3.5 5h.01M3.5 10h.01M3.5 15h.01"),
  numbers: icon("M9 5h8M9 10h8M9 15h8M3 3.5l1.2-.7v4M2.8 12.3c.5-1 2.3-.8 2 .4-.2.8-2 1.6-2 2.8h2.2"),
  quote: icon("M4 4v12M8 6h9M8 10h9M8 14h6"),
  undo: icon("M7 4L3.5 7.5 7 11M4 7.5h7.5a4.25 4.25 0 010 8.5H8"),
  redo: icon("M13 4l3.5 3.5L13 11M16 7.5H8.500a4.250 4.250 0 000 8.500H12"),
};

export function Toolbar({ editor }: { editor: Editor }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      heading: [1, 2, 3].find((level) => e.isActive("heading", { level })) ?? 0,
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      bullets: e.isActive("bulletList"),
      numbers: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <select
        aria-label="Text style"
        value={active.heading}
        onChange={(event) => {
          const level = Number(event.target.value);
          if (level === 0) chain().setParagraph().run();
          else chain().setHeading({ level: level as 1 | 2 | 3 }).run();
        }}
      >
        <option value={0}>Normal text</option>
        <option value={1}>Heading 1</option>
        <option value={2}>Heading 2</option>
        <option value={3}>Heading 3</option>
      </select>
      <Tool label="Bold" keys="Ctrl+B" on={active.bold} run={() => chain().toggleBold().run()}>
        <b>B</b>
      </Tool>
      <Tool label="Italic" keys="Ctrl+I" on={active.italic} run={() => chain().toggleItalic().run()}>
        <i>I</i>
      </Tool>
      <Tool label="Underline" keys="Ctrl+U" on={active.underline} run={() => chain().toggleUnderline().run()}>
        <u>U</u>
      </Tool>
      <span className="gap" />
      <Tool label="Bulleted list" on={active.bullets} run={() => chain().toggleBulletList().run()}>
        {ICONS.bullets}
      </Tool>
      <Tool label="Numbered list" on={active.numbers} run={() => chain().toggleOrderedList().run()}>
        {ICONS.numbers}
      </Tool>
      <Tool label="Quote" on={active.quote} run={() => chain().toggleBlockquote().run()}>
        {ICONS.quote}
      </Tool>
      <span className="gap" />
      <Tool label="Undo" keys="Ctrl+Z" disabled={!active.canUndo} run={() => chain().undo().run()}>
        {ICONS.undo}
      </Tool>
      <Tool label="Redo" keys="Ctrl+Y" disabled={!active.canRedo} run={() => chain().redo().run()}>
        {ICONS.redo}
      </Tool>
    </div>
  );
}

function Tool({
  label,
  keys,
  on,
  run,
  disabled,
  children,
}: {
  label: string;
  keys?: string;
  on?: boolean;
  run: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      title={keys ? `${label} (${keys})` : label}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} // keep the text selection
      onClick={run}
    >
      {children}
    </button>
  );
}
