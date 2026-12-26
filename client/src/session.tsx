import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { User } from "./types";

export type Session = { token: string; user: User };

const KEY = "foolscap-session";

// sessionStorage belongs to one tab, so two tabs can be two different people.
// That makes sharing easy to try, and signs out when the tab closes.
export function readSession(): Session | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

type SessionContext = {
  session: Session | null;
  signIn: (session: Session) => void;
  signOut: () => void;
};

const Context = createContext<SessionContext | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(readSession);
  const value = useMemo(
    () => ({
      session,
      signIn(next: Session) {
        sessionStorage.setItem(KEY, JSON.stringify(next));
        setSession(next);
      },
      signOut() {
        sessionStorage.removeItem(KEY);
        setSession(null);
      },
    }),
    [session],
  );
  return <Context value={value}>{children}</Context>;
}

export function useSession(): SessionContext {
  const value = useContext(Context);
  if (!value) throw new Error("useSession needs a SessionProvider above it.");
  return value;
}
