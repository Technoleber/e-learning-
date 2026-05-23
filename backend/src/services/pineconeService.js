import { Pinecone } from '@pinecone-database/pinecone';
import dotenv from 'dotenv';

dotenv.config();

let pinecone;

export const getPineconeClient = () => {
  if (!pinecone) {
    pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });
  }
  return pinecone;
};

export const getIndex = () => {
  const client = getPineconeClient();
  return client.index(process.env.PINECONE_INDEX || 'smartlearn-index');
};

/**
 * Upsert embeddings into Pinecone
 * @param {Array} vectors Array of objects: { id, values, metadata }
 */
export const upsertVectors = async (vectors) => {
  const index = getIndex();
  await index.upsert(vectors);
};

/**
 * Search Pinecone for similar chunks
 * @param {Array} queryVector The vector representation of the search query
 * @param {Object} filter Optional metadata filters (e.g. { courseId: '123' })
 */
export const searchSimilarChunks = async (queryVector, filter = {}, topK = 5) => {
  const index = getIndex();
  const queryResponse = await index.query({
    vector: queryVector,
    filter,
    topK,
    includeMetadata: true,
  });
  return queryResponse.matches;
};
