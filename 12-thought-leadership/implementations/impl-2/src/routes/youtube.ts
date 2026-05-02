import { FastifyInstance } from "fastify";
import { z } from "zod";
import fs from "fs";
import path from "path";
import os from "os";
import { uploadVideo } from "../clients/youtube.js";
import { getDb } from "../lib/db.js";
import crypto from "crypto";

export async function youtubeRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /youtube/upload
   * Multipart upload: video file + metadata → YouTube Data API v3.
   */
  app.post("/youtube/upload", async (req, reply) => {
    const parts = req.parts();
    let videoTmpPath: string | null = null;
    let title = "";
    let description = "";
    let tags: string[] = [];
    let privacyStatus: "public" | "private" | "unlisted" = "public";

    for await (const part of parts) {
      if (part.type === "file" && part.fieldname === "video") {
        const ext = path.extname(part.filename ?? ".mp4");
        const tmpFile = path.join(os.tmpdir(), `tl-yt-${Date.now()}${ext}`);
        const stream = fs.createWriteStream(tmpFile);
        await new Promise<void>((resolve, reject) => {
          part.file.pipe(stream).on("finish", resolve).on("error", reject);
        });
        videoTmpPath = tmpFile;
      } else if (part.type === "field") {
        if (part.fieldname === "title") title = part.value as string;
        if (part.fieldname === "description") description = part.value as string;
        if (part.fieldname === "tags") tags = (part.value as string).split(",").map((t) => t.trim());
        if (part.fieldname === "privacyStatus") {
          privacyStatus = part.value as typeof privacyStatus;
        }
      }
    }

    if (!videoTmpPath || !title) {
      return reply.status(400).send({ error: "video file and title are required" });
    }

    try {
      const result = await uploadVideo({
        filePath: videoTmpPath,
        title,
        description,
        tags,
        privacyStatus,
      });

      const db = await getDb();
      const videoDbId = crypto.randomUUID();
      await db.query(
        `INSERT INTO posts (post_id, title, content, platforms, created_at)
         VALUES ($1, $2, $3, ARRAY['youtube'], NOW())`,
        [videoDbId, title, description]
      );

      return reply.status(201).send({
        videoId: result.videoId,
        url: result.url,
        status: "uploaded",
      });
    } finally {
      if (videoTmpPath && fs.existsSync(videoTmpPath)) {
        fs.unlinkSync(videoTmpPath);
      }
    }
  });
}
