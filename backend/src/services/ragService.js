import OpenAI from 'openai';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.NVIDIA_API_KEY,
});

// =============================================
// IN-MEMORY VECTOR STORE (No Pinecone needed)
// =============================================
// Stores { id, text, embedding[], metadata }
const vectorStore = [];

/**
 * Generate embedding for text using OpenAI
 */
export const generateEmbedding = async (text) => {
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text.slice(0, 8000), // Limit to prevent token overflow
  });
  return response.data[0].embedding;
};

/**
 * Cosine similarity between two vectors
 */
function cosineSimilarity(a, b) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Split text into chunks with overlap
 */
export function chunkText(text, chunkSize = 500, overlap = 100) {
  const words = text.split(/\s+/);
  const chunks = [];
  for (let i = 0; i < words.length; i += chunkSize - overlap) {
    const chunk = words.slice(i, i + chunkSize).join(' ');
    if (chunk.trim().length > 10) {
      chunks.push(chunk);
    }
  }
  return chunks;
}

/**
 * Extract text from a PDF buffer
 */
export async function extractTextFromPDF(buffer) {
  const data = await pdfParse(buffer);
  return data.text;
}

/**
 * Ingest text content into the vector store
 */
export async function ingestText(text, metadata = {}) {
  const chunks = chunkText(text);
  const results = [];

  for (let i = 0; i < chunks.length; i++) {
    const embedding = await generateEmbedding(chunks[i]);
    const entry = {
      id: `${metadata.source || 'text'}-${Date.now()}-${i}`,
      text: chunks[i],
      embedding,
      metadata: {
        ...metadata,
        chunkIndex: i,
        totalChunks: chunks.length,
      },
    };
    vectorStore.push(entry);
    results.push({ id: entry.id, chunkIndex: i });
  }

  return { chunksIngested: results.length, chunks: results };
}

/**
 * Ingest a PDF file into the vector store
 */
export async function ingestPDF(filePath, metadata = {}) {
  const buffer = fs.readFileSync(filePath);
  const text = await extractTextFromPDF(buffer);
  return ingestText(text, { ...metadata, source: path.basename(filePath), type: 'pdf' });
}

/**
 * Search vector store for relevant chunks
 */
export async function searchVectorStore(query, topK = 5) {
  if (vectorStore.length === 0) {
    return [];
  }

  const queryEmbedding = await generateEmbedding(query);
  const scored = vectorStore.map((entry) => ({
    ...entry,
    score: cosineSimilarity(queryEmbedding, entry.embedding),
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

/**
 * RAG Chat: Retrieve context, then generate answer
 */
export async function ragChat(query, chatHistory = [], imageBase64 = null) {
  // 1. Retrieve relevant context
  const relevantChunks = await searchVectorStore(query, 5);
  const contextText = relevantChunks
    .map((c, i) => `[Source: ${c.metadata.source || 'uploaded text'}, Chunk ${c.metadata.chunkIndex}]\n${c.text}`)
    .join('\n\n---\n\n');

  // 2. Build system prompt
  const systemPrompt = `You are SmartLearn AI, an intelligent learning assistant.
You help users learn and understand topics from the uploaded content (PDFs, text documents, and images).

INSTRUCTIONS:
- Answer the user's question using the provided context from uploaded documents.
- If the answer is in the context, cite the source name and chunk.
- If no relevant context is found, still try to help but mention you're using general knowledge.
- Explain concepts simply and clearly.
- Support both English and Hindi responses based on the user's language.
- When analyzing images, describe what you see and relate it to the learning context.

CONTEXT FROM UPLOADED DOCUMENTS:
${contextText || '(No documents uploaded yet. Using general knowledge.)'}`;

  // 3. Build messages
  const messages = [
    { role: 'system', content: systemPrompt },
    ...chatHistory.slice(-10), // Keep last 10 messages for context window
  ];

  // 4. If image is provided, use vision
  if (imageBase64) {
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: query },
        {
          type: 'image_url',
          image_url: {
            url: `data:image/jpeg;base64,${imageBase64}`,
          },
        },
      ],
    });
  } else {
    messages.push({ role: 'user', content: query });
  }

  // 5. Generate response
  const completion = await openai.chat.completions.create({
    model: imageBase64 ? 'gpt-4o' : 'gpt-4o-mini',
    messages,
    temperature: 0.3,
    max_tokens: 2048,
  });

  return {
    answer: completion.choices[0].message.content,
    sources: relevantChunks.map((c) => ({
      source: c.metadata.source || 'uploaded text',
      chunk: c.metadata.chunkIndex,
      score: c.score.toFixed(3),
      preview: c.text.slice(0, 150) + '...',
    })),
  };
}

/**
 * Get vector store stats
 */
export function getVectorStoreStats() {
  const sources = {};
  for (const entry of vectorStore) {
    const src = entry.metadata.source || 'unknown';
    sources[src] = (sources[src] || 0) + 1;
  }
  return {
    totalChunks: vectorStore.length,
    sources,
  };
}

/**
 * Clear vector store
 */
export function clearVectorStore() {
  vectorStore.length = 0;
  return { message: 'Vector store cleared' };
}
