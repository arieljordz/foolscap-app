import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router";
import { api, messageOf, RequestError } from "../api";
import { Dialog } from "../components/Dialog";
import { LocalDate } from "../components/LocalDate";
import { Loading, LoadError } from "../components/PageStatus";
import { useOnFocus } from "../hooks/useOnFocus";
import { usePageTitle } from "../hooks/usePageTitle";
import { IMPORT_EXTENSIONS, MAX_UPLOAD_BYTES } from "../limits";
import { useSession } from "../session";
import type { DocumentSummary } from "../types";

export function DocumentsPage() {
  usePageTitle();
  const { session, signOut } = useSession();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState<"" | "create" | "import" | "delete">("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<DocumentSummary | null>(null);

  const load = useCallback(async () => {
    try {
      setDocuments((await api<{ documents: DocumentSummary[] }>("/documents")).documents);
      setLoadError("");
    } catch (e) {
      if (e instanceof RequestError && e.status === 401) signOut();
      else setLoadError(messageOf(e));
    }
  }, [signOut]);

  useEffect(() => void load(), [load]);
  // Pick up documents shared, renamed or removed while this window was away.
  useOnFocus(load);

  async function run(kind: typeof busy, work: () => Promise<void>) {
    setBusy(kind);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy("");
  }

  const create = () =>
    run("create", async () => {
      const { id } = await api<{ id: string }>("/documents", "POST", {});
      navigate(`/d/${id}`);
    });

  const importFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (!file) return;
    void run("import", async () => {
      if (file.size > MAX_UPLOAD_BYTES) throw new Error("That file is larger than 2 MB.");
      const form = new FormData();
      form.set("file", file);
      const { id } = await api<{ id: string }>("/documents/import", "POST", form);
      navigate(`/d/${id}`);
    });
  };

  const remove = (id: string) =>
    run("delete", async () => {
      setDeleting(null);
      await api(`/documents/${id}`, "DELETE");
      await load();
    });

  const owned = documents?.filter((d) => d.role === "owner") ?? [];
  const shared = documents?.filter((d) => d.role !== "owner") ?? [];

  return (
    <div className="home">
      <header className="home-bar">
        <span className="wordmark">Foolscap</span>
        <span className="account">
          {session?.user.name}
          <button className="link" onClick={signOut}>
            Switch account
          </button>
        </span>
      </header>

      <main>
        <div className="actions">
          <button className="button primary" onClick={create} disabled={busy !== ""}>
            {busy === "create" ? "Creating…" : "New document"}
          </button>
          <button
            className="button"
            onClick={() => fileInput.current?.click()}
            disabled={busy !== ""}
            aria-describedby="import-hint"
          >
            {busy === "import" ? "Importing…" : "Import a file"}
          </button>
          <input
            ref={fileInput}
            type="file"
            hidden
            aria-label="File to import"
            accept={IMPORT_EXTENSIONS.join(",")}
            onChange={importFile}
          />
          <span id="import-hint" className="hint">
            Import .txt, .md or .docx files up to 2 MB. Text and formatting come across; images
            don't.
          </span>
        </div>
        {error && <p className="notice error" role="alert">{error}</p>}
        {loadError && <LoadError message={loadError} onRetry={load} />}
        {!documents && !loadError && <Loading />}

        {documents && (
          <>
            <section className="sheet owned" aria-labelledby="owned-heading">
              <h1 id="owned-heading">Your documents</h1>
              {owned.length === 0 ? (
                <p className="empty">Nothing here yet. Start a new document or import a file.</p>
              ) : (
                <ul>
                  {owned.map((d) => (
                    <Row key={d.id} document={d} onDelete={() => setDeleting(d)} disabled={busy !== ""} />
                  ))}
                </ul>
              )}
            </section>

            <section className="sheet shared" aria-labelledby="shared-heading">
              <h1 id="shared-heading">Shared with you</h1>
              {shared.length === 0 ? (
                <p className="empty">When someone shares a document with you, it appears here.</p>
              ) : (
                <ul>
                  {shared.map((d) => (
                    <Row key={d.id} document={d} />
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>

      {deleting && (
        <Dialog title={`Delete "${deleting.title}"?`} onClose={() => setDeleting(null)}>
          <p>
            {deleting.collaboratorCount > 0
              ? "Everyone it's shared with will lose it too. This can't be undone."
              : "This can't be undone."}
          </p>
          <div className="dialog-actions">
            <button className="button" onClick={() => setDeleting(null)}>
              Keep it
            </button>
            <button className="button danger" onClick={() => remove(deleting.id)}>
              Delete document
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

function Row({
  document,
  onDelete,
  disabled,
}: {
  document: DocumentSummary;
  onDelete?: () => void;
  disabled?: boolean;
}) {
  const { role, owner, collaboratorCount: count } = document;
  const access =
    role === "owner"
      ? count === 0
        ? "Only you"
        : `Shared with ${count} ${count === 1 ? "person" : "people"}`
      : `From ${owner.name}, ${role === "editor" ? "you can edit" : "view only"}`;
  return (
    <li className="row">
      <LocalDate iso={document.updatedAt} />
      <div className="row-text">
        <Link to={`/d/${document.id}`}>{document.title}</Link>
        <p>{document.excerpt || "Empty document"}</p>
      </div>
      <span className="access">{access}</span>
      {onDelete && (
        <button
          className="link"
          onClick={onDelete}
          disabled={disabled}
          aria-label={`Delete ${document.title}`}
        >
          Delete
        </button>
      )}
    </li>
  );
}
