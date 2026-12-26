import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { api, messageOf, RequestError } from "../api";
import { DocumentEditor } from "../components/DocumentEditor";
import { Loading, LoadError, SheetPage } from "../components/PageStatus";
import { useSession } from "../session";
import type { DocumentDetail, User } from "../types";

/** Loads a document, then hands it to the editor. */
export function DocumentPage() {
  const { id = "" } = useParams();
  // A new id gets a new editor, so no state leaks between documents.
  return <LoadedDocument key={id} id={id} />;
}

function LoadedDocument({ id }: { id: string }) {
  const { signOut } = useSession();
  const [loaded, setLoaded] = useState<{ document: DocumentDetail; users: User[] } | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [document, { users }] = await Promise.all([
        api<DocumentDetail>(`/documents/${encodeURIComponent(id)}`),
        api<{ users: User[] }>("/auth/users"),
      ]);
      setLoaded({ document, users });
    } catch (e) {
      const status = e instanceof RequestError ? e.status : 0;
      if (status === 401) signOut();
      else setError({ status, message: messageOf(e) });
    }
  }, [id, signOut]);

  useEffect(() => void load(), [load]);

  if (loaded) return <DocumentEditor initial={loaded.document} users={loaded.users} />;
  if (error?.status === 404) {
    return (
      <SheetPage>
        <h1>Document not found</h1>
        <p>It may have been deleted, or its owner hasn't shared it with this account.</p>
        <p>
          <Link to="/">Go to your documents</Link>
        </p>
      </SheetPage>
    );
  }
  return (
    <main className="home">
      {error ? <LoadError message={error.message} onRetry={load} /> : <Loading />}
    </main>
  );
}
