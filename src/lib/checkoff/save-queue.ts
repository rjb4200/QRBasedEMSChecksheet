export type SaveQueueStatus = "dirty" | "saving" | "saved" | "failed";

export type SaveQueueOptions<T> = {
  save: (snapshot: T) => Promise<void>;
  onStatus: (status: SaveQueueStatus, error?: unknown) => void;
  debounceMs?: number;
};

export type SaveQueue<T> = {
  push: (snapshot: T) => void;
  flush: () => Promise<void>;
  idle: () => Promise<void>;
  discardPending: () => void;
  dispose: () => void;
};

/**
 * Serializes autosaves: at most one request is in flight, and only the latest
 * pending snapshot is sent when that request finishes.
 */
export function createSaveQueue<T>({
  save,
  onStatus,
  debounceMs = 700,
}: SaveQueueOptions<T>): SaveQueue<T> {
  let pending: T | undefined;
  let hasPending = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inFlight: Promise<void> | null = null;
  let disposed = false;
  let lastSaveFailed = false;

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function drain(): Promise<void> {
    if (disposed || inFlight || !hasPending) {
      return inFlight ?? Promise.resolve();
    }

    clearTimer();

    const snapshot = pending as T;
    pending = undefined;
    hasPending = false;
    onStatus("saving");

    const request = save(snapshot)
      .then(
        () => {
          lastSaveFailed = false;
          if (!hasPending) {
            onStatus("saved");
          }
        },
        (error) => {
          lastSaveFailed = true;
          if (!hasPending) {
            pending = snapshot;
            hasPending = true;
          }
          onStatus("failed", error);
        },
      )
      .finally(() => {
        inFlight = null;
        if (!disposed && !lastSaveFailed && hasPending) {
          void drain();
        }
      });

    inFlight = request;
    return request;
  }

  return {
    push(snapshot: T) {
      if (disposed) return;
      pending = snapshot;
      hasPending = true;
      clearTimer();
      onStatus("dirty");
      timer = setTimeout(() => {
        timer = null;
        void drain();
      }, debounceMs);
    },

    async flush() {
      clearTimer();
      while (inFlight) {
        await inFlight;
      }
      if (!disposed && hasPending) {
        await drain();
      }
    },

    async idle() {
      while (inFlight) {
        await inFlight;
      }
    },

    discardPending() {
      clearTimer();
      pending = undefined;
      hasPending = false;
    },

    dispose() {
      disposed = true;
      clearTimer();
      pending = undefined;
      hasPending = false;
    },
  };
}
