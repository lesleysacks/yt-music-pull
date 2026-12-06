import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/youtube", async (orig) => ({
  ...(await orig<typeof import("@/lib/youtube")>()),
  trendingMusic: vi.fn(),
  genreTop: vi.fn(),
}));
vi.mock("@/lib/history", () => ({ savePull: vi.fn() }));

import { trendingMusic, YouTubeError } from "@/lib/youtube";
import { savePull } from "@/lib/history";
import { GET } from "@/app/api/trending/route";

beforeEach(() => {
  vi.mocked(trendingMusic).mockReset().mockResolvedValue([{ video_id: "a" }] as never);
  vi.mocked(savePull).mockReset().mockResolvedValue("pull-1");
});

describe("GET /api/trending", () => {
  it("does not save to History by default", async () => {
    const res = await GET(new Request("http://x/api/trending?region=za"));
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json).toMatchObject({ region: "ZA", kind: "trending", count: 1, historyId: null });
    expect(savePull).not.toHaveBeenCalled();
  });

  it("saves when asked with save=1", async () => {
    const res = await GET(new Request("http://x/api/trending?region=ZA&save=1"));
    expect((await res.json()).historyId).toBe("pull-1");
    expect(savePull).toHaveBeenCalledOnce();
  });

  it("passes YouTube errors through with their status", async () => {
    vi.mocked(trendingMusic).mockRejectedValueOnce(new YouTubeError("quota exceeded", 403));
    const res = await GET(new Request("http://x/api/trending?region=ZA"));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe("quota exceeded");
  });
});
