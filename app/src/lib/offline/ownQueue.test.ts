import { beforeEach, describe, expect, it, vi } from "vitest";
import type { QueuedAscent } from "./queue";

vi.mock("@capacitor/preferences", () => ({
  Preferences: {
    get: () => Promise.resolve({ value: null }),
    set: () => Promise.resolve(),
  },
}));

const deleteFile = vi.fn().mockResolvedValue(undefined);

vi.mock("@capacitor/filesystem", () => ({
  Directory: { Data: "DATA" },
  Filesystem: { deleteFile: (options: unknown) => deleteFile(options) },
}));

const sessionUser = vi.fn((): string | undefined => "u-1");

vi.mock("@/lib/auth/sessionStore", () => ({
  getSessionState: () => {
    const userId = sessionUser();

    return { session: userId ? { userId, email: "ana@peaker.app" } : undefined };
  },
  useSessionState: vi.fn(),
}));

const { discardOwnQueue, isOwn } = await import("./ownQueue");
const { enqueueAscent, queuedAscents, useOfflineQueue } = await import(
  "./queue"
);

const queued = (ownerId: string, clientAscentId: string): QueuedAscent => ({
  ownerId,
  clientAscentId,
  request: {
    peakId: "peak-1",
    ascentDate: "2026-07-01",
    companions: null,
    routeNotes: null,
    snow: null,
    wind: null,
    trail: null,
    visibility: "Public",
  },
  peak: { name: "Aneto", altitudeMeters: 3404 },
  queuedAtUtc: "2026-08-08T10:00:00.000Z",
  photos: [{ path: `photo-${clientAscentId}`, name: "a.jpg", type: "image/jpeg" }],
  droppedPhotos: 0,
  status: "pending",
  attempts: 0,
});

beforeEach(() => {
  vi.clearAllMocks();
  sessionUser.mockReturnValue("u-1");
  useOfflineQueue.setState({ entries: [] });
});

describe("ownQueue", () => {
  it("isOwn_entryQueuedBeforeOwnersExisted_belongsToNobody", () => {
    const legacy = { ...queued("u-1", "old"), ownerId: undefined };

    expect(isOwn(legacy as unknown as QueuedAscent)).toBe(false);

    sessionUser.mockReturnValue(undefined);

    expect(isOwn(legacy as unknown as QueuedAscent)).toBe(false);
  });

  it("discardOwnQueue_removesOnlyWhatTheAccountQueued", async () => {
    enqueueAscent(queued("u-1", "mine"));
    enqueueAscent(queued("u-2", "theirs"));

    await discardOwnQueue();

    expect(queuedAscents().map((entry) => entry.clientAscentId)).toEqual([
      "theirs",
    ]);
    expect(deleteFile).toHaveBeenCalledTimes(1);
    expect(deleteFile).toHaveBeenCalledWith(
      expect.objectContaining({ path: "photo-mine" }),
    );
  });
});
