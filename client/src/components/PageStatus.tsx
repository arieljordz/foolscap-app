import { useEffect, useState, type ReactNode } from "react";

const SLOW_MS = 4000;

/** Loading message. A free server sleeps when unused, so explain long waits. */
export function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <p className="loading" role="status">
      {slow ? "The server is waking up. This can take up to a minute." : "Loading…"}
    </p>
  );
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="notice error" role="alert">
      <p>{message}</p>
      <button className="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

/** A page with one sheet in the middle: sign-in and dead ends. */
export function SheetPage({ children }: { children: ReactNode }) {
  return <main className="login sheet">{children}</main>;
}
