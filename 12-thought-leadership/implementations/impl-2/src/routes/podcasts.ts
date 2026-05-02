import { FastifyInstance } from "fastify";
import { Queue } from "bullmq";
import { z } from "zod";
import fs from "fs";
import path from "path";
import os from "os";
import { env } from "../config.js";
import { getDb } from "../lib/db.js";
import { uploadEpisode } from "../clients/transistor.js";
import crypto from "crypto";

export async function podcastsRoutes(app: FastifyInstance): Promise<void> {
  const transcoderQueue = new Queue("podcast-transcode", { connection: { url: env.REDIS_URL } });

  /**
   * POST /podcasts/episode
   * Multipart upload: audio file + metadata.
   * Uploads to Transistor.fm, creates episode record, enqueues show notes generation.
   */
  app.post("/podcasts/episode", async (req, reply) => {
    const parts = req.parts();
    let audioTmpPath: string | null = null;
    let title = "";
    let description = "";
    let transcript = "";
    let episodeNumber: number | undefined;

    for await (const part of parts) {
      if (part.type === "file" && part.fieldname === "audio") {
        const tmpFile = path.join(os.tmpdir(), `tl-podcast-${Date.now()}-${part.filename}`);
        const stream = fs.createWriteStream(tmpFile);
        await new Promise<void>((resolve, reject) => {
          part.file.pipe(stream).on("finish", resolve).on("error", reject);
        });
        audioTmpPath = tmpFile;
      } else if (part.type === "field") {
        if (part.fieldname === "title") title = part.value as string;
        if (part.fieldname === "description") description = part.value as string;
        if (part.fieldname === "transcript") transcript = part.value as string;
        if (part.fieldname === "episodeNumber") episodeNumber = parseInt(part.value as string, 10);
      }
    }

    if (!audioTmpPath || !title) {
      return reply.status(400).send({ error: "audio file and title are required" });
    }

    const episodeId = crypto.randomUUID();
    const db = await getDb();

    try {
      const transistorResult = await uploadEpisode({
        audioFilePath: audioTmpPath,
        title,
        description,
        number: episodeNumber,
      });

      await db.query(
        `INSERT INTO podcast_episodes (episode_id, transistor_episode_id, title, description, audio_url, share_url, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
        [episodeId, transistorResult.episodeId, title, description, transistorResult.audioUrl, transistorResult.shareUrl]
      );

      // Enqueue show-notes generation
      await transcoderQueue.add(
        "show-notes",
        { episodeId, transistorEpisodeId: transistorResult.episodeId, title, transcript },
        { removeOnComplete: 50 }
      );

      return reply.status(201).send({
        episodeId,
        transistorEpisodeId: transistorResult.episodeId,
        shareUrl: transistorResult.shareUrl,
        status: "uploaded",
      });
    } finally {
      // Clean up temp file
      if (audioTmpPath && fs.existsSync(audioTmpPath)) {
        fs.unlinkSync(audioTmpPath);
      }
    }
  });

  /**
   * GET /podcasts/episodes — list episodes with show notes status
   */
  app.get("/podcasts/episodes", async (_req, reply) => {
    const db = await getDb();
    const { rows } = await db.query(
      `SELECT episode_id, transistor_episode_id, title, share_url,
              show_notes IS NOT NULL AS has_show_notes, created_at
       FROM podcast_episodes ORDER BY created_at DESC LIMIT 20`
    );
    return reply.send({ episodes: rows });
  });
}
