import { Worker, Job } from "bullmq";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";
import { generateText } from "../clients/anthropic.js";
import { buildShowNotesPrompt } from "../lib/prompts.js";
import { getDb } from "../lib/db.js";

export interface PodcastTranscoderJob {
  episodeId: string;
  transistorEpisodeId: string;
  title: string;
  transcript?: string; // pre-supplied if available
  audioUrl?: string;
}

/**
 * Podcast transcoder worker — after Transistor upload, generates show notes
 * using Claude Sonnet 4.6 and stores them in podcast_episodes table.
 *
 * Transcription: supply `transcript` directly (from Whisper or any STT service).
 * This worker does NOT bundle a Whisper call — keep STT as a separate step.
 */
export function startPodcastTranscoderWorker(): Worker {
  const worker = new Worker<PodcastTranscoderJob>(
    "podcast-transcode",
    async (job: Job<PodcastTranscoderJob>) => {
      const { episodeId, transistorEpisodeId, title, transcript } = job.data;
      const db = await getDb();

      logger.info({ episodeId, title }, "[PODCAST] Generating show notes");

      if (!transcript || transcript.trim().length < 100) {
        logger.warn({ episodeId }, "[PODCAST] No transcript provided — skipping show notes");
        return;
      }

      const prompt = buildShowNotesPrompt(title, transcript);
      const showNotes = await generateText({
        system: "You are a professional podcast producer who writes concise, engaging show notes.",
        userMessage: prompt,
      });

      await db.query(
        `UPDATE podcast_episodes
         SET show_notes = $1, show_notes_generated_at = NOW()
         WHERE episode_id = $2`,
        [showNotes, episodeId]
      );

      logger.info({ episodeId, transistorEpisodeId }, "[PODCAST] Show notes stored");
      return { episodeId, showNotesLength: showNotes.length };
    },
    {
      connection: { url: env.REDIS_URL },
      concurrency: 2,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "[PODCAST] Job failed");
  });

  return worker;
}
