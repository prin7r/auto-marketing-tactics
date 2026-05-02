/**
 * Lightweight RU+EN sentiment scorer with neutrality calibration.
 * Uses a lexicon-based approach for fast pre-filtering before Claude.
 * Score range: -1.0 (very negative) to +1.0 (very positive), 0 = neutral.
 */

const EN_POSITIVE = new Set([
  "great", "excellent", "amazing", "fantastic", "love", "loved", "perfect",
  "awesome", "outstanding", "wonderful", "brilliant", "superb", "best",
  "good", "nice", "helpful", "friendly", "fast", "quick", "easy", "recommend",
  "happy", "satisfied", "pleased", "impressed", "professional", "reliable",
  "quality", "efficient", "responsive", "clear", "smooth", "clean",
]);

const EN_NEGATIVE = new Set([
  "terrible", "awful", "horrible", "bad", "poor", "worst", "hate", "hated",
  "disappointing", "disappointed", "useless", "broken", "failed", "failure",
  "slow", "rude", "unhelpful", "difficult", "confusing", "frustrating",
  "scam", "fraud", "fake", "lie", "lied", "misleading", "overpriced", "expensive",
  "never", "avoid", "waste", "wasted", "regret", "problem", "issue", "bug",
  "crash", "error", "wrong", "incorrect", "missing", "lost",
]);

const RU_POSITIVE = new Set([
  "отлично", "прекрасно", "замечательно", "хорошо", "супер", "класс",
  "великолепно", "доволен", "довольна", "рекомендую", "рад", "рада",
  "быстро", "удобно", "понравилось", "нравится", "спасибо", "благодарю",
  "профессионально", "качественно", "надёжно", "надежно", "вежливо",
  "лучший", "лучшая", "отличный", "отличная", "хороший", "хорошая",
  "приятно", "приятный", "доступно", "доступный",
]);

const RU_NEGATIVE = new Set([
  "ужасно", "ужасный", "плохо", "плохой", "отвратительно", "разочарован",
  "разочарована", "не рекомендую", "грубо", "грубый", "долго", "медленно",
  "неудобно", "непрофессионально", "некачественно", "проблема", "проблемы",
  "баг", "ошибка", "не работает", "сломан", "сломана", "обман", "мошенники",
  "развод", "дорого", "дорогой", "завышена", "завышенная", "никогда",
  "потерял", "потеряла", "зря", "впустую", "жалею",
]);

const EN_NEGATORS = new Set(["not", "no", "never", "neither", "nobody", "nowhere", "nothing"]);

export interface SentimentResult {
  score: number;       // -1.0 to +1.0
  label: "positive" | "negative" | "neutral";
  confidence: number;  // 0.0 to 1.0
  lang: "ru" | "en" | "mixed";
  ratingHint?: number; // 1-5 stars extracted from text, if present
}

function detectLang(text: string): "ru" | "en" | "mixed" {
  const ruChars = (text.match(/[а-яёА-ЯЁ]/g) || []).length;
  const enChars = (text.match(/[a-zA-Z]/g) || []).length;
  const total = ruChars + enChars;
  if (total === 0) return "en";
  const ruRatio = ruChars / total;
  if (ruRatio > 0.7) return "ru";
  if (ruRatio < 0.3) return "en";
  return "mixed";
}

function extractRatingHint(text: string): number | undefined {
  const patterns = [
    /(\d)\s*(?:звезд|star|★)/i,
    /(?:оценка|rating|score)\s*:?\s*(\d)/i,
    /(\d)\/5/,
    /(\d)\s*из\s*5/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m && m[1]) {
      const n = parseInt(m[1], 10);
      if (n >= 1 && n <= 5) return n;
    }
  }
  return undefined;
}

function scoreTokens(
  tokens: string[],
  positiveSet: Set<string>,
  negativeSet: Set<string>,
  negatorSet: Set<string>
): number {
  let score = 0;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i].toLowerCase();
    const prevToken = i > 0 ? tokens[i - 1].toLowerCase() : "";
    const isNegated = negatorSet.has(prevToken) || (i > 1 && negatorSet.has(tokens[i - 2].toLowerCase()));
    if (positiveSet.has(token)) {
      score += isNegated ? -0.6 : 1.0;
    } else if (negativeSet.has(token)) {
      score += isNegated ? 0.4 : -1.0;
    }
  }
  return score;
}

export function analyzeSentiment(text: string, starRating?: number): SentimentResult {
  const lang = detectLang(text);
  const tokens = text.toLowerCase().split(/[\s,\.!?;:«»"""()\[\]]+/).filter(Boolean);
  const ratingHint = extractRatingHint(text) ?? starRating;

  let rawScore = 0;
  let tokenCount = 0;

  if (lang === "ru" || lang === "mixed") {
    const s = scoreTokens(tokens, RU_POSITIVE, RU_NEGATIVE, new Set());
    rawScore += s;
    tokenCount += tokens.filter(t => RU_POSITIVE.has(t) || RU_NEGATIVE.has(t)).length;
  }
  if (lang === "en" || lang === "mixed") {
    const s = scoreTokens(tokens, EN_POSITIVE, EN_NEGATIVE, EN_NEGATORS);
    rawScore += s;
    tokenCount += tokens.filter(t => EN_POSITIVE.has(t) || EN_NEGATIVE.has(t)).length;
  }

  // Normalize to -1..+1
  let score = tokenCount > 0 ? Math.max(-1, Math.min(1, rawScore / Math.max(1, tokenCount))) : 0;

  // Blend with star rating if available (weight: 60% lexicon, 40% stars)
  if (ratingHint !== undefined) {
    const starScore = (ratingHint - 3) / 2; // maps 1→-1, 3→0, 5→1
    score = score * 0.6 + starScore * 0.4;
  }

  const absScore = Math.abs(score);
  const confidence = tokenCount > 0 ? Math.min(0.95, 0.5 + absScore * 0.45) : (ratingHint ? 0.7 : 0.3);

  const label: SentimentResult["label"] =
    score > 0.15 ? "positive" : score < -0.15 ? "negative" : "neutral";

  return { score: parseFloat(score.toFixed(4)), label, confidence, lang, ratingHint };
}
