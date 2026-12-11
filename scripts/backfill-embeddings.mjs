import dotenv from "dotenv";
import path from "path";
import mongoose from "mongoose";
import OpenAI from "openai";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const EMBEDDING_MODEL =
  process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";

async function backfill() {
  if (!process.env.MONGODB_URI) {
    throw new Error("Missing MONGODB_URI environment variable.");
  }
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("Missing OPENAI_API_KEY environment variable.");
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  await mongoose.connect(process.env.MONGODB_URI, { bufferCommands: false });
  const collection = mongoose.connection.db.collection("contents");

  const contents = await collection.find({}).toArray();
  console.log(`Found ${contents.length} content documents in MongoDB.`);

  let updatedDocs = 0;
  let embeddedChunks = 0;

  for (const doc of contents) {
    const chunks = doc.chunks ?? [];
    if (chunks.length === 0) {
      console.log(`Skipping "${doc.title}" (no chunks).`);
      continue;
    }

    const needsEmbedding = chunks.some(
      (c) => !Array.isArray(c.embedding) || c.embedding.length === 0,
    );

    if (!needsEmbedding) {
      console.log(`Skipping "${doc.title}" (already embedded).`);
      continue;
    }

    const textsToEmbed = chunks.map(
      (chunk) =>
        `Title: ${doc.title}\nTopic: ${chunk.topic || "General"}\n\n${chunk.text}`,
    );

    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: textsToEmbed,
    });

    const sorted = response.data.sort((a, b) => a.index - b.index);
    const updatedChunks = chunks.map((chunk, idx) => ({
      ...chunk,
      embedding: sorted[idx]?.embedding ?? chunk.embedding ?? [],
    }));

    await collection.updateOne(
      { _id: doc._id },
      { $set: { chunks: updatedChunks } },
    );

    updatedDocs += 1;
    embeddedChunks += updatedChunks.length;
    console.log(
      `Embedded ${updatedChunks.length} chunks for "${doc.title}".`,
    );
  }

  console.log(
    `\nDone! Updated ${updatedDocs} documents (${embeddedChunks} chunks total).`,
  );
  await mongoose.disconnect();
}

backfill().catch((err) => {
  console.error("Backfill failed:", err);
  process.exit(1);
});
