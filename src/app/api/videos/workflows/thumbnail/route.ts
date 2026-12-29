import { db } from "@/db";
import { videos } from "@/db/schema";
import { serve } from "@upstash/workflow/nextjs"
import { and, eq } from "drizzle-orm";
import { UTApi, UTFile } from "uploadthing/server";


interface InputType {
    userId:string;
    videoId:string;
    prompt:string;
};

// Image generation can take a minute or more.
export const maxDuration = 300;

export const { POST } = serve(
  async (context) => {
    const utapi = new UTApi();
    const input = context.requestPayload as InputType;
    const { videoId, userId, prompt } = input;

    const video = await context.run("get-video", async () => {
        const [existingVideo] = await db
            .select()
            .from(videos)
            .where(and(
                eq(videos.id, videoId),
                eq(videos.userId, userId)
            ));

            if(!existingVideo) {
                throw new Error("Not found")
            }
            return existingVideo;
    });

    // Generate and upload in one step: the image comes back as base64, which is
    // too large to pass between workflow steps.
    const uploadedThumbnail = await context.run("generate-thumbnail", async () => {
      const response = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-image-2",
          prompt,
          n: 1,
          size: "1536x1024",
          quality: "medium",
          output_format: "jpeg",
        }),
      });

      if (!response.ok) {
        throw new Error(`Image generation failed: ${await response.text()}`);
      }

      const image = (await response.json()) as { data: { b64_json: string }[] };
      const file = new UTFile(
        [Buffer.from(image.data[0].b64_json, "base64")],
        `thumbnail-${videoId}.jpg`,
        { type: "image/jpeg" }
      );

      const { data } = await utapi.uploadFiles(file);

      if (!data) {
        throw new Error("Thumbnail upload failed");
      }

      return { key: data.key, url: data.ufsUrl };
    });

    await context.run("update-video", async() => {
      await db
       .update(videos)
       .set({ 
            thumbnailKey: uploadedThumbnail.key,
            thumbnailUrl: uploadedThumbnail.url
        })
       .where(and(
        eq(videos.id, video.id),
        eq(videos.userId, video.userId)
      ))

    })

    await context.run("delete-old-thumbnail", async () => {
      if (video.thumbnailKey) {
        await utapi.deleteFiles(video.thumbnailKey);
      }
    });
  }
)