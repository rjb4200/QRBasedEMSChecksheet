import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSaveQueue } from "./save-queue";

function deferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("createSaveQueue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("coalesces rapid edits into one save of the latest snapshot", async () => {
    const save = vi.fn(async () => {});
    const onStatus = vi.fn();
    const queue = createSaveQueue({ save, onStatus, debounceMs: 700 });

    queue.push({ value: 1 });
    queue.push({ value: 2 });
    queue.push({ value: 3 });

    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(700);

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ value: 3 });
    expect(onStatus).toHaveBeenLastCalledWith("saved");
  });

  it("keeps one request in flight and sends the pending snapshot immediately after", async () => {
    const first = deferred();
    const save = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValueOnce(undefined);
    const onStatus = vi.fn();
    const queue = createSaveQueue({ save, onStatus, debounceMs: 700 });

    queue.push({ value: 1 });
    await vi.advanceTimersByTimeAsync(700);
    expect(save).toHaveBeenCalledTimes(1);

    queue.push({ value: 2 });
    await vi.advanceTimersByTimeAsync(700);
    expect(save).toHaveBeenCalledTimes(1);

    first.resolve();
    await vi.advanceTimersByTimeAsync(0);

    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith({ value: 2 });
    expect(onStatus).toHaveBeenLastCalledWith("saved");
  });

  it("reports a failed save and retries the pending snapshot on flush", async () => {
    const save = vi
      .fn()
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValueOnce(undefined);
    const onStatus = vi.fn();
    const queue = createSaveQueue({ save, onStatus, debounceMs: 700 });

    queue.push({ value: 1 });
    await vi.advanceTimersByTimeAsync(700);

    expect(onStatus).toHaveBeenCalledWith("failed", expect.any(Error));

    await queue.flush();

    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith({ value: 1 });
    expect(onStatus).toHaveBeenLastCalledWith("saved");
  });

  it("retries the newer snapshot when the failed request had a pending edit", async () => {
    const first = deferred();
    const save = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValueOnce(undefined);
    const queue = createSaveQueue({ save, onStatus: vi.fn(), debounceMs: 700 });

    queue.push({ value: 1 });
    await vi.advanceTimersByTimeAsync(700);
    queue.push({ value: 2 });

    first.reject(new Error("network down"));
    await vi.advanceTimersByTimeAsync(0);

    await queue.flush();

    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith({ value: 2 });
  });

  it("flushes a pending snapshot without waiting for the debounce", async () => {
    const save = vi.fn(async () => {});
    const queue = createSaveQueue({ save, onStatus: vi.fn(), debounceMs: 700 });

    queue.push({ value: 1 });
    await queue.flush();

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ value: 1 });
  });

  it("flushes a pending snapshot after an in-flight request", async () => {
    const first = deferred();
    const save = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValueOnce(undefined);
    const queue = createSaveQueue({ save, onStatus: vi.fn(), debounceMs: 700 });

    queue.push({ value: 1 });
    await vi.advanceTimersByTimeAsync(700);
    queue.push({ value: 2 });

    const flushPromise = queue.flush();
    first.resolve();
    await flushPromise;

    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith({ value: 2 });
  });

  it("waits for the in-flight and trailing requests when idle is awaited", async () => {
    const first = deferred();
    const save = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValueOnce(undefined);
    const queue = createSaveQueue({ save, onStatus: vi.fn(), debounceMs: 700 });

    queue.push({ value: 1 });
    await vi.advanceTimersByTimeAsync(700);
    queue.push({ value: 2 });

    const idlePromise = queue.idle();
    first.resolve();
    await idlePromise;

    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith({ value: 2 });
  });

  it("waits for the in-flight request without sending a discarded pending snapshot", async () => {
    const first = deferred();
    const save = vi.fn().mockReturnValueOnce(first.promise);
    const queue = createSaveQueue({ save, onStatus: vi.fn(), debounceMs: 700 });

    queue.push({ value: 1 });
    await vi.advanceTimersByTimeAsync(700);
    queue.push({ value: 2 });
    queue.discardPending();

    const idlePromise = queue.idle();
    first.resolve();
    await idlePromise;

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ value: 1 });
  });

  it("does not save after disposal", async () => {
    const save = vi.fn(async () => {});
    const queue = createSaveQueue({ save, onStatus: vi.fn(), debounceMs: 700 });

    queue.push({ value: 1 });
    queue.dispose();
    await vi.advanceTimersByTimeAsync(700);

    expect(save).not.toHaveBeenCalled();
  });

  it("discards a pending snapshot without saving it", async () => {
    const save = vi.fn(async () => {});
    const queue = createSaveQueue({ save, onStatus: vi.fn(), debounceMs: 700 });

    queue.push({ value: 1 });
    queue.discardPending();
    await vi.advanceTimersByTimeAsync(700);

    expect(save).not.toHaveBeenCalled();
  });
});
