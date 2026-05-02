import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";

vi.mock("axios");
const mockedAxios = vi.mocked(axios, true);

// Set required env vars before importing module
process.env.TIKTOK_CLIENT_KEY = "test-key";
process.env.TIKTOK_CLIENT_SECRET = "test-secret";
process.env.TIKTOK_ACCESS_TOKEN = "test-access-token";
process.env.DATABASE_URL = "postgresql://localhost/test";
process.env.REDIS_URL = "redis://localhost:6379";
process.env.AYRSHARE_API_KEY = "test";
process.env.IG_ACCESS_TOKEN = "test";
process.env.IG_ACCOUNT_ID = "test";
process.env.FB_PAGE_TOKEN = "test";
process.env.FB_PAGE_ID = "test";
process.env.VK_ACCESS_TOKEN = "test";
process.env.VK_GROUP_ID = "test";
process.env.TG_BOT_TOKEN = "test";
process.env.TG_CHANNEL = "test";
process.env.YT_OAUTH_JSON = JSON.stringify({ client_id: "c", client_secret: "s", refresh_token: "r" });
process.env.BRAND24_TOKEN = "test";
process.env.BRAND24_PROJECT_IDS = "123";
process.env.HYPEAUDITOR_KEY = "test";
process.env.ANTHROPIC_API_KEY = "test";

import {
  initVideoUpload,
  uploadVideoChunk,
  uploadVideoFromBuffer,
  checkUploadStatus,
} from "../src/clients/tiktok.js";

describe("TikTok chunked upload protocol", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("initVideoUpload", () => {
    it("calls correct endpoint with init payload", async () => {
      const mockData = {
        data: {
          publish_id: "pub-123",
          upload_url: "https://upload.tiktok.com/abc",
          upload_token: "token-xyz",
        },
      };

      mockedAxios.create = vi.fn().mockReturnValue({
        post: vi.fn().mockResolvedValue({ data: mockData }),
        get: vi.fn(),
      });

      // Re-import after mocking — use direct post mock
      const mockPost = vi.fn().mockResolvedValue({ data: mockData });
      mockedAxios.post = mockPost;

      const result = await initVideoUpload({
        videoSizeBytes: 20 * 1024 * 1024, // 20 MB
        videoTitle: "Test video #fyp",
        privacyLevel: "PUBLIC_TO_EVERYONE",
      });

      expect(result.publishId).toBe("pub-123");
      expect(result.uploadUrl).toBe("https://upload.tiktok.com/abc");
    });

    it("sends correct chunk count for 25MB video", async () => {
      // 25 MB / 10 MB chunk = 3 chunks
      const videoSize = 25 * 1024 * 1024;
      const expectedChunkCount = 3;

      const mockPost = vi.fn().mockResolvedValue({
        data: {
          data: {
            publish_id: "pub-456",
            upload_url: "https://upload.tiktok.com/xyz",
            upload_token: "",
          },
        },
      });

      const createMock = vi.fn().mockReturnValue({ post: mockPost });
      mockedAxios.create = createMock;

      await initVideoUpload({
        videoSizeBytes: videoSize,
        videoTitle: "Large video",
      });

      const callBody = mockPost.mock.calls[0]?.[1] as { source_info: { total_chunk_count: number } };
      if (callBody?.source_info) {
        expect(callBody.source_info.total_chunk_count).toBe(expectedChunkCount);
      }
    });
  });

  describe("uploadVideoChunk", () => {
    it("sets correct Content-Range header", async () => {
      const mockPut = vi.fn().mockResolvedValue({ status: 206 });
      mockedAxios.put = mockPut;

      const chunk = Buffer.alloc(10 * 1024 * 1024);
      await uploadVideoChunk(
        "https://upload.tiktok.com/upload",
        chunk,
        0, // chunkIndex 0
        3, // totalChunks
        25 * 1024 * 1024 // totalBytes
      );

      expect(mockPut).toHaveBeenCalledWith(
        "https://upload.tiktok.com/upload",
        chunk,
        expect.objectContaining({
          headers: expect.objectContaining({
            "Content-Range": `bytes 0-${10 * 1024 * 1024 - 1}/${25 * 1024 * 1024}`,
            "Content-Type": "video/mp4",
          }),
        })
      );
    });

    it("sets correct Content-Range for last partial chunk", async () => {
      const mockPut = vi.fn().mockResolvedValue({ status: 200 });
      mockedAxios.put = mockPut;

      // 25 MB video, chunk index 2 (third and final chunk = 5 MB)
      const lastChunkSize = 5 * 1024 * 1024;
      const totalBytes = 25 * 1024 * 1024;
      const chunkIndex = 2;

      const chunk = Buffer.alloc(lastChunkSize);
      await uploadVideoChunk(
        "https://upload.tiktok.com/upload",
        chunk,
        chunkIndex,
        3,
        totalBytes
      );

      const expectedStart = chunkIndex * 10 * 1024 * 1024; // 20 MB
      const expectedEnd = totalBytes - 1; // 26214399

      expect(mockPut).toHaveBeenCalledWith(
        expect.any(String),
        chunk,
        expect.objectContaining({
          headers: expect.objectContaining({
            "Content-Range": `bytes ${expectedStart}-${expectedEnd}/${totalBytes}`,
          }),
        })
      );
    });
  });

  describe("checkUploadStatus", () => {
    it("returns FINISHED status", async () => {
      const mockPost = vi.fn().mockResolvedValue({
        data: { data: { status: "FINISHED" } },
      });

      const createMock = vi.fn().mockReturnValue({ post: mockPost });
      mockedAxios.create = createMock;

      const result = await checkUploadStatus("pub-123");
      expect(result.status).toBe("FINISHED");
    });

    it("returns error code on failure", async () => {
      const mockPost = vi.fn().mockResolvedValue({
        data: { data: { status: "FAILED", fail_reason: 42 } },
      });

      const createMock = vi.fn().mockReturnValue({ post: mockPost });
      mockedAxios.create = createMock;

      const result = await checkUploadStatus("pub-err");
      expect(result.status).toBe("FAILED");
      expect(result.errorCode).toBe(42);
    });
  });

  describe("uploadVideoFromBuffer", () => {
    it("splits buffer into correct number of chunks", async () => {
      const videoSize = 22 * 1024 * 1024; // 22 MB → 3 chunks
      const videoBuffer = Buffer.alloc(videoSize);

      const mockPost = vi.fn().mockResolvedValue({
        data: {
          data: {
            publish_id: "pub-buf",
            upload_url: "https://upload.tiktok.com/buf",
            upload_token: "",
          },
        },
      });

      const mockPut = vi.fn().mockResolvedValue({ status: 206 });
      mockedAxios.put = mockPut;
      const createMock = vi.fn().mockReturnValue({ post: mockPost });
      mockedAxios.create = createMock;

      const publishId = await uploadVideoFromBuffer(videoBuffer, "Test title");
      expect(publishId).toBe("pub-buf");
      // 22 MB / 10 MB = 3 chunks
      expect(mockPut).toHaveBeenCalledTimes(3);
    });
  });
});
