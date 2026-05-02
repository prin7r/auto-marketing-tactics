/**
 * Lightweight lexicon-based RU/EN sentiment scorer.
 * Scores range from -1.0 (very negative) to +1.0 (very positive).
 * Used for quick pre-filter before Claude-based full analysis.
 */

const EN_POSITIVE = new Set([
  "great", "excellent", "amazing", "wonderful", "fantastic", "best",
  "love", "outstanding", "superb", "brilliant", "perfect", "good",
  "awesome", "positive", "success", "successful", "win", "winning",
  "helpful", "recommend", "innovative", "leading", "growth",
]);

const EN_NEGATIVE = new Set([
  "bad", "terrible", "awful", "horrible", "worst", "hate",
  "fail", "failure", "scam", "fraud", "disappointing", "disappointed",
  "poor", "broken", "wrong", "error", "bug", "crash", "problem",
  "crisis", "scandal", "lawsuit", "fine", "penalty", "breach",
]);

const RU_POSITIVE = new Set([
  "отличный", "отличная", "отличное", "отлично", "хороший", "хорошая",
  "хорошее", "хорошо", "лучший", "лучшая", "лучшее", "прекрасный",
  "прекрасно", "замечательный", "замечательно", "успех", "успешный",
  "инновационный", "рекомендую", "рекомендует", "рост", "победа",
  "великолепный", "великолепно", "эффективный", "эффективно",
]);

const RU_NEGATIVE = new Set([
  "плохой", "плохо", "ужасный", "ужасно", "худший", "провал",
  "мошенничество", "обман", "разочарование", "разочарован", "проблема",
  "ошибка", "сбой", "кризис", "скандал", "штраф", "нарушение",
  "иск", "жалоба", "некачественный", "неудача", "негативный",
]);

const NEGATION_EN = new Set(["not", "no", "never", "without", "isn't", "wasn't", "aren't", "weren't", "don't", "doesn't", "didn't"]);
const NEGATION_RU = new Set(["не", "нет", "никогда", "никакой", "без", "ни"]);

export interface SentimentResult {
  score: number;       // -1.0 to 1.0
  label: "positive" | "neutral" | "negative";
  confidence: number;  // 0.0 to 1.0
  positiveCount: number;
  negativeCount: number;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\sа-яёА-ЯЁ]/gi, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function isNegated(tokens: string[], index: number): boolean {
  if (index === 0) return false;
  const prev = tokens[index - 1]!;
  return NEGATION_EN.has(prev) || NEGATION_RU.has(prev);
}

export function analyzeSentiment(text: string): SentimentResult {
  const tokens = tokenize(text);
  let positiveCount = 0;
  let negativeCount = 0;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    const negated = isNegated(tokens, i);

    if (EN_POSITIVE.has(token) || RU_POSITIVE.has(token)) {
      if (negated) negativeCount++;
      else positiveCount++;
    } else if (EN_NEGATIVE.has(token) || RU_NEGATIVE.has(token)) {
      if (negated) positiveCount++;
      else negativeCount++;
    }
  }

  const total = positiveCount + negativeCount;

  if (total === 0) {
    return { score: 0, label: "neutral", confidence: 0.5, positiveCount: 0, negativeCount: 0 };
  }

  const rawScore = (positiveCount - negativeCount) / total;
  const confidence = Math.min(0.5 + total * 0.05, 0.9);

  let label: "positive" | "neutral" | "negative";
  if (rawScore > 0.2) label = "positive";
  else if (rawScore < -0.2) label = "negative";
  else label = "neutral";

  return {
    score: Math.max(-1, Math.min(1, rawScore)),
    label,
    confidence,
    positiveCount,
    negativeCount,
  };
}
