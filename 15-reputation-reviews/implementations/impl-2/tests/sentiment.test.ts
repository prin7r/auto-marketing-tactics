import { describe, it, expect } from "vitest";
import { analyzeSentiment } from "../src/lib/sentiment.js";

describe("analyzeSentiment — EN", () => {
  it("classifies strongly positive EN review", () => {
    const result = analyzeSentiment("Excellent service! Amazing quality. I love this product, highly recommend.", 5);
    expect(result.label).toBe("positive");
    expect(result.score).toBeGreaterThan(0.15);
    expect(result.lang).toBe("en");
  });

  it("classifies strongly negative EN review", () => {
    const result = analyzeSentiment("Terrible experience. The product is broken and support is useless. Avoid!", 1);
    expect(result.label).toBe("negative");
    expect(result.score).toBeLessThan(-0.15);
  });

  it("handles negation: 'not good' should reduce positive score", () => {
    const positive = analyzeSentiment("good service fast delivery");
    const negated  = analyzeSentiment("not good service not fast delivery");
    expect(negated.score).toBeLessThan(positive.score);
  });

  it("classifies neutral EN review", () => {
    const result = analyzeSentiment("It works as described. Delivery was on time.", 3);
    expect(result.label).toBe("neutral");
  });

  it("extracts star hint from text", () => {
    const result = analyzeSentiment("Giving this 5/5 stars.");
    expect(result.ratingHint).toBe(5);
  });
});

describe("analyzeSentiment — RU", () => {
  it("classifies strongly positive RU review", () => {
    const result = analyzeSentiment("Отлично! Очень доволен покупкой. Рекомендую всем. Быстрая доставка.", 5);
    expect(result.label).toBe("positive");
    expect(result.score).toBeGreaterThan(0.15);
    expect(result.lang).toBe("ru");
  });

  it("classifies strongly negative RU review", () => {
    const result = analyzeSentiment("Ужасный сервис. Товар сломан. Не рекомендую. Обман покупателей.", 1);
    expect(result.label).toBe("negative");
    expect(result.score).toBeLessThan(-0.15);
  });

  it("classifies neutral RU review", () => {
    const result = analyzeSentiment("Всё пришло в срок. Упаковка нормальная.", 3);
    expect(result.label).toBe("neutral");
  });

  it("detects mixed language", () => {
    const result = analyzeSentiment("Excellent service! Очень доволен качеством.");
    expect(result.lang).toBe("mixed");
  });
});

describe("analyzeSentiment — edge cases", () => {
  it("handles empty string gracefully", () => {
    const result = analyzeSentiment("");
    expect(result.label).toBe("neutral");
    expect(result.score).toBe(0);
    expect(result.confidence).toBeLessThan(0.5);
  });

  it("star-only input uses rating as primary signal", () => {
    const r5 = analyzeSentiment("", 5);
    const r1 = analyzeSentiment("", 1);
    expect(r5.score).toBeGreaterThan(0);
    expect(r1.score).toBeLessThan(0);
  });

  it("score is within -1..+1 range for long input", () => {
    const text = "excellent ".repeat(100) + "terrible ".repeat(100);
    const result = analyzeSentiment(text);
    expect(result.score).toBeGreaterThanOrEqual(-1);
    expect(result.score).toBeLessThanOrEqual(1);
  });

  it("confidence is 0..1 range", () => {
    const result = analyzeSentiment("great product", 5);
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });
});
