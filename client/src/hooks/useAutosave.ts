import { useCallback, useEffect, useRef, useState } from "react";
import { api, messageOf, RequestError } from "../api";

const DELAY_MS = 800;
const RETRY_MS = 5000;

export type SaveState =
  | { kind: "saved" }
  | { kind: "unsaved" }
  | { kind: "saving" }
  | { kind: "retrying"; message: string }
  | { kind: "conflict" }
  | { kind: "stopped"; message: string };

/**
 * Saves content shortly after typing pauses, one request at a time.
 *
 * `pending` holds HTML the server hasn't accepted yet. It is only cleared by a
 * successful save, so a failed request never loses work.
 */
export function useAutosave(documentId: string, initialVersion: number) {
  const [state, setState] = useState<SaveState>({ kind: "saved" });
  const version = useRef(initialVersion);
  const pending = useRef<string | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);
  const halted = useRef(false); // conflict or lost access: wait for the user
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = useCallback(async (): Promise<void> => {
    clearTimeout(timer.current);
    while (inFlight.current) await inFlight.current;
    if (pending.current === null || halted.current) return;

    const content = pending.current;
    setState({ kind: "saving" });
    inFlight.current = (async () => {
      try {
        const saved = await api<{ version: number }>(`/documents/${documentId}`, "PATCH", {
          content,
          baseVersion: version.current,
        });
        version.current = saved.version;
        if (pending.current === content) {
          pending.current = null;
          setState({ kind: "saved" });
        } else {
          setState({ kind: "unsaved" }); // typed more meanwhile; a timer is running
        }
      } catch (error) {
        const status = error instanceof RequestError ? error.status : 0;
        if (status === 409) {
          halted.current = true;
          setState({ kind: "conflict" });
        } else if ([401, 403, 404].includes(status)) {
          halted.current = true;
          setState({ kind: "stopped", message: messageOf(error) });
        } else {
          setState({ kind: "retrying", message: messageOf(error) });
          if (status === 0 || status >= 500) {
            clearTimeout(timer.current);
            timer.current = setTimeout(() => void flush(), RETRY_MS);
          }
        }
      }
    })();
    await inFlight.current;
    inFlight.current = null;
  }, [documentId]);

  const queue = useCallback(
    (html: string) => {
      pending.current = html;
      if (halted.current) return;
      setState({ kind: "unsaved" });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), DELAY_MS);
    },
    [flush],
  );

  /** Forget unsaved work and continue from a version loaded from the server. */
  const resetTo = useCallback((newVersion: number) => {
    clearTimeout(timer.current);
    pending.current = null;
    halted.current = false;
    version.current = newVersion;
    setState({ kind: "saved" });
  }, []);

  const hasUnsaved = useCallback(() => pending.current !== null, []);
  const currentVersion = useCallback(() => version.current, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (pending.current === null) return;
      void flush();
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void flush(); // leaving with the browser's Back button
    };
  }, [flush]);

  return { state, queue, flush, resetTo, hasUnsaved, currentVersion };
}
