import express from 'express';
import {
  chatWithAI,
  uploadAndIngest,
  ingestTextContent,
  knowledgeStats,
  clearKnowledge,
  upload,
} from '../controllers/aiController.js';

const router = express.Router();

// Chat with RAG AI assistant
router.post('/chat', chatWithAI);

// Upload file (PDF, image, text) for knowledge ingestion
router.post('/upload', upload.single('file'), uploadAndIngest);

// Ingest raw text content
router.post('/ingest-text', ingestTextContent);

// Get knowledge base statistics
router.get('/knowledge-stats', knowledgeStats);

// Clear all knowledge
router.delete('/knowledge', clearKnowledge);

export default router;
