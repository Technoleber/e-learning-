import OpenAI from 'openai';
import dotenv from 'dotenv';
import { searchSimilarChunks } from './pineconeService.js';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.NVIDIA_API_KEY,
});

/**
 * Generate embedding for a given text
 */
export const generateEmbedding = async (text) => {
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
  });
  return response.data[0].embedding;
};

/**
 * RAG Chatbot Implementation
 * Answers user query based on retrieved course/video context.
 */
export const answerUserQuery = async (query, courseId, chatHistory = []) => {
  // 1. Generate embedding for user query
  const queryEmbedding = await generateEmbedding(query);

  // 2. Retrieve relevant chunks from Pinecone
  const matches = await searchSimilarChunks(queryEmbedding, { courseId }, 5);
  
  // 3. Extract text and timestamps from matches
  const contextText = matches.map(match => 
    `[Timestamp: ${match.metadata.startTime} - ${match.metadata.endTime}] ${match.metadata.text}`
  ).join('\n\n');

  // 4. Construct System Prompt
  const systemPrompt = `
    You are SmartLearn AI, an intelligent teaching assistant.
    Use ONLY the following course context to answer the user's question.
    If the answer is not in the context, politely say you don't know based on the provided material.
    When answering, always reference the specific timestamps from the context so the user can jump to that part of the video.
    Explain difficult concepts simply.
    
    Context:
    ${contextText}
  `;

  // 5. Build messages array
  const messages = [
    { role: 'system', content: systemPrompt },
    ...chatHistory,
    { role: 'user', content: query }
  ];

  // 6. Get AI Response
  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    temperature: 0.3,
  });

  return {
    answer: completion.choices[0].message.content,
    references: matches.map(m => m.metadata),
  };
};
