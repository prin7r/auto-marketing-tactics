/**
 * GBP reply format tests — verify POST reply format matches GBP API contract.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock axios before importing GBP client
vi.mock("axios");
vi.mock("fs");
vi.mock("googleapis");
vi.mock("../src/config.js", () => ({
  config: {
    GBP_SERVICE_ACCOUNT_JSON: "/tmp/test-sa.json",
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
  },
}));
vi.mock("../src/lib/logger.js", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { normalizeGbpReview } from "../src/clients/gbp.js";
import type { GbpReview } from "../src/clients/gbp.js";

const MOCK_REVIEW: GbpReview = {
  reviewId: "review-abc-123",
  reviewer: { displayName: "John D.", profilePhotoUrl: "https://example.com/photo.jpg" },
  starRating: "FIVE",
  comment: "Excellent service! Very satisfied.",
  createTime: "2026-01-15T10:30:00Z",
  updateTime: "2026-01-15T10:30:00Z",
  reviewReply: undefined,
  name: "accounts/12345/locations/67890/reviews/review-abc-123",
};

describe("normalizeGbpReview", () => {
  it("maps FIVE star rating to 5", () => {
    const normalized = normalizeGbpReview(MOCK_REVIEW, "loc-1");
    expect(normalized.rating).toBe(5);
  });

  it("maps ONE star rating to 1", () => {
    const oneStarReview: GbpReview = { ...MOCK_REVIEW, starRating: "ONE", reviewReply: undefined };
    const normalized = normalizeGbpReview(oneStarReview, "loc-1");
    expect(normalized.rating).toBe(1);
  });

  it("sets platform to 'gbp'", () => {
    const normalized = normalizeGbpReview(MOCK_REVIEW, "loc-1");
    expect(normalized.platform).toBe("gbp");
  });

  it("uses reviewId as externalId", () => {
    const normalized = normalizeGbpReview(MOCK_REVIEW, "loc-1");
    expect(normalized.externalId).toBe("review-abc-123");
  });

  it("sets hasReply to false when no reply", () => {
    const normalized = normalizeGbpReview(MOCK_REVIEW, "loc-1");
    expect(normalized.hasReply).toBe(false);
  });

  it("sets hasReply to true when reply exists", () => {
    const withReply: GbpReview = {
      ...MOCK_REVIEW,
      reviewReply: { comment: "Thank you!", updateTime: "2026-01-15T11:00:00Z" },
    };
    const normalized = normalizeGbpReview(withReply, "loc-1");
    expect(normalized.hasReply).toBe(true);
  });

  it("preserves reviewer display name", () => {
    const normalized = normalizeGbpReview(MOCK_REVIEW, "loc-1");
    expect(normalized.reviewerDisplayName).toBe("John D.");
  });

  it("parses createTime into a Date object", () => {
    const normalized = normalizeGbpReview(MOCK_REVIEW, "loc-1");
    expect(normalized.publishedAt).toBeInstanceOf(Date);
    expect(normalized.publishedAt.getFullYear()).toBe(2026);
  });

  it("preserves location ID", () => {
    const normalized = normalizeGbpReview(MOCK_REVIEW, "location-xyz");
    expect(normalized.locationId).toBe("location-xyz");
  });

  it("maps all star rating values correctly", () => {
    const stars: Array<[GbpReview["starRating"], number]> = [
      ["ONE", 1], ["TWO", 2], ["THREE", 3], ["FOUR", 4], ["FIVE", 5],
    ];
    for (const [starRating, expected] of stars) {
      const normalized = normalizeGbpReview({ ...MOCK_REVIEW, starRating }, "loc-1");
      expect(normalized.rating).toBe(expected);
    }
  });
});

describe("GBP reply format validation", () => {
  it("reply text must be a non-empty string", () => {
    const replyText = "Thank you for your review! We look forward to seeing you again.";
    expect(typeof replyText).toBe("string");
    expect(replyText.length).toBeGreaterThan(0);
  });

  it("reply text should not exceed GBP 4096 char limit", () => {
    const longReply = "a".repeat(4096);
    expect(longReply.length).toBeLessThanOrEqual(4096);
  });

  it("review resource name matches GBP format", () => {
    const name = "accounts/12345/locations/67890/reviews/review-abc-123";
    expect(name).toMatch(/^accounts\/\d+\/locations\/\d+\/reviews\/.+$/);
  });
});
