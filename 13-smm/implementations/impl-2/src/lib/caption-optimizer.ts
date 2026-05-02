/** Per-platform caption rules for 2026 API constraints */

export type Platform =
  | "instagram"
  | "tiktok"
  | "facebook"
  | "vk"
  | "telegram"
  | "linkedin"
  | "youtube"
  | "pinterest";

export interface PlatformRules {
  maxChars: number;
  maxHashtags: number;
  hashtagsAllowed: boolean;
  emojiAllowed: boolean;
  ctaStyle: "link" | "swipe" | "comment" | "none";
  voiceNotes: string;
}

const RULES: Record<Platform, PlatformRules> = {
  instagram: {
    maxChars: 2200,
    maxHashtags: 30,
    hashtagsAllowed: true,
    emojiAllowed: true,
    ctaStyle: "link",
    voiceNotes:
      "Lifestyle tone, 3–5 sentences, 20–30 hashtags at the bottom, first-person, CTA: 'link in bio'",
  },
  tiktok: {
    maxChars: 2200,
    maxHashtags: 10,
    hashtagsAllowed: true,
    emojiAllowed: true,
    ctaStyle: "comment",
    voiceNotes:
      "Gen Z casual, very short 1–2 sentences, 3–5 hashtags incl. #fyp #viral, hook question or bold claim",
  },
  facebook: {
    maxChars: 63206,
    maxHashtags: 5,
    hashtagsAllowed: true,
    emojiAllowed: true,
    ctaStyle: "link",
    voiceNotes:
      "Conversational, 2–4 sentences, question at the end to drive comments, minimal hashtags",
  },
  vk: {
    maxChars: 4096,
    maxHashtags: 10,
    hashtagsAllowed: true,
    emojiAllowed: true,
    ctaStyle: "link",
    voiceNotes:
      "Russian language preferred, warm community tone, 3–5 sentences, 5–10 hashtags, link or repost CTA",
  },
  telegram: {
    maxChars: 4096,
    maxHashtags: 5,
    hashtagsAllowed: true,
    emojiAllowed: true,
    ctaStyle: "link",
    voiceNotes:
      "Concise, punchy, 2–3 sentences max, bold key phrases with Markdown, CTA button link at bottom, minimal hashtags",
  },
  linkedin: {
    maxChars: 3000,
    maxHashtags: 5,
    hashtagsAllowed: true,
    emojiAllowed: false,
    ctaStyle: "none",
    voiceNotes:
      "Professional, thought-leadership tone, NO hashtags inline (append 3 at very end), no emoji, story-driven, 150–300 words",
  },
  youtube: {
    maxChars: 5000,
    maxHashtags: 15,
    hashtagsAllowed: true,
    emojiAllowed: true,
    ctaStyle: "comment",
    voiceNotes:
      "Include #Shorts mandatory, keyword-rich description, subscribe CTA, 3–5 relevant hashtags in title area",
  },
  pinterest: {
    maxChars: 500,
    maxHashtags: 20,
    hashtagsAllowed: true,
    emojiAllowed: false,
    ctaStyle: "link",
    voiceNotes:
      "Inspirational, keyword-dense, product/lifestyle focus, 10–20 hashtags, no emoji",
  },
};

export function getRules(platform: Platform): PlatformRules {
  return RULES[platform];
}

export function truncateCaption(caption: string, platform: Platform): string {
  const { maxChars } = getRules(platform);
  if (caption.length <= maxChars) return caption;
  return caption.slice(0, maxChars - 3) + "...";
}

export function enforceHashtagLimit(
  caption: string,
  platform: Platform
): string {
  const { maxHashtags } = getRules(platform);
  const tagRegex = /#[\w\u0400-\u04FF]+/g;
  const tags = caption.match(tagRegex) ?? [];
  if (tags.length <= maxHashtags) return caption;

  // Keep only the first maxHashtags hashtags
  let count = 0;
  return caption.replace(tagRegex, (tag) => {
    if (count < maxHashtags) {
      count++;
      return tag;
    }
    return "";
  });
}

export function optimizeCaption(caption: string, platform: Platform): string {
  let result = enforceHashtagLimit(caption, platform);
  result = truncateCaption(result, platform);
  // Collapse excessive whitespace left by tag removal
  result = result.replace(/  +/g, " ").trim();
  return result;
}

export function buildSystemPrompt(platform: Platform): string {
  const r = getRules(platform);
  return (
    `You are a professional social media copywriter. ` +
    `Platform: ${platform.toUpperCase()}. ` +
    `Rules: max ${r.maxChars} chars, max ${r.maxHashtags} hashtags, ` +
    `emoji ${r.emojiAllowed ? "allowed" : "NOT allowed"}, ` +
    `CTA style: ${r.ctaStyle}. ` +
    `Voice: ${r.voiceNotes}. ` +
    `Output ONLY the final caption text, no preamble.`
  );
}
