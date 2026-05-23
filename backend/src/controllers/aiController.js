import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  ragChat,
  ingestText,
  ingestPDF,
  getVectorStoreStats,
  clearVectorStore,
} from '../services/ragService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'text/plain',
  ];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}`), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
});

// =============================================
// CONTROLLERS
// =============================================

/**
 * POST /api/ai/chat
 * Body: { query, chatHistory?, imageBase64? }
 */
export const chatWithAI = async (req, res) => {
  try {
    const { query, chatHistory, imageBase64 } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Query is required' });
    }

    const result = await ragChat(query, chatHistory || [], imageBase64 || null);

    res.json({
      success: true,
      answer: result.answer,
      sources: result.sources,
    });
  } catch (error) {
    console.error('AI Chat Error:', error);
    res.status(500).json({ success: false, message: error.message || 'AI processing failed' });
  }
};

/**
 * POST /api/ai/upload
 * Multipart form: file (PDF, image, or text)
 */
export const uploadAndIngest = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const mimeType = req.file.mimetype;
    let result;

    if (mimeType === 'application/pdf') {
      result = await ingestPDF(filePath, {
        source: req.file.originalname,
        type: 'pdf',
        uploadedAt: new Date().toISOString(),
      });
    } else if (mimeType === 'text/plain') {
      const text = fs.readFileSync(filePath, 'utf-8');
      result = await ingestText(text, {
        source: req.file.originalname,
        type: 'text',
        uploadedAt: new Date().toISOString(),
      });
    } else if (mimeType.startsWith('image/')) {
      // For images, store them and let the chat handle via vision API
      const imageBase64 = fs.readFileSync(filePath).toString('base64');
      result = {
        chunksIngested: 0,
        message: 'Image uploaded successfully. You can now ask questions about this image in the chat.',
        imageBase64,
        filename: req.file.originalname,
      };
    }

    res.json({
      success: true,
      filename: req.file.originalname,
      size: req.file.size,
      type: mimeType,
      ...result,
    });
  } catch (error) {
    console.error('Upload Error:', error);
    res.status(500).json({ success: false, message: error.message || 'File processing failed' });
  }
};

/**
 * POST /api/ai/ingest-text
 * Body: { text, source? }
 */
export const ingestTextContent = async (req, res) => {
  try {
    const { text, source } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Text content is required' });
    }

    const result = await ingestText(text, {
      source: source || 'manual-input',
      type: 'text',
      uploadedAt: new Date().toISOString(),
    });

    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Ingest Error:', error);
    res.status(500).json({ success: false, message: error.message || 'Text ingestion failed' });
  }
};

/**
 * GET /api/ai/knowledge-stats
 */
export const knowledgeStats = async (req, res) => {
  try {
    const stats = getVectorStoreStats();
    res.json({ success: true, ...stats });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get stats' });
  }
};

/**
 * DELETE /api/ai/knowledge
 */
export const clearKnowledge = async (req, res) => {
  try {
    const result = clearVectorStore();
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to clear knowledge' });
  }
};
