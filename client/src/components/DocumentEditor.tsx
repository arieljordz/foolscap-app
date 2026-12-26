import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { api, messageOf, RequestError } from "../api";
import { useAutosave, type SaveState } from "../hooks/useAutosave";
import { useOnFocus } from "../hooks/useOnFocus";
import { usePageTitle } from "../hooks/usePageTitle";
import { MAX_TITLE_LENGTH } from "../limits";
import type { DocumentDetail, User } from "../types";
import { ShareDialog } from "./ShareDialog";
import { Toolbar } from "./Toolbar";

export function DocumentEditor({ initial, users }: { initial: DocumentDetail; users: User[] }) {
  const navigate = useNavigate();
  const [doc, setDoc] = useState(initial);
  const [title, setTitle] = useState(initial.title);
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);
  const { state, queue, flush, resetTo, hasUnsaved, currentVersion } = useAutosave(
    initial.id,
    initial.version,
  );
  const canEdit = doc.role !== "viewer" && state.kind !== "stopped";

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: initial.role === "viewer" },
        // Adds an empty last paragraph on the first click, which would count as
        // an edit: a needless save, or a false conflict with a co-editor.
        trailingNode: false,
      }),
    ],
    content: initial.content,
    editable: initial.role !== "viewer",
    editorProps: { attributes: { "aria-label": "Document content", class: "prose" } },
    onUpdate: ({ editor: e }) => {
      if (e.isEditable) queue(e.getHTML());
    },
  });

  useEffect(() => {
    editor?.setEditable(canEdit, false);
  }, [editor, canEdit]);

  usePageTitle(doc.title);

  /** Fetches the server's copy. Never replaces unsaved typing unless `discard`. */
  const loadLatest = useCallback(
    async (discard = false) => {
      if (!editor || (hasUnsaved() && !discard)) return;
      try {
        const latest = await api<DocumentDetail>(`/documents/${initial.id}`);
        if (hasUnsaved() && !discard) return; // typing started during the request
        if (latest.version !== currentVersion() || discard) {
          editor.commands.setContent(latest.content, { emitUpdate: false });
          resetTo(latest.version);
        }
        setDoc((previous) => {
          setTitle((typed) => (typed === previous.title ? latest.title : typed));
          return latest;
        });
        setError("");
      } catch (e) {
        // A background refresh can fail quietly unless access has gone.
        if (discard || (e instanceof RequestError && [401, 404].includes(e.status))) {
          setError(messageOf(e));
        }
      }
    },
    [editor, initial.id, hasUnsaved, currentVersion, resetTo],
  );

  // There is no live co-editing, so catch up whenever the user comes back.
  useOnFocus(useCallback(() => void loadLatest(), [loadLatest]));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void flush();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flush]);

  async function rename() {
    if (title === doc.title) return;
    try {
      const saved = await api<{ title: string }>(`/documents/${doc.id}`, "PATCH", { title });
      setTitle(saved.title);
      setDoc((d) => ({ ...d, title: saved.title }));
      setError("");
    } catch (e) {
      setError(`The new title wasn't saved. ${messageOf(e)}`);
    }
  }

  async function saveCopy() {
    if (!editor) return;
    try {
      const copy = await api<{ id: string }>("/documents", "POST", {
        title: `${doc.title} (my copy)`.slice(-MAX_TITLE_LENGTH),
        content: editor.getHTML(),
      });
      resetTo(currentVersion()); // the work is safe in the copy
      navigate(`/d/${copy.id}`);
    } catch (e) {
      setError(messageOf(e));
    }
  }

  async function goBack() {
    await flush();
    if (hasUnsaved() && state.kind !== "stopped") return; // the banner explains why
    navigate("/");
  }

  return (
    <div className={`editor-page ${doc.role === "owner" ? "owned" : "shared"}`}>
      <header className="editor-bar">
        <button className="link" onClick={goBack}>
          All documents
        </button>
        <input
          className="title"
          aria-label="Document title"
          value={title}
          maxLength={MAX_TITLE_LENGTH}
          readOnly={!canEdit}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={rename}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <span className="ownership">
          {doc.role === "owner"
            ? "Yours"
            : `From ${doc.owner.name}${doc.role === "viewer" ? ", view only" : ""}`}
        </span>
        {canEdit && (
          <span className="save-state" role="status">
            {SAVE_LABEL[state.kind]}
          </span>
        )}
        <button
          className={`button ${doc.role === "owner" ? "primary" : ""}`}
          onClick={() => setSharing(true)}
        >
          {doc.role === "owner" ? "Share" : "Who has access"}
        </button>
      </header>

      {canEdit && editor && <Toolbar editor={editor} />}

      <div className="banners">
        {error && <p className="notice error" role="alert">{error}</p>}
        {state.kind === "conflict" && (
          <div className="notice error" role="alert">
            <p>
              Someone else changed this document while you were editing, so your latest changes
              aren't saved.
            </p>
            <button className="button" onClick={saveCopy}>
              Save mine as a copy
            </button>
            <button className="button" onClick={() => loadLatest(true)}>
              Discard mine and load theirs
            </button>
          </div>
        )}
        {state.kind === "retrying" && (
          <div className="notice error" role="alert">
            <p>Your latest changes aren't saved. {state.message}</p>
            <button className="button" onClick={() => flush()}>
              Save again
            </button>
          </div>
        )}
        {state.kind === "stopped" && (
          <div className="notice error" role="alert">
            <p>Your latest changes can't be saved. {state.message}</p>
            <button className="button" onClick={saveCopy}>
              Save mine as a copy
            </button>
          </div>
        )}
      </div>

      <main className="page sheet">
        <EditorContent editor={editor} />
      </main>

      {sharing && (
        <ShareDialog
          document={doc}
          users={users}
          onChange={(collaborators) => setDoc((d) => ({ ...d, collaborators }))}
          onClose={() => setSharing(false)}
        />
      )}
    </div>
  );
}

const SAVE_LABEL: Record<SaveState["kind"], string> = {
  saved: "Saved",
  unsaved: "Unsaved changes",
  saving: "Saving…",
  retrying: "Not saved",
  conflict: "Not saved",
  stopped: "Not saved",
};
