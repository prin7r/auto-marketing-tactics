/**
 * icp-embedder.ts
 * Generate and store an ICP (Ideal Customer Profile) embedding vector using
 * OpenAI text-embedding-3-large. Compute cosine similarity between each
 * account description and the ICP vector for semantic ICP matching.
 *
 * Usage:
 *   # Generate ICP embedding and store in Postgres:
 *   deno run --allow-env --allow-net ai-scripts/icp-embedder.ts --init
 *
 *   # Score all accounts in Postgres against stored ICP:
 *   deno run --allow-env --allow-net ai-scripts/icp-embedder.ts --score-all
 *
 *   # Score a single domain:
 *   deno run --allow-env --allow-net ai-scripts/icp-embedder.ts --domain=example.com
 *
 * Model: text-embedding-3-large (3072 dimensions)
 * Cost: ~$0.13 per 1M tokens (2026)
 */

import OpenAI from "npm:openai@^4.52.0";
import { Client as PgClient } from "npm:pg@^8.12.0";

// ── Types ──────────────────────────────────────────────────────────────────

export type EmbeddingVector = number[];

export interface IcpProfile {
  id: string;
  description: string;
  embedding: EmbeddingVector;
  model: string;
  created_at: Date;
}

export interface AccountEmbeddingResult {
  domain: string;
  company_name: string;
  similarity: number; // cosine similarity 0-1
  icp_embedding_similarity: number; // same, alias for account-scorer.ts
}

// ── Config ─────────────────────────────────────────────────────────────────

const OPENAI_MODEL = "text-embedding-3-large";
const EMBEDDING_DIMENSIONS = 3072;

// Default ICP description — override via COMPANY_ICP_DESCRIPTION env var
const DEFAULT_ICP = `
  Mid-market B2B SaaS company in fintech, insurtech, proptech, or adjacent vertical software.
  Company size: 50 to 2000 employees. Annual revenue $5M to $100M.
  Currently using or evaluating marketing automation, CRM, or sales engagement tools.
  Based in United States, United Kingdom, or Western Europe.
  Growth-stage: Series A to Series C, actively hiring in sales and marketing.
  Decision-makers: CMO, VP Marketing, Head of Demand Gen, VP Sales, Revenue Operations.
  Pain points: manual lead scoring, disconnected marketing stack, poor pipeline visibility,
  need to identify anonymous website visitors and prioritize outbound outreach.
`;

// ── Embedding Utilities ────────────────────────────────────────────────────

/**
 * Compute cosine similarity between two vectors.
 * Returns value in [0, 1] where 1 = identical direction.
 */
export function cosineSimilarity(a: EmbeddingVector, b: EmbeddingVector): number {
  if (a.length !== b.length) {
    throw new Error(`[ICP_EMBEDDER] Dimension mismatch: ${a.length} vs ${b.length}`);
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dotProduct / denominator;
}

/**
 * Build a text description of an account for embedding.
 * More detail = better semantic match.
 */
export function buildAccountDescription(account: {
  company_name?: string;
  domain?: string;
  industry?: string;
  employee_count?: number;
  technologies?: string[];
  keywords?: string[];
  annual_revenue?: string;
  location_country?: string;
}): string {
  const parts: string[] = [];

  if (account.company_name) parts.push(`Company: ${account.company_name}`);
  if (account.domain) parts.push(`Website: ${account.domain}`);
  if (account.industry) parts.push(`Industry: ${account.industry}`);
  if (account.employee_count) parts.push(`Employees: ~${account.employee_count}`);
  if (account.annual_revenue) parts.push(`Revenue: ${account.annual_revenue}`);
  if (account.location_country) parts.push(`Country: ${account.location_country}`);
  if (account.technologies?.length) {
    parts.push(`Technology stack: ${account.technologies.slice(0, 10).join(", ")}`);
  }
  if (account.keywords?.length) {
    parts.push(`Keywords: ${account.keywords.slice(0, 10).join(", ")}`);
  }

  return parts.join(". ");
}

// ── OpenAI Embedding Client ────────────────────────────────────────────────

export class IcpEmbedder {
  private openai: OpenAI;
  private db: PgClient;

  constructor() {
    this.openai = new OpenAI({
      apiKey: Deno.env.get("OPENAI_API_KEY") ?? "",
    });
    this.db = new PgClient({
      connectionString: Deno.env.get("DATABASE_URL") ?? "",
    });
  }

  async connect(): Promise<void> {
    await this.db.connect();
  }

  async disconnect(): Promise<void> {
    await this.db.end();
  }

  /**
   * Call OpenAI text-embedding-3-large for a text string.
   * Returns a 3072-dimension float array.
   */
  async embed(text: string): Promise<EmbeddingVector> {
    const response = await this.openai.embeddings.create({
      model: OPENAI_MODEL,
      input: text.slice(0, 8000), // model context limit guard
    });

    const vector = response.data[0]?.embedding;
    if (!vector || vector.length !== EMBEDDING_DIMENSIONS) {
      throw new Error(
        `[ICP_EMBEDDER] Unexpected embedding dimensions: ${vector?.length} (expected ${EMBEDDING_DIMENSIONS})`
      );
    }

    return vector;
  }

  /**
   * Generate ICP embedding and store in Postgres icp_profiles table.
   * Call once on setup, then re-run whenever ICP description changes.
   */
  async initIcpEmbedding(profileId = "default"): Promise<IcpProfile> {
    const description = Deno.env.get("COMPANY_ICP_DESCRIPTION") ?? DEFAULT_ICP;

    console.info(`[ICP_EMBEDDER] Generating ICP embedding with ${OPENAI_MODEL}...`);
    const embedding = await this.embed(description);

    await this.db.query(
      `INSERT INTO icp_profiles (id, description, embedding, model, created_at)
       VALUES ($1, $2, $3::float8[], $4, NOW())
       ON CONFLICT (id)
       DO UPDATE SET description = EXCLUDED.description,
                     embedding = EXCLUDED.embedding,
                     model = EXCLUDED.model,
                     created_at = NOW()`,
      [profileId, description.trim(), JSON.stringify(embedding), OPENAI_MODEL]
    );

    console.info(`[ICP_EMBEDDER] ICP profile '${profileId}' stored in Postgres`);
    return { id: profileId, description, embedding, model: OPENAI_MODEL, created_at: new Date() };
  }

  /**
   * Load stored ICP embedding from Postgres.
   */
  async loadIcpEmbedding(profileId = "default"): Promise<EmbeddingVector | null> {
    const { rows } = await this.db.query<{ embedding: string }>(
      "SELECT embedding FROM icp_profiles WHERE id = $1 LIMIT 1",
      [profileId]
    );

    if (!rows.length) {
      console.warn(`[ICP_EMBEDDER] ICP profile '${profileId}' not found — run with --init first`);
      return null;
    }

    // Postgres returns float8[] as a JS array directly via pg driver
    return rows[0].embedding as unknown as EmbeddingVector;
  }

  /**
   * Score a single account's text description against stored ICP.
   * Returns cosine similarity 0-1.
   */
  async scoreAccount(
    account: Parameters<typeof buildAccountDescription>[0],
    icpEmbedding: EmbeddingVector
  ): Promise<number> {
    const text = buildAccountDescription(account);
    if (!text.trim()) {
      console.warn(`[ICP_EMBEDDER] Empty account description for domain: ${account.domain}`);
      return 0;
    }

    const accountEmbedding = await this.embed(text);
    const similarity = cosineSimilarity(icpEmbedding, accountEmbedding);

    console.debug(`[ICP_EMBEDDER] ${account.company_name} (${account.domain}): similarity=${similarity.toFixed(4)}`);
    return similarity;
  }

  /**
   * Score all accounts in Postgres and write back icp_embedding_similarity.
   * Processes in batches of 20 to respect OpenAI rate limits.
   */
  async scoreAllAccounts(profileId = "default", batchSize = 20): Promise<AccountEmbeddingResult[]> {
    const icpEmbedding = await this.loadIcpEmbedding(profileId);
    if (!icpEmbedding) throw new Error("[ICP_EMBEDDER] No ICP embedding found — run --init first");

    const { rows } = await this.db.query<{
      domain: string;
      company_name: string;
      industry?: string;
      employee_count?: number;
      technologies?: string[];
      keywords?: string[];
    }>(
      `SELECT domain, company_name, industry, employee_count, technologies, keywords
       FROM accounts
       WHERE icp_embedding_similarity IS NULL
          OR last_seen_at > last_scored_at
       LIMIT 500`
    );

    console.info(`[ICP_EMBEDDER] Scoring ${rows.length} accounts against ICP`);
    const results: AccountEmbeddingResult[] = [];

    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize);
      const batchResults = await Promise.allSettled(
        batch.map(async (account) => {
          const similarity = await this.scoreAccount(account, icpEmbedding);
          return { ...account, similarity, icp_embedding_similarity: similarity };
        })
      );

      for (const result of batchResults) {
        if (result.status === "fulfilled") {
          const r = result.value;
          // Write back to Postgres
          await this.db.query(
            "UPDATE accounts SET icp_embedding_similarity = $1 WHERE domain = $2",
            [r.similarity, r.domain]
          );
          results.push(r);
        } else {
          console.error(`[ICP_EMBEDDER] Batch item failed:`, result.reason);
        }
      }

      // Rate limit guard: 3,000 RPM limit on text-embedding-3-large (2026)
      if (i + batchSize < rows.length) {
        await new Promise((r) => setTimeout(r, 500));
      }
    }

    console.info(`[ICP_EMBEDDER] Scored and wrote ${results.length} accounts`);
    return results;
  }
}

// ── CLI entrypoint ─────────────────────────────────────────────────────────

if (import.meta.main) {
  const args = Deno.args;
  const embedder = new IcpEmbedder();
  await embedder.connect();

  if (args.includes("--init")) {
    await embedder.initIcpEmbedding();
  } else if (args.includes("--score-all")) {
    const results = await embedder.scoreAllAccounts();
    const topMatches = results
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 10);
    console.info("[ICP_EMBEDDER] Top 10 ICP matches:");
    for (const m of topMatches) {
      console.info(`  ${m.company_name} (${m.domain}): ${(m.similarity * 100).toFixed(1)}%`);
    }
  } else if (args.some((a) => a.startsWith("--domain="))) {
    const domain = args.find((a) => a.startsWith("--domain="))?.split("=")[1];
    if (!domain) { console.error("Usage: --domain=example.com"); Deno.exit(1); }
    const icpEmbedding = await embedder.loadIcpEmbedding();
    if (icpEmbedding) {
      const similarity = await embedder.scoreAccount({ domain }, icpEmbedding);
      console.info(`ICP similarity for ${domain}: ${(similarity * 100).toFixed(1)}%`);
    }
  } else {
    console.info("Usage:\n  --init        Generate + store ICP embedding\n  --score-all   Score all accounts in Postgres\n  --domain=X    Score a single domain");
  }

  await embedder.disconnect();
}
