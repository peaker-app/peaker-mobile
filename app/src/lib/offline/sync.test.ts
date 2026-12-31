import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RegisterAscentRequest } from "@/types/api";

vi.mock("@capacitor/preferences", () => ({
  Preferences: {
    get: () => Promise.resolve({ value: null }),
    set: () => Promise.resolve(),
  },
}));

const deleteFile = vi.fn();

vi.mock("@capacitor/filesystem", () => ({
  Directory: { Data: "DATA" },
  Filesystem: {
    writeFile: () => Promise.resolve(),
    readFile: () => Promise.resolve({ data: "AQID" }),
    deleteFile: (options: unknown) => deleteFile(options),
  },
}));

const apiUpload = vi.fn();

vi.mock("@/lib/api/client", async () => ({
  ...(await vi.importActual<typeof import("@/lib/api/client")>(
    "@/lib/api/client",
  )),
  apiUpload: (path: string, body: FormData) => apiUpload(path, body),
}));

const submitAscent = vi.fn();

vi.mock("@/lib/ascents/submitAscent", () => ({
  submitAscent: (options: unknown) => submitAscent(options),
}));

const sessionStatus = vi.fn(() => "authenticated");
const sessionUser = vi.fn(() => "u-1");

vi.mock("@/lib/auth/sessionStore", async () => ({
  ...(await vi.importActual<typeof import("@/lib/auth/sessionStore")>(
    "@/lib/auth/sessionStore",
  )),
  getSessionState: () => ({
    status: sessionStatus(),
    session: { userId: sessionUser(), email: "ana@peaker.app" },
  }),
}));

const invalidateQueries = vi.fn();

vi.mock("@/lib/queryClient", () => ({
  ownerScopes: ["ascent", "ascents", "profile", "collections"],
  queryClient: {
    invalidateQueries: (filters: unknown) => invalidateQueries(filters),
  },
}));

const { ApiError } = await import("@/lib/api/client");
const { syncQueuedAscents } = await import("./sync");
const { enqueueAscent, queuedAscents, useOfflineQueue } = await import(
  "./queue"
);

const request: RegisterAscentRequest = {
  peakId: "0198f000-0000-7000-8000-0000000000a1",
  ascentDate: "2026-07-01",
  companions: null,
  routeNotes: null,
  snow: null,
  wind: null,
  trail: null,
  visibility: "Public",
};

const queue = (...ids: string[]) => {
  for (const clientAscentId of ids) {
    enqueueAscent({
      ownerId: "u-1",
      clientAscentId,
      request: { ...request, clientAscentId },
      peak: { name: "Aneto", altitudeMeters: 3404 },
      queuedAtUtc: "2026-08-08T10:00:00.000Z",
      photos: [],
      droppedPhotos: 0,
      status: "pending",
      attempts: 0,
    });
  }
};

const storedPhoto = (index: number) => ({
  path: `peaker-offline-key-1-${index}`,
  name: `${index}.jpg`,
  type: "image/jpeg",
});

const queueWithPhotos = (
  clientAscentId: string,
  photos: { path: string; name: string; type: string }[],
) => {
  enqueueAscent({
    ownerId: "u-1",
    clientAscentId,
    request: { ...request, clientAscentId },
    peak: { name: "Aneto", altitudeMeters: 3404 },
    queuedAtUtc: "2026-08-08T10:00:00.000Z",
    photos,
    droppedPhotos: 0,
    status: "pending",
    attempts: 0,
  });
};

beforeEach(() => {
  vi.resetAllMocks();
  deleteFile.mockResolvedValue(undefined);
  sessionStatus.mockReturnValue("authenticated");
  sessionUser.mockReturnValue("u-1");
  apiUpload.mockResolvedValue(undefined);
  useOfflineQueue.setState({ entries: [] });
});

describe("syncQueuedAscents", () => {
  it("sync_pendingEntry_replaysItWithTheStoredClientAscentId", async () => {
    submitAscent.mockResolvedValue({ ascentId: "server-id", failedPhotos: 0 });
    queue("key-1");

    await syncQueuedAscents();

    const [{ request: sent }] = submitAscent.mock.calls[0] as [
      { request: RegisterAscentRequest },
    ];

    expect(sent.clientAscentId).toBe("key-1");
  });

  it("sync_successfulReplay_leavesTheQueueEmpty", async () => {
    submitAscent.mockResolvedValue({ ascentId: "server-id", failedPhotos: 0 });
    queue("key-1", "key-2");

    await syncQueuedAscents();

    expect(queuedAscents()).toHaveLength(0);
    expect(submitAscent).toHaveBeenCalledTimes(2);
  });

  it("sync_successfulReplay_invalidatesTheOwnerScopes", async () => {
    submitAscent.mockResolvedValue({ ascentId: "server-id", failedPhotos: 0 });
    queue("key-1");

    await syncQueuedAscents();

    expect(invalidateQueries).toHaveBeenCalledTimes(5);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["ascents"] });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["social", "feed"] });
  });

  it("sync_stillOffline_keepsTheEntryAndStopsTheDrain", async () => {
    submitAscent.mockRejectedValue(new TypeError("Failed to fetch"));
    queue("key-1", "key-2");

    await syncQueuedAscents();

    expect(queuedAscents()).toHaveLength(2);
    expect(submitAscent).toHaveBeenCalledTimes(1);
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it("sync_serverError_isTreatedAsRetryableAndKeepsTheEntry", async () => {
    submitAscent.mockRejectedValue(new ApiError({ status: 503 }));
    queue("key-1");

    await syncQueuedAscents();

    expect(queuedAscents().at(0)?.status).toBe("pending");
  });

  it("sync_businessRejection_marksTheEntryAndCarriesOn", async () => {
    submitAscent
      .mockRejectedValueOnce(
        new ApiError({ status: 404, title: "Ascent.PeakNotFound" }),
      )
      .mockResolvedValueOnce({ ascentId: "server-id", failedPhotos: 0 });
    queue("key-1", "key-2");

    await syncQueuedAscents();

    expect(queuedAscents()).toEqual([
      expect.objectContaining({
        clientAscentId: "key-1",
        status: "rejected",
        lastErrorCode: "Ascent.PeakNotFound",
      }),
    ]);
  });

  it("sync_rejectedEntry_isNotReplayedAgain", async () => {
    submitAscent.mockRejectedValue(
      new ApiError({ status: 400, title: "Ascent.DateInFuture" }),
    );
    queue("key-1");

    await syncQueuedAscents();
    await syncQueuedAscents();

    expect(submitAscent).toHaveBeenCalledTimes(1);
  });

  it("sync_withoutASession_doesNotTouchTheQueue", async () => {
    sessionStatus.mockReturnValue("anonymous");
    queue("key-1");

    await syncQueuedAscents();

    expect(submitAscent).not.toHaveBeenCalled();
    expect(queuedAscents().at(0)?.status).toBe("pending");
  });

  it("sync_calledTwiceAtOnce_drainsTheQueueOnlyOnce", async () => {
    submitAscent.mockResolvedValue({ ascentId: "server-id", failedPhotos: 0 });
    queue("key-1");

    await Promise.all([syncQueuedAscents(), syncQueuedAscents()]);

    expect(submitAscent).toHaveBeenCalledTimes(1);
  });

  it("sync_entryWithStoredPhotos_uploadsThemToTheNewAscent", async () => {
    submitAscent.mockResolvedValue({ ascentId: "server-id", failedPhotos: 0 });
    queueWithPhotos("key-1", [storedPhoto(0)]);

    await syncQueuedAscents();

    const [path, body] = apiUpload.mock.calls[0] as [string, FormData];

    expect(path).toContain("server-id");
    expect((body.get("file") as File).name).toBe("0.jpg");
  });

  it("sync_networkLostBetweenPhotos_keepsOnlyTheOnesStillToUpload", async () => {
    submitAscent.mockResolvedValue({ ascentId: "server-id", failedPhotos: 0 });
    apiUpload
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    queueWithPhotos("key-1", [storedPhoto(0), storedPhoto(1), storedPhoto(2)]);

    await syncQueuedAscents();

    expect(queuedAscents().at(0)).toMatchObject({
      status: "pending",
      photos: [storedPhoto(1), storedPhoto(2)],
    });
    expect(deleteFile).toHaveBeenCalledTimes(1);

    await syncQueuedAscents();

    expect(queuedAscents()).toHaveLength(0);
    expect(apiUpload).toHaveBeenCalledTimes(4);
  });

  it("sync_photoTheServerRejects_isDroppedAndTheRestCarryOn", async () => {
    submitAscent.mockResolvedValue({ ascentId: "server-id", failedPhotos: 0 });
    apiUpload.mockRejectedValueOnce(
      new ApiError({ status: 400, title: "Ascent.InvalidPhoto" }),
    );
    queueWithPhotos("key-1", [storedPhoto(0), storedPhoto(1)]);

    await syncQueuedAscents();

    expect(apiUpload).toHaveBeenCalledTimes(2);
    expect(queuedAscents()).toHaveLength(0);
  });

  it("sync_entryOfAnotherAccount_isNeitherSentNorDropped", async () => {
    sessionUser.mockReturnValue("u-2");
    queue("key-1");

    await syncQueuedAscents();

    expect(submitAscent).not.toHaveBeenCalled();
    expect(queuedAscents()).toHaveLength(1);
  });

  it("sync_accountChangesMidway_stopsBeforeTheNextUpload", async () => {
    submitAscent.mockImplementation(async () => {
      sessionUser.mockReturnValue("u-2");

      return { ascentId: "server-id", failedPhotos: 0 };
    });
    queueWithPhotos("key-1", [storedPhoto(0)]);
    queue("key-2");

    await syncQueuedAscents();

    expect(apiUpload).not.toHaveBeenCalled();
    expect(submitAscent).toHaveBeenCalledTimes(1);
    expect(queuedAscents()).toHaveLength(2);
  });

  it.each([401, 408, 429])(
    "sync_status%i_isTransientAndKeepsTheEntryPending",
    async (status) => {
      submitAscent.mockRejectedValue(new ApiError({ status }));
      queue("key-1");

      await syncQueuedAscents();

      expect(queuedAscents().at(0)?.status).toBe("pending");
    },
  );

  it("sync_successfulReplay_deletesThePhotosFromDisk", async () => {
    submitAscent.mockResolvedValue({ ascentId: "server-id", failedPhotos: 0 });
    queueWithPhotos("key-1", [
      { path: "peaker-offline-key-1-0", name: "a.jpg", type: "image/jpeg" },
    ]);

    await syncQueuedAscents();

    expect(deleteFile).toHaveBeenCalledWith(
      expect.objectContaining({ path: "peaker-offline-key-1-0" }),
    );
  });

  it("sync_stillOffline_keepsThePhotosOnDisk", async () => {
    submitAscent.mockRejectedValue(new TypeError("Failed to fetch"));
    queueWithPhotos("key-1", [
      { path: "peaker-offline-key-1-0", name: "a.jpg", type: "image/jpeg" },
    ]);

    await syncQueuedAscents();

    expect(deleteFile).not.toHaveBeenCalled();
    expect(queuedAscents().at(0)?.photos).toHaveLength(1);
  });

  it("sync_everyReplay_countsAsAnAttempt", async () => {
    submitAscent.mockRejectedValue(new ApiError({ status: 503 }));
    queue("key-1");

    await syncQueuedAscents();
    await syncQueuedAscents();

    expect(queuedAscents().at(0)?.attempts).toBe(2);
  });
});
