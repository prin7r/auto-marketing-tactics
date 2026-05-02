#!/usr/bin/env -S deno run --allow-env --allow-net --allow-read

/**
 * internal-linking.ts — Embeddings-based internal link suggestion engine
 * Uses OpenAI text-embedding-3-large to find semantically related pages
 * for a given new/updated page, ranking by cosine similarity.
 *
 * Usage:
 *   export OPENAI_API_KEY=sk-...
 *   export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/seodb
 *   deno run --allow-env --allow-net --allow-read ai-scripts/internal-linking.ts \
 *     --url "https://yoursite.com/blog/seo-automation" \
 *     --title "SEO Automation Guide" \
 *     --top 10
 */

const EMBEDDING_MODEL = "text-embedding-3-large";
const EMBEDDING_DIMENSIONS = 3072; // text-embedding-3-large default

interface PageRecord {
  id: number;
  url: string;
  title: string;
  h1?: string;
  meta_description?: string;
  embedding?: number[];
}

interface LinkSuggestion {
  source_url: string;
  target_url: string;
  target_title: string;
  similarity: number;
  anchor_text: string;
  placement_hint: string;
}

async function getEmbedding(
  text: string,
  apiKey: string
): Promise<number[]> {
  const resp = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: EMBEDDING_MODEL,
      input: text.slice(0, 8000), // token safety trim
      dimensions: EMBEDDING_DIMENSIONS,
    }),
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`[internal-linking] OpenAI embedding error: ${err}`);
  }

  const data = await resp.json();
  return data.data[0].embedding as number[];
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function fetchPagesFromDB(dbUrl: string): Promise<PageRecord[]> {
  // Use postgres driver via Deno
  const { Client } = await import("npm:pg@8.13.3");
  const client = new Client({ connectionString: dbUrl });
  await client.connect();

  const result = await client.query<PageRecord>(
    `SELECT id, url, title, h1, meta_description, embedding
     FROM pages
     WHERE embedding IS NOT NULL
       AND status = 'indexed'
     ORDER BY updated_at DESC
     LIMIT 5000`
  );

  await client.end();

  return result.rows.map((row) => ({
    ...row,
    embedding: row.embedding
      ? (typeof row.embedding === "string"
          ? JSON.parse(row.embedding)
          : row.embedding) as number[]
      : undefined,
  }));
}

async function storeSuggestions(
  suggestions: LinkSuggestion[],
  dbUrl: string
): Promise<void> {
  const { Client } = await import("npm:pg@8.13.3");
  const client = new Client({ connectionString: dbUrl });
  await client.connect();

  for (const s of suggestions) {
    await client.query(
      `INSERT INTO internal_link_suggestions
         (source_url, target_url, target_title, similarity, anchor_text, placement_hint, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT (source_url, target_url)
       DO UPDATE SET similarity = EXCLUDED.similarity, anchor_text = EXCLUDED.anchor_text, updated_at = NOW()`,
      [s.source_url, s.target_url, s.target_title, s.similarity, s.anchor_text, s.placement_hint]
    );
  }

  await client.end();
}

function buildPageText(page: PageRecord): string {
  return [page.title, page.h1, page.meta_description]
    .filter(Boolean)
    .join(" | ");
}

function suggestAnchorText(targetTitle: string, similarity: number): string {
  // Heuristic: use title if very similar, otherwise truncate to key phrase
  if (similarity > 0.88) return targetTitle;
  const words = targetTitle.split(" ").slice(0, 5).join(" ");
  return words;
}

function placementHint(similarity: number): string {
  if (similarity >= 0.90) return "Intro paragraph or key definition section — very high relevance";
  if (similarity >= 0.80) return "Related reading callout box or mid-article 'see also'";
  if (similarity >= 0.70) return "Footer 'related articles' section";
  return "Low relevance — consider omitting";
}

async function main() {
  const openAiKey = Deno.env.get("OPENAI_API_KEY");
  const dbUrl = Deno.env.get("DATABASE_URL");

  if (!openAiKey) {
    console.error("[internal-linking] OPENAI_API_KEY not set");
    Deno.exit(1);
  }
  if (!dbUrl) {
    console.error("[internal-linking] DATABASE_URL not set");
    Deno.exit(1);
  }

  const args = Deno.args;
  const getArg = (flag: string): string | undefined => {
    const idx = args.indexOf(flag);
    return idx !== -1 ? args[idx + 1] : undefined;
  };

  const sourceUrl = getArg("--url");
  const sourceTitle = getArg("--title") || sourceUrl || "Untitled";
  const sourceContent = getArg("--content") || sourceTitle;
  const topN = parseInt(getArg("--top") || "10", 10);

  if (!sourceUrl) {
    console.error("[internal-linking] --url is required");
    Deno.exit(1);
  }

  console.error(`[internal-linking] Fetching pages from DB...`);
  const pages = await fetchPagesFromDB(dbUrl);
  console.error(`[internal-linking] Loaded ${pages.length} pages with embeddings`);

  console.error(`[internal-linking] Generating embedding for source page...`);
  const inputText = `${sourceTitle} ${sourceContent}`.slice(0, 8000);
  const sourceEmbedding = await getEmbedding(inputText, openAiKey);

  // Compute similarities
  const scored = pages
    .filter((p) => p.url !== sourceUrl && p.embedding)
    .map((p) => ({
      page: p,
      similarity: cosineSimilarity(sourceEmbedding, p.embedding!),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topN);

  const suggestions: LinkSuggestion[] = scored.map(({ page, similarity }) => ({
    source_url: sourceUrl,
    target_url: page.url,
    target_title: page.title,
    similarity: Math.round(similarity * 10000) / 10000,
    anchor_text: suggestAnchorText(page.title, similarity),
    placement_hint: placementHint(similarity),
  }));

  // Store in DB
  if (suggestions.length > 0) {
    await storeSuggestions(suggestions, dbUrl);
    console.error(`[internal-linking] Stored ${suggestions.length} suggestions in DB`);
  }

  // Print results to stdout
  console.log(JSON.stringify({ source_url: sourceUrl, suggestions }, null, 2));

  // Human-readable summary to stderr
  console.error("\n--- Top Internal Link Suggestions ---");
  for (const s of suggestions) {
    console.error(
      `  [${(s.similarity * 100).toFixed(1)}%] ${s.anchor_text} → ${s.target_url}`
    );
    console.error(`         ${s.placement_hint}`);
  }
}

await main();
