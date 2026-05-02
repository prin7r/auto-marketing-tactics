/**
 * Pitch Personalizer Worker — Claude Sonnet 4.6 drafts pitches using journalist's recent beat
 * Job: "personalize-pitch"
 */

import { Worker, Job } from "bullmq";
import Redis from "ioredis";
import { Pool } from "pg";
import { AnthropicClient } from "../clients/anthropic.js";
import { MuckRackClient } from "../clients/muckrack.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger().child({ module: "worker:pitch-personalizer" });

export interface PersonalizePitchJob {
  journalistId: string;
  companyName: string;
  announcementSummary: string;
  announcementRef?: string;
  language?: "en" | "ru" | "bilingual";
}

export function createPitchPersonalizerWorker(opts: {
  redis: Redis;
  db: Pool;
  anthropic: AnthropicClient;
  muckrack: MuckRackClient;
}): Worker {
  return new Worker<PersonalizePitchJob>(
    "personalize-pitch",
    async (job: Job<PersonalizePitchJob>) => {
      const { journalistId, companyName, announcementSummary, announcementRef, language } = job.data;

      // Load journalist from local DB
      let jResult = await opts.db.query(
        "SELECT * FROM journalists WHERE id = $1",
        [journalistId]
      );

      // Fallback: fetch from Muck Rack if not cached
      if (jResult.rows.length === 0) {
        const j = await opts.muckrack.getJournalist(journalistId);
        if (!j) {
          throw new Error(`Journalist ${journalistId} not found in Muck Rack`);
        }
        await opts.db.query(
          `INSERT INTO journalists (id, name, outlet, email, beat, twitter_handle, linkedin_url,
              audience_size, location, recent_articles)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
           ON CONFLICT (id) DO UPDATE SET updated_at = NOW()`,
          [j.id, j.name, j.outlet, j.email ?? null, j.beat, j.twitterHandle ?? null, j.linkedinUrl ?? null, j.audienceSize ?? null, j.location ?? null, JSON.stringify(j.recentArticles)]
        );
        jResult = await opts.db.query("SELECT * FROM journalists WHERE id = $1", [journalistId]);
      }

      const journalist = jResult.rows[0]!;
      const recentArticles: { title: string; url: string }[] = Array.isArray(journalist.recent_articles)
        ? journalist.recent_articles
        : JSON.parse(journalist.recent_articles as string ?? "[]");

      // Generate pitch via Claude Sonnet 4.6
      const pitch = await opts.anthropic.personalizeJournalistPitch({
        journalistName: journalist.name as string,
        outletName: journalist.outlet as string,
        beat: (journalist.beat as string[]) ?? [],
        recentArticles,
        companyName,
        announcementSummary,
        language: language ?? "en",
      });

      // Save to pitches table
      const result = await opts.db.query(
        `INSERT INTO pitches (journalist_id, journalist_name, outlet, subject, body, language, announcement_ref)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         RETURNING id`,
        [
          journalistId,
          journalist.name,
          journalist.outlet,
          pitch.subject,
          pitch.body,
          language ?? "en",
          announcementRef ?? null,
        ]
      );

      log.info(
        { pitchId: result.rows[0]!.id, journalist: journalist.name, subject: pitch.subject },
        "pitch personalized and saved"
      );

      return { pitchId: result.rows[0]!.id, subject: pitch.subject };
    },
    {
      connection: opts.redis,
      concurrency: 3,
    }
  );
}
