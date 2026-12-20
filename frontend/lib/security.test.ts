import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUser, getAdminDb, getPlaybackUrl, withGeminiFailover, getVideo, chatGet, chatSet, chatDelete, videoUpdate } = vi.hoisted(() => ({
  requireUser: vi.fn(), getAdminDb: vi.fn(), getPlaybackUrl: vi.fn(), withGeminiFailover: vi.fn(),
  getVideo: vi.fn(), chatGet: vi.fn(), chatSet: vi.fn(), chatDelete: vi.fn(), videoUpdate: vi.fn(),
}));
vi.mock("@/lib/firebase/admin", () => ({ requireUser, getAdminDb }));
vi.mock("@/app/actions/get-playback-url", () => ({ getPlaybackUrl }));
vi.mock("@/lib/gemini/client", () => ({ withGeminiFailover }));

import { startProcessing } from "@/app/actions/start-processing";
import { getChatHistory, saveChatHistory, clearChatHistory } from "@/app/actions/chat-history";
import { analyzeFrame } from "@/app/actions/analyze-frame";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_USE_MOCKS", "false");
  requireUser.mockResolvedValue({ uid: "owner" });
  getVideo.mockResolvedValue({ exists: true, data: () => ({ user_id: "owner" }) });
  getAdminDb.mockReturnValue({ collection: (name: string) => ({ doc: () => name === "videos"
    ? { get: getVideo, update: videoUpdate }
    : { get: chatGet, set: chatSet, delete: chatDelete } }) });
});

describe("server action authorization", () => {
  it("never changes video status when authentication fails", async () => {
    requireUser.mockRejectedValue(new Error("bad token"));
    expect((await startProcessing({ idToken: "bad", videoId: "v" })).ok).toBe(false);
    expect(getAdminDb).not.toHaveBeenCalled();
    expect(videoUpdate).not.toHaveBeenCalled();
  });
  it("does not process or update another user's video", async () => {
    getVideo.mockResolvedValue({ exists: true, data: () => ({ user_id: "other" }) });
    expect((await startProcessing({ idToken: "token", videoId: "v" })).ok).toBe(false);
    expect(getPlaybackUrl).not.toHaveBeenCalled();
    expect(videoUpdate).not.toHaveBeenCalled();
  });
  it("rejects all chat operations for another user's video", async () => {
    getVideo.mockResolvedValue({ exists: true, data: () => ({ user_id: "other" }) });
    const input = { idToken: "token", videoId: "v" };
    expect((await getChatHistory(input)).ok).toBe(false);
    expect((await saveChatHistory({ ...input, messages: [] })).ok).toBe(false);
    expect((await clearChatHistory(input)).ok).toBe(false);
    expect(chatGet).not.toHaveBeenCalled();
    expect(chatSet).not.toHaveBeenCalled();
    expect(chatDelete).not.toHaveBeenCalled();
  });
  it("allows an owner to access their chat", async () => {
    chatGet.mockResolvedValue({ exists: true, data: () => ({ messages: [] }) });
    expect((await getChatHistory({ idToken: "token", videoId: "v" })).ok).toBe(true);
    expect(chatGet).toHaveBeenCalledOnce();
  });
  it("rejects unauthenticated live analysis before calling Gemini", async () => {
    requireUser.mockRejectedValue(new Error("bad token"));
    expect((await analyzeFrame({ idToken: "", image: "data:image/jpeg;base64,AAAA", cameraName: "cam" })).ok).toBe(false);
    expect(withGeminiFailover).not.toHaveBeenCalled();
  });
});
