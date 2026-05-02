/**
 * internal-linker.ts — Embedding-based Internal Link Suggestion Engine
 * Uses OpenAI text-embedding-3-large to find semantically similar published articles
 * and suggests internal link placements in new draft content.
 *
 * Usage:
 *   deno run --allow-env --allow-net --allow-read ai-scripts/internal-linker.ts \
 *     --draft-file path/to/draft.md \
 *     --draft-title "Your Article Title" \
 *     --top-k 5
 */

import { Client as PgClient } from "https://deno.land/x/postgres@v0.19.3/mod.ts";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Publication {
  id: string;
  title: string;
  slug: string;
  url: string;
  excerpt: string;
  embedding?: number[];
}

interface LinkSuggestion {
  targetTitle: string;
  targetUrl: string;
  targetSlug: string;
  similarity: number;
  anchorTextSuggestions: string[];
  contextSnippet: string;
  placement: "intro" | "body" | "conclusion";
}

interface InternalLinkReport {
  draftTitle: string;
  suggestionsCount: number;
  suggestions: LinkSuggestion[];
  processedAt: string;
}

// ─── Embedding via OpenAI API ─────────────────────────────────────────────────

async function embedText(
  text: string,
  apiKey: string,
  model = "text-embedding-3-large"
): Promise<number[]> {
  const resp = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      input: text.slice(0, 8000), // text-embedding-3-large supports up to 8191 tokens
    }),
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`[INTERNAL_LINKER_DEBUG] Embedding API error ${resp.status}: ${err}`);
  }

  const data = await resp.json();
  return data.data?.[0]?.embedding as number[];
}

// ─── Cosine similarity ────────────────────────────────────────────────────────

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

// ─── Fetch publications from PostgreSQL ──────────────────────────────────────

async function fetchPublications(
  pgConnStr: string,
  excludeSlug?: string
): Promise<Publication[]> {
  const client = new PgClient(pgConnStr);
  await client.connect();

  try {
    const result = await client.queryObject<{
      id: string;
      title: string;
      slug: string;
      url: string;
      excerpt: string;
      embedding_json: string | null;
    }>(
      `SELECT id::text, title, slug, url, excerpt, embedding_json
       FROM publications
       WHERE status = 'published'
         AND ($1::text IS NULL OR slug != $1)
       ORDER BY published_at DESC
       LIMIT 200`,
      [excludeSlug ?? null]
    );

    return result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      url: row.url,
      excerpt: row.excerpt,
      embedding: row.embedding_json
        ? (JSON.parse(row.embedding_json) as number[])
        : undefined,
    }));
  } finally {
    await client.end();
  }
}

// ─── Upsert embedding for a publication ──────────────────────────────────────

async function upsertEmbedding(
  pgConnStr: string,
  pubId: string,
  embedding: number[]
): Promise<void> {
  const client = new PgClient(pgConnStr);
  await client.connect();
  try {
    await client.queryObject(
      `UPDATE publications SET embedding_json = $1 WHERE id = $2`,
      [JSON.stringify(embedding), pubId]
    );
  } finally {
    await client.end();
  }
}

// ─── Extract context snippets from draft ─────────────────────────────────────

function extractContextSnippets(
  draftText: string,
  windowSize = 150
): Array<{ text: string; placement: "intro" | "body" | "conclusion" }> {
  const paragraphs = draftText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 50 && !p.startsWith("#"));

  return paragraphs.map((para, idx) => {
    const placement: "intro" | "body" | "conclusion" =
      idx === 0
        ? "intro"
        : idx >= paragraphs.length - 2
        ? "conclusion"
        : "body";

    const snippet =
      para.length > windowSize ? para.slice(0, windowSize) + "..." : para;

    return { text: snippet, placement };
  });
}

// ─── Generate anchor text suggestions ────────────────────────────────────────

async function generateAnchorTexts(
  targetTitle: string,
  contextSnippet: string,
  apiKey: string
): Promise<string[]> {
  // Use a minimal Claude Haiku 4.5 call for anchor text — very cheap
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5",
      max_tokens: 128,
      messages: [
        {
          role: "user",
          content: `Given this article to link to: "${targetTitle}"
And this context from the draft: "${contextSnippet}"

Suggest 3 natural anchor text phrases (2-5 words each) that would link smoothly in this context.
Return JSON array only: ["phrase1", "phrase2", "phrase3"]`,
        },
      ],
    }),
  });

  if (!resp.ok) return [targetTitle];

  const data = await resp.json();
  const raw = data.content?.[0]?.text || "[]";
  try {
    const match = raw.match(/\[[\s\S]+\]/);
    return match ? (JSON.parse(match[0]) as string[]) : [targetTitle];
  } catch {
    return [targetTitle];
  }
}

// ─── Main link suggestion logic ───────────────────────────────────────────────

async function suggestLinks(
  draftTitle: string,
  draftText: string,
  openaiKey: string,
  anthropicKey: string,
  pgConnStr: string,
  topK = 5
): Promise<InternalLinkReport> {
  console.log(`[INTERNAL_LINKER_DEBUG] Embedding draft: "${draftTitle}"`);

  // Embed the draft content
  const draftEmbedding = await embedText(
    `${draftTitle}\n\n${draftText.slice(0, 6000)}`,
    openaiKey
  );

  console.log(`[INTERNAL_LINKER_DEBUG] Draft embedded (${draftEmbedding.length} dims)`);

  // Fetch published articles
  const pubs = await fetchPublications(pgConnStr);
  console.log(`[INTERNAL_LINKER_DEBUG] Fetched ${pubs.length} published articles from DB`);

  if (pubs.length === 0) {
    console.warn("[INTERNAL_LINKER_DEBUG] No published articles found — cannot suggest links");
    return {
      draftTitle,
      suggestionsCount: 0,
      suggestions: [],
      processedAt: new Date().toISOString(),
    };
  }

  // Ensure all publications have embeddings
  const pubsNeedingEmbedding = pubs.filter((p) => !p.embedding);
  if (pubsNeedingEmbedding.length > 0) {
    console.log(
      `[INTERNAL_LINKER_DEBUG] Computing embeddings for ${pubsNeedingEmbedding.length} articles without cached embeddings...`
    );
    for (const pub of pubsNeedingEmbedding) {
      pub.embedding = await embedText(
        `${pub.title}\n\n${pub.excerpt}`,
        openaiKey
      );
      await upsertEmbedding(pgConnStr, pub.id, pub.embedding);
    }
  }

  // Compute similarities
  const scored = pubs
    .filter((p) => p.embedding && p.embedding.length > 0)
    .map((pub) => ({
      pub,
      similarity: cosineSimilarity(draftEmbedding, pub.embedding!),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK * 2); // get 2x to allow filtering by placement

  console.log(
    `[INTERNAL_LINKER_DEBUG] Top similarity scores: ${scored
      .slice(0, 5)
      .map((s) => `${s.pub.slug}=${s.similarity.toFixed(3)}`)
      .join(", ")}`
  );

  // Extract context snippets from draft
  const snippets = extractContextSnippets(draftText);

  // Build suggestions
  const suggestions: LinkSuggestion[] = [];
  const usedPubIds = new Set<string>();

  for (const { pub, similarity } of scored.slice(0, topK)) {
    if (usedPubIds.has(pub.id)) continue;
    usedPubIds.add(pub.id);

    if (similarity < 0.3) {
      console.log(
        `[INTERNAL_LINKER_DEBUG] Skipping "${pub.slug}" — similarity ${similarity.toFixed(3)} below threshold 0.3`
      );
      continue;
    }

    // Find best placement context for this link
    const bestSnippet = snippets.find((s) => s.placement === "body") || snippets[0];

    const anchorTexts = await generateAnchorTexts(
      pub.title,
      bestSnippet?.text || pub.excerpt,
      anthropicKey
    );

    suggestions.push({
      targetTitle: pub.title,
      targetUrl: pub.url,
      targetSlug: pub.slug,
      similarity: Math.round(similarity * 1000) / 1000,
      anchorTextSuggestions: anchorTexts,
      contextSnippet: bestSnippet?.text || "",
      placement: bestSnippet?.placement || "body",
    });
  }

  return {
    draftTitle,
    suggestionsCount: suggestions.length,
    suggestions,
    processedAt: new Date().toISOString(),
  };
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const args = Deno.args;
  const getArg = (name: string, defaultVal = ""): string => {
    const idx = args.indexOf(`--${name}`);
    return idx >= 0 && args[idx + 1] ? args[idx + 1] : defaultVal;
  };

  const draftFile = getArg("draft-file");
  const draftTitle = getArg("draft-title", "Untitled Draft");
  const topK = parseInt(getArg("top-k", "5"));

  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
  const pgConnStr = Deno.env.get("PG_CONNECTION_STRING");

  if (!openaiKey) {
    console.error("Error: OPENAI_API_KEY not set");
    Deno.exit(1);
  }
  if (!anthropicKey) {
    console.error("Error: ANTHROPIC_API_KEY not set");
    Deno.exit(1);
  }
  if (!pgConnStr) {
    console.error("Error: PG_CONNECTION_STRING not set");
    Deno.exit(1);
  }
  if (!draftFile) {
    console.error("Error: --draft-file is required");
    Deno.exit(1);
  }

  const draftText = await Deno.readTextFile(draftFile);
  console.log(
    `\n[INTERNAL_LINKER_DEBUG] Processing draft: "${draftTitle}" (${draftText.split(/\s+/).length} words)`
  );

  const report = await suggestLinks(
    draftTitle,
    draftText,
    openaiKey,
    anthropicKey,
    pgConnStr,
    topK
  );

  const outputPath = getArg("output");
  if (outputPath) {
    await Deno.writeTextFile(outputPath, JSON.stringify(report, null, 2));
    console.log(`\n[INTERNAL_LINKER_DEBUG] Report saved to: ${outputPath}`);
  } else {
    console.log("\n" + JSON.stringify(report, null, 2));
  }

  console.log(`\nInternal link analysis complete.`);
  console.log(`  Suggestions: ${report.suggestionsCount}`);
  report.suggestions.forEach((s, i) => {
    console.log(
      `  ${i + 1}. "${s.targetTitle}" (similarity: ${s.similarity}, placement: ${s.placement})`
    );
    console.log(`     Anchor texts: ${s.anchorTextSuggestions.join(" | ")}`);
  });
}

main().catch((err) => {
  console.error(`[INTERNAL_LINKER_DEBUG] Fatal: ${err.message}`);
  Deno.exit(1);
});
