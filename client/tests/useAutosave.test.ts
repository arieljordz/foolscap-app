import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, RequestError } from "../src/api";
import { useAutosave } from "../src/hooks/useAutosave";

vi.mock("../src/api", async (original) => ({
  ...(await original<typeof import("../src/api")>()),
  api: vi.fn(),
}));
const request = vi.mocked(api);

/** What each request sent, in order. */
const sent = () => request.mock.calls.map(([, , body]) => body);
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function start() {
  const { result, unmount } = renderHook(() => useAutosave("doc", 1));
  return { hook: () => result.current, type: (html: string) => act(() => result.current.queue(html)), unmount };
}

/** A save the test finishes by hand. */
function heldSave() {
  let finish!: (value: { version: number }) => void;
  request.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  return (version: number) => act(async () => finish({ version }));
}

beforeEach(() => {
  vi.useFakeTimers();
  request.mockReset();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useAutosave", () => {
  it("saves once after typing pauses, with the latest text", async () => {
    request.mockResolvedValue({ version: 2 });
    const { hook, type } = start();
    type("a");
    await wait(500);
    type("ab");
    expect(hook().state.kind).toBe("unsaved");
    await wait(1000);
    expect(sent()).toEqual([{ content: "ab", baseVersion: 1 }]);
    expect(hook().state.kind).toBe("saved");
    expect(hook().hasUnsaved()).toBe(false);
  });

  it("saves text typed during a save next, based on the new version", async () => {
    const finish = heldSave();
    request.mockResolvedValue({ version: 3 });
    const { hook, type } = start();
    type("one");
    await wait(1000);
    type("one two");
    await wait(1000);
    expect(sent()).toHaveLength(1); // never two requests at once
    await finish(2);
    await wait(0);
    expect(sent()[1]).toEqual({ content: "one two", baseVersion: 2 });
    expect(hook().state.kind).toBe("saved");
  });

  it("keeps unsaved text and retries when the server can't be reached", async () => {
    request.mockRejectedValueOnce(new RequestError(0, "Can't reach the server."));
    request.mockResolvedValue({ version: 2 });
    const { hook, type } = start();
    type("precious");
    await wait(1000);
    expect(hook().state).toEqual({ kind: "retrying", message: "Can't reach the server." });
    expect(hook().hasUnsaved()).toBe(true);
    await wait(5000);
    expect(sent()[1]).toEqual({ content: "precious", baseVersion: 1 });
    expect(hook().state.kind).toBe("saved");
  });

  it("stops at a conflict until the user chooses", async () => {
    request.mockRejectedValueOnce(new RequestError(409, "Conflict"));
    request.mockResolvedValue({ version: 6 });
    const { hook, type } = start();
    type("mine");
    await wait(1000);
    type("mine, still");
    await wait(20_000);
    expect(sent()).toHaveLength(1);
    expect(hook().state.kind).toBe("conflict");
    expect(hook().hasUnsaved()).toBe(true);

    act(() => hook().resetTo(5));
    type("theirs, edited");
    await wait(1000);
    expect(sent()[1]).toEqual({ content: "theirs, edited", baseVersion: 5 });
  });

  it("stops when access is lost", async () => {
    request.mockRejectedValue(new RequestError(403, "You have view-only access to this document."));
    const { hook, type } = start();
    type("x");
    await wait(20_000);
    expect(sent()).toHaveLength(1);
    expect(hook().state.kind).toBe("stopped");
  });

  it("makes everyone who asks to save wait until it is really saved", async () => {
    const finish = heldSave();
    request.mockResolvedValue({ version: 3 });
    const { hook, type } = start();
    type("one");
    await wait(1000);
    type("two");
    const unsavedAfter: boolean[] = [];
    void hook().flush().then(() => unsavedAfter.push(hook().hasUnsaved()));
    void hook().flush().then(() => unsavedAfter.push(hook().hasUnsaved()));
    await finish(2);
    await wait(0);
    expect(unsavedAfter).toEqual([false, false]);
    expect(sent()).toHaveLength(2);
  });

  it("saves pending text when the page is left", async () => {
    request.mockResolvedValue({ version: 2 });
    const { type, unmount } = start();
    type("bye");
    unmount();
    expect(sent()).toEqual([{ content: "bye", baseVersion: 1 }]);
  });
});
