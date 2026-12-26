import { useCallback, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router";
import { api, messageOf } from "../api";
import { Loading, LoadError, SheetPage } from "../components/PageStatus";
import { usePageTitle } from "../hooks/usePageTitle";
import { useSession, type Session } from "../session";
import type { User } from "../types";

export function LoginPage() {
  usePageTitle("Sign in");
  const { session, signIn } = useSession();
  const location = useLocation();
  const [users, setUsers] = useState<User[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoadError("");
    try {
      setUsers((await api<{ users: User[] }>("/auth/users")).users);
    } catch (e) {
      setLoadError(messageOf(e));
    }
  }, []);

  useEffect(() => void load(), [load]);

  async function choose(userId: string) {
    setBusy(true);
    setError("");
    try {
      signIn(await api<Session>("/auth/login", "POST", { userId }));
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  }

  // Return to the page that asked for sign-in, such as a document link.
  if (session) return <Navigate to={location.state?.from ?? "/"} replace />;

  return (
    <SheetPage>
      <h1>Foolscap</h1>
      <p>Write documents and share them with your team.</p>
      <h2>Choose a demo account</h2>
      {loadError ? (
        <LoadError message={loadError} onRetry={load} />
      ) : !users ? (
        <Loading />
      ) : (
        <ul className="accounts">
          {users.map((user) => (
            <li key={user.id}>
              <button disabled={busy} onClick={() => choose(user.id)}>
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="notice error" role="alert">{error}</p>}
      <p className="hint">
        No password needed. To see sharing from both sides, open a second tab and sign in as
        someone else.
      </p>
    </SheetPage>
  );
}
