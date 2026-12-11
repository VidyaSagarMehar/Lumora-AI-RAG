import AIResponse from "@/models/AIResponse";
import Content from "@/models/Content";
import Doubt from "@/models/Doubt";
import { connectToDatabase } from "@/lib/mongodb";
import {
  OPENAI_CHAT_MODEL,
  OPENAI_EMBEDDING_MODEL,
  getOpenAIClient,
} from "@/lib/openai";
import type { RecommendedResource } from "@/types";

const RAG_CONFIDENCE_THRESHOLD = 0.45;
const FOLLOW_UP_RAG_THRESHOLD = 0.22;
const BOT_MENTOR_ID = "000000000000000000000000";

function isCasualConversation(message: string): boolean {
  const cleaned = message
    .toLowerCase()
    .replace(/[^\w\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return false;
  }

  const withoutGreeting = cleaned
    .replace(
      /^(?:hi+|hello+|hey+|hiya|yo|greetings|good\s+(?:morning|afternoon|evening|night))\b\s*/,
      "",
    )
    .replace(/\b(?:there|lumora|ai|bot|assistant|friend)\s*$/, "")
    .trim();

  if (!withoutGreeting) {
    return true;
  }

  return /^(?:how\s+are\s+you(?:\s+(?:doing|today))?|how's\s+it\s+going|what's\s+up|whats\s+up|who\s+are\s+you|what\s+can\s+you\s+do|thanks(?:\s+a\s+lot)?|thank\s+you(?:\s+so\s+much)?|thx|ty|ok|okay|cool|great|awesome|nice|got\s+it|bye|goodbye|see\s+(?:ya|you))(?:\s+(?:there|lumora|ai|bot|assistant|friend))?$/.test(
    withoutGreeting,
  );
}

export async function generateAIResponseForDoubt(doubtId: string) {
  await connectToDatabase();

  const openai = getOpenAIClient();

  const doubt = await Doubt.findById(doubtId).lean();
  if (!doubt) throw new Error("Doubt not found.");

  // =========================================================
  // Handle Casual Greetings / Small Talk Directly
  // =========================================================

  if (isCasualConversation(doubt.description)) {
    const completion = await openai.chat.completions.create({
      model: OPENAI_CHAT_MODEL,
      temperature: 0.6,
      messages: [
        {
          role: "system",
          content:
            "You are Lumora AI, a friendly, warm, and helpful AI learning companion. Respond naturally and briefly like a normal conversational AI. Do not give unsolicited definitions, lectures, or bullet-point explanations unless the user asks a topic question.",
        },
        {
          role: "user",
          content: doubt.description,
        },
      ],
    });

    const casualAnswer =
      completion.choices[0]?.message?.content?.trim() ??
      "Hello! How can I help you with your learning today?";

    const storedCasualResponse = await AIResponse.findOneAndUpdate(
      { doubtId: doubt._id },
      {
        doubtId: doubt._id,
        answer: casualAnswer,
        answerSource: "fallback",
        sources: [],
        confidenceScore: 0,
        recommendedResources: [],
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      },
    ).lean();

    return serializeDocument(storedCasualResponse);
  }

  // =========================================================
  // Fetch Conversation History (only completed prior doubts for follow-ups)
  // =========================================================

  let conversationHistory = "";
  if (isReferentialFollowUp(doubt.description)) {
    const historyDoubts = await Doubt.find({
      userId: doubt.userId,
      _id: { $ne: doubtId },
    })
      .sort({ createdAt: -1 })
      .limit(3)
      .lean();

    const historyIds = historyDoubts.map((d) => d._id);
    const historyResponses = await AIResponse.find({
      doubtId: { $in: historyIds },
    }).lean();

    conversationHistory = historyDoubts
      .reverse()
      .map((d) => {
        const resp = historyResponses.find(
          (r) => r.doubtId.toString() === d._id.toString(),
        );
        return resp?.answer
          ? `Student: ${d.description}\nAI: ${resp.answer}`
          : null;
      })
      .filter(Boolean)
      .join("\n\n");
  }

  // =========================================================
  // Query Rewriting (Contextualization)
  // =========================================================

  let searchSourceText = `${doubt.title}\n\n${doubt.description}`;

  if (conversationHistory) {
    try {
      const rewriteCompletion = await openai.chat.completions.create({
        model: OPENAI_CHAT_MODEL,
        temperature: 0,
        messages: [
          {
            role: "system",
            content:
              "You are a search query optimizer. Given a conversation history and a new student doubt, rewrite the doubt to be a self-contained, descriptive search query for vector search. Return ONLY the rewritten text.",
          },
          {
            role: "user",
            content: `History:\n${conversationHistory}\n\nNew Doubt: ${searchSourceText}`,
          },
        ],
      });
      searchSourceText = rewriteCompletion.choices[0]?.message?.content?.trim() || searchSourceText;
    } catch (error) {
      console.error("Query rewrite failed:", error);
    }
  }

  // =========================================================
  // Create Query Embedding
  // =========================================================

  const queryEmbedding = await createEmbedding(searchSourceText);

  // =========================================================
  // Retrieve Similar Documents
  // =========================================================

  const similarDocuments = await searchSimilarContent(queryEmbedding);

  const confidenceScore = similarDocuments[0]?.score ?? 0;

  const hasStrongContext =
    similarDocuments.length > 0 &&
    confidenceScore >= RAG_CONFIDENCE_THRESHOLD;

  // =========================================================
  // Build Context Blocks
  // =========================================================

  const contextBlocks = similarDocuments
    .map(
      (document, index) =>
        `Source ${index + 1}: ${document.title}
Tags: ${document.tags.join(", ") || "none"}
${(document as any).startTime ? `Timestamp: ${(document as any).startTime} - ${(document as any).endTime || "onwards"}\n` : ""}${(document as any).topic ? `Topic: ${(document as any).topic}\n` : ""}Content: ${document.content}`,
    )
    .join("\n\n");

  // =========================================================
  // Dynamic Prompting
  // =========================================================

  const answerSource: "rag" | "fallback" = hasStrongContext
    ? "rag"
    : "fallback";

  const systemPrompt = `
You are a helpful, brief, and concise AI tutor. 

${
  hasStrongContext
    ? "Use the retrieved study material (including video lectures) to answer accurately. Favor brevity over length."
    : "No exact material found. Answer briefly using general knowledge."
}

Rules:
- Keep answers short (max 2-3 paragraphs).
- Use bullet points for readability.
- If a relevant video lecture is found in the sources, briefly mention it.
- Explain concepts simply for students.
`;

  const userPrompt = `
${
  conversationHistory
    ? `Recent Conversation History:\n${conversationHistory}\n\n`
    : ""
}
${
  hasStrongContext
    ? `Retrieved Study Material:\n${contextBlocks}\n\n`
    : ""
}
Student Question:
${doubt.description}
`;

  // =========================================================
  // Generate AI Response
  // =========================================================

  const completion = await openai.chat.completions.create({
    model: OPENAI_CHAT_MODEL,
    temperature: hasStrongContext ? 0.2 : 0.4,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const generatedAnswer =
    completion.choices[0]?.message?.content?.trim() ??
    "I couldn't generate a helpful response.";

  // =========================================================
  // Final Answer Formatting
  // =========================================================

  const answer = hasStrongContext
    ? generatedAnswer
    : conversationHistory
    ? generatedAnswer // If we have history, don't show the "No material found" warning as it might be a simple follow-up
    : `No exact course material was found for this topic.\n\nHere is a general explanation:\n\n${generatedAnswer}`;

  // =========================================================
  // Recommended Resources
  // =========================================================

  const recommendedResources = hasStrongContext
    ? similarDocuments.slice(0, 3)
    : [];

  // =========================================================
  // Store Response
  // =========================================================

  const storedResponse = await AIResponse.findOneAndUpdate(
    { doubtId: doubt._id },
    {
      doubtId: doubt._id,
      answer,
      answerSource,
      sources: hasStrongContext ? similarDocuments : [],
      confidenceScore: hasStrongContext
        ? Number((confidenceScore * 100).toFixed(2))
        : 0,
      recommendedResources,
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    },
  ).lean();

  // =========================================================
  // Update Doubt Status
  // =========================================================

  if (
    generatedAnswer &&
    hasStrongContext &&
    doubt.status !== "escalated"
  ) {
    await Doubt.findByIdAndUpdate(doubt._id, {
      status: "resolved",
    });
  }

  return serializeDocument(storedResponse);
}

// =========================================================
// Generate Doubt Title
// =========================================================

export async function generateDoubtTitle(description: string): Promise<string> {
  const openai = getOpenAIClient();

  try {
    const completion = await openai.chat.completions.create({
      model: OPENAI_CHAT_MODEL,
      temperature: 0.3,
      messages: [
        {
          role: "system",
          content:
            "You are an expert at summarizing educational doubts. Create a very concise, professional, and clear title (max 60 characters) for the following doubt description. Return ONLY the title text.",
        },
        {
          role: "user",
          content: description,
        },
      ],
    });

    const title = completion.choices[0]?.message?.content?.trim() ?? "";
    // Clean up quotes if AI included them
    return title.replace(/^["']|["']$/g, "").slice(0, 100);
  } catch (error) {
    console.error("Failed to generate title:", error);
    // Fallback: first 50 chars of description
    return description.slice(0, 50).trim() + (description.length > 50 ? "..." : "");
  }
}

// =========================================================
// Create Embedding
// =========================================================

async function createEmbedding(input: string) {
  const openai = getOpenAIClient();

  const response = await openai.embeddings.create({
    model: OPENAI_EMBEDDING_MODEL,
    input,
  });

  return response.data[0]?.embedding ?? [];
}

// =========================================================
// Semantic Search in MongoDB
// =========================================================

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

async function searchSimilarContent(embedding: number[]): Promise<RecommendedResource[]> {
  const contents = await Content.find({}, { rawContent: 0 }).lean();

  const scoredChunks: RecommendedResource[] = [];

  for (const item of contents) {
    const chunks = item.chunks ?? [];
    for (const chunk of chunks) {
      const chunkVector = chunk.embedding;
      if (!Array.isArray(chunkVector) || chunkVector.length !== embedding.length) {
        continue;
      }

      const score = cosineSimilarity(embedding, chunkVector);
      scoredChunks.push({
        title: item.title ?? "Untitled resource",
        content: chunk.text ?? "",
        url: item.url ?? undefined,
        type: item.type as RecommendedResource["type"],
        tags: item.tags ?? [],
        embeddingId: chunk.embeddingId ?? String(chunk._id ?? crypto.randomUUID()),
        score,
        topic: chunk.topic ?? undefined,
        startTime: chunk.startTime ?? undefined,
        endTime: chunk.endTime ?? undefined,
        videoId: item.videoId ?? undefined,
        channelName: item.channelName ?? undefined,
        thumbnailUrl: item.thumbnailUrl ?? undefined,
      });
    }
  }

  if (scoredChunks.length > 0) {
    scoredChunks.sort((a, b) => b.score - a.score);
    return scoredChunks.slice(0, 5);
  }

  // =========================================================
  // Fallback MongoDB Content (if chunks are not yet embedded)
  // =========================================================

  const fallbackContent = await Content.find().limit(5).lean();

  return fallbackContent.map((item) => {
    const contentText =
      "content" in item ? (item as any).content : (item as any).rawContent;

    return {
      title: item.title,
      content: contentText ?? "",
      url: item.url ?? undefined,
      type: item.type as RecommendedResource["type"],
      tags: item.tags,
      embeddingId:
        "embeddingId" in item
          ? String((item as any).embeddingId)
          : String(item._id),
      score: 0,
    };
  });
}

function buildContextBlock(document: RecommendedResource, index: number) {
  const extraLines = [
    document.tags.length > 0 ? `Tags: ${document.tags.join(", ")}` : null,
    document.startTime
      ? `Timestamp: ${document.startTime}${document.endTime ? ` - ${document.endTime}` : ""}`
      : null,
    document.channelName ? `Channel: ${document.channelName}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return `Source ${index + 1}: ${document.title}
${extraLines ? `${extraLines}\n` : ""}Content: ${document.content}`;
}

function dedupeResources(resources: RecommendedResource[]) {
  const resourceMap = new Map<string, RecommendedResource>();

  for (const resource of resources) {
    const key =
      resource.embeddingId ||
      resource.url ||
      `${resource.title}:${resource.startTime ?? ""}:${resource.content.slice(0, 80)}`;

    const existing = resourceMap.get(key);
    if (!existing || resource.score > existing.score) {
      resourceMap.set(key, resource);
    }
  }

  return [...resourceMap.values()].sort((left, right) => right.score - left.score);
}

function isReferentialFollowUp(message: string) {
  const normalized = message.trim().toLowerCase();
  if (!normalized) {
    return false;
  }

  const referentialPatterns = [
    /\b(this|that|these|those|it|they)\b/,
    /\b(explain|elaborate|expand|clarify)\b/,
    /\b(example|sample|demo)\b/,
    /\b(why|how)\b/,
    /\b(again|more|further|deeper|briefly|simply)\b/,
    /\b(previous|above|earlier|same topic|same concept)\b/,
  ];

  return (
    normalized.split(/\s+/).length <= 12 &&
    referentialPatterns.some((pattern) => pattern.test(normalized))
  );
}

function extractMeaningfulTokens(input: string) {
  const stopWords = new Set([
    "a",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "by",
    "do",
    "for",
    "from",
    "go",
    "how",
    "i",
    "in",
    "is",
    "it",
    "me",
    "of",
    "on",
    "or",
    "the",
    "to",
    "what",
    "when",
    "where",
    "which",
    "who",
    "why",
    "with",
    "you",
    "your",
  ]);

  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 3 && !stopWords.has(token));
}

function getRecommendationKeywordPool(input: {
  studentMessage: string;
  doubtTitle: string;
  doubtDescription: string;
  allowThreadCarryover: boolean;
}) {
  const directTokens = extractMeaningfulTokens(input.studentMessage);

  if (!input.allowThreadCarryover) {
    return new Set(directTokens);
  }

  const anchoredTokens = extractMeaningfulTokens(
    `${input.doubtTitle} ${input.doubtDescription} ${input.studentMessage}`,
  );

  return new Set([...directTokens, ...anchoredTokens]);
}

function resourceMatchesKeywords(
  resource: RecommendedResource,
  keywordPool: Set<string>,
) {
  if (keywordPool.size === 0) {
    return false;
  }

  const resourceText = [
    resource.title,
    resource.content.slice(0, 220),
    resource.tags.join(" "),
    resource.channelName ?? "",
  ].join(" ");

  const resourceTokens = new Set(extractMeaningfulTokens(resourceText));

  for (const keyword of keywordPool) {
    if (resourceTokens.has(keyword)) {
      return true;
    }
  }

  return false;
}

function getThreadResourceContext(aiResponse: any, doubt: any) {
  const initialResources = [
    ...(aiResponse?.recommendedResources ?? []),
    ...(aiResponse?.sources ?? []),
  ] as RecommendedResource[];

  const followUpResources =
    doubt.mentorReplies
      ?.filter(
        (reply: any) =>
          reply.authorRole !== "student" &&
          (reply.mentorId?.toString?.() === BOT_MENTOR_ID ||
            reply.mentorName === "Learning Assistant"),
      )
      .flatMap((reply: any) => reply.recommendedResources ?? []) ?? [];

  return dedupeResources([...initialResources, ...followUpResources]);
}

async function retrieveFollowUpContext(input: {
  doubtTitle: string;
  doubtDescription: string;
  threadHistory: string;
  studentMessage: string;
  openai: ReturnType<typeof getOpenAIClient>;
  priorThreadResources: RecommendedResource[];
}) {
  const directQuery = input.studentMessage.trim();
  const anchoredQuery =
    `Topic: ${input.doubtTitle}\nOriginal doubt: ${input.doubtDescription}\nFollow-up: ${input.studentMessage}`.trim();
  const allowThreadCarryover = isReferentialFollowUp(input.studentMessage);
  const recommendationKeywordPool = getRecommendationKeywordPool({
    studentMessage: input.studentMessage,
    doubtTitle: input.doubtTitle,
    doubtDescription: input.doubtDescription,
    allowThreadCarryover,
  });

  let rewrittenQuery = directQuery;
  try {
    const rewriteCompletion = await input.openai.chat.completions.create({
      model: OPENAI_CHAT_MODEL,
      temperature: 0,
      messages: [
        {
          role: "system",
          content:
            "Rewrite the student's follow-up into a self-contained vector-search query. Preserve the original topic when the follow-up is short or referential, but if the student clearly changes topics, focus on the new topic only. Return only the rewritten query.",
        },
        {
          role: "user",
          content: `Thread history:\n${input.threadHistory}\n\nOriginal topic:\n${input.doubtTitle}\n${input.doubtDescription}\n\nNew follow-up:\n${input.studentMessage}`,
        },
      ],
    });

    rewrittenQuery =
      rewriteCompletion.choices[0]?.message?.content?.trim() || directQuery;
  } catch (error) {
    console.error("Follow-up query rewrite failed:", error);
  }

  const searchQueries = dedupeResources([
    {
      title: directQuery,
      content: directQuery,
      tags: [],
      embeddingId: "followup-direct",
      score: 1,
    },
    {
      title: anchoredQuery,
      content: anchoredQuery,
      tags: [],
      embeddingId: "followup-anchored",
      score: 0.99,
    },
    {
      title: rewrittenQuery,
      content: rewrittenQuery,
      tags: [],
      embeddingId: "followup-rewritten",
      score: 0.98,
    },
  ]).map((query) => query.content);

  const resultGroups = await Promise.all(
    searchQueries.map(async (query) => {
      const embedding = await createEmbedding(query);
      return searchSimilarContent(embedding);
    }),
  );

  const freshResults = dedupeResources(resultGroups.flat());
  const freshTopScore = freshResults[0]?.score ?? 0;
  const hasStrongFreshContext =
    freshResults.length > 0 && freshTopScore >= FOLLOW_UP_RAG_THRESHOLD;

  const carriedResults = allowThreadCarryover
    ? input.priorThreadResources.map((resource) => ({
        ...resource,
        url: resource.url ?? undefined,
        score:
          resource.score > 0
            ? Math.min(resource.score, FOLLOW_UP_RAG_THRESHOLD - 0.01)
            : FOLLOW_UP_RAG_THRESHOLD - 0.01,
      }))
    : [];

  const combinedResults = dedupeResources([...freshResults, ...carriedResults]);
  const filteredRecommendedResources = freshResults.filter((resource) =>
    resourceMatchesKeywords(resource, recommendationKeywordPool),
  );

  const topScore = combinedResults[0]?.score ?? 0;
  const hasStrongContext =
    combinedResults.length > 0 &&
    (hasStrongFreshContext ||
      (allowThreadCarryover && topScore >= FOLLOW_UP_RAG_THRESHOLD));

  return {
    similarDocuments: combinedResults.slice(0, 5),
    recommendedResources:
      hasStrongFreshContext && filteredRecommendedResources.length > 0
        ? filteredRecommendedResources.slice(0, 3)
        : [],
    confidenceScore: topScore,
    hasStrongContext,
  };
}

// =========================================================
// Serialize Mongo Documents
// =========================================================

function serializeDocument<
  T extends {
    _id?: unknown;
    createdAt?: unknown;
    updatedAt?: unknown;
  },
>(document: T | null) {
  if (!document) {
    return null;
  }

  const typedDocument = document as T & {
    doubtId?: unknown;
  };

  return {
    ...document,
    _id: document._id?.toString?.() ?? document._id,
    doubtId: typedDocument.doubtId?.toString?.() ?? typedDocument.doubtId,
    createdAt:
      document.createdAt instanceof Date
        ? document.createdAt.toISOString()
        : document.createdAt,
    updatedAt:
      document.updatedAt instanceof Date
        ? document.updatedAt.toISOString()
        : document.updatedAt,
  };
}

// =========================================================
// Generate AI Response for Follow-Up Question
// =========================================================

export async function generateAIResponseForFollowUp(
  doubtId: string,
  studentMessage: string,
): Promise<{ answer: string; recommendedResources: RecommendedResource[] }> {
  await connectToDatabase();

  const openai = getOpenAIClient();

  const doubt = await Doubt.findById(doubtId).lean();
  if (!doubt) throw new Error("Doubt not found.");

  const aiResponse = await AIResponse.findOne({ doubtId: doubt._id }).lean();
  const priorThreadResources = getThreadResourceContext(aiResponse, doubt);

  // 1. Build rich conversation history of the thread for LLM context
  let threadHistory = `Initial Student Question:\nTitle: ${doubt.title}\nDescription: ${doubt.description}\n\n`;
  if (aiResponse) {
    threadHistory += `Initial AI Answer:\n${aiResponse.answer}\n\n`;
  }

  // Add existing replies to history
  if (doubt.mentorReplies && doubt.mentorReplies.length > 0) {
    threadHistory += "Previous Follow-ups:\n";
    for (const reply of doubt.mentorReplies) {
      const roleLabel = reply.authorRole === "student" ? "Student" : "AI Assistant";
      threadHistory += `${roleLabel} (${reply.mentorName}): ${reply.message}\n\n`;
    }
  }

  if (isCasualConversation(studentMessage)) {
    const completion = await openai.chat.completions.create({
      model: OPENAI_CHAT_MODEL,
      temperature: 0.6,
      messages: [
        {
          role: "system",
          content:
            "You are Lumora AI, a friendly, warm, and helpful AI learning companion. Respond naturally and briefly to the user's conversational message. Do not give unsolicited lectures or mention missing course materials.",
        },
        {
          role: "user",
          content: `Conversation context:\n${threadHistory}\nStudent message:\n${studentMessage}`,
        },
      ],
    });

    return {
      answer:
        completion.choices[0]?.message?.content?.trim() ??
        "You're welcome! Let me know if you have any other questions.",
      recommendedResources: [],
    };
  }

  const {
    similarDocuments,
    recommendedResources,
    confidenceScore,
    hasStrongContext,
  } = await retrieveFollowUpContext({
    doubtTitle: doubt.title,
    doubtDescription: doubt.description,
    threadHistory,
    studentMessage,
    openai,
    priorThreadResources,
  });

  const contextBlocks = similarDocuments
    .map((document, index) => buildContextBlock(document, index))
    .join("\n\n");

  // 4. Dynamic Prompting for Chat Context
  const systemPrompt = `
You are a helpful, brief, and concise AI tutor.
You are answering a student's follow-up question inside an ongoing learning thread.
If relevant study materials are provided, use them as your primary factual source.
If the retrieved study material is weak, missing, or not enough to answer confidently, give a brief general explanation using your broader knowledge instead of refusing.
Only mention course materials or recommendations when they were actually retrieved for this follow-up.
Keep answers short (max 2-3 paragraphs).
Use bullet points for readability.
Explain concepts simply.
`;

  const userPrompt = `
Ongoing Conversation Thread:\n${threadHistory}
${hasStrongContext ? `Newly Retrieved Context:\n${contextBlocks}\n\n` : ""}
Student's Follow-up Question:
${studentMessage}
`;

  const completion = await openai.chat.completions.create({
    model: OPENAI_CHAT_MODEL,
    temperature: hasStrongContext ? 0.2 : 0.4,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const generatedAnswer =
    completion.choices[0]?.message?.content?.trim() ??
    "I couldn't generate a helpful follow-up response.";

  return {
    answer:
      hasStrongContext || priorThreadResources.length > 0
        ? generatedAnswer
        : `I couldn't find enough matching course material for this follow-up, but here is a general explanation:\n\n${generatedAnswer}`,
    recommendedResources: hasStrongContext ? recommendedResources : [],
  };
}
