import { Router } from 'express';
import * as fs from 'fs';
import { PATHS } from '../utils/paths';
import { readFileIfExists, writeFileSafe } from '../utils/fs';

const router = Router();

// GET /api/config/claudemd
router.get('/claudemd', (_req, res) => {
  const content = readFileIfExists(PATHS.claudeMd) || '';
  res.json({ content, exists: fs.existsSync(PATHS.claudeMd) });
});

// PUT /api/config/claudemd
router.put('/claudemd', (req, res) => {
  const { content } = req.body as { content: string };
  if (content === undefined) {
    res.status(400).json({ error: 'Content is required' });
    return;
  }
  try {
    writeFileSafe(PATHS.claudeMd, content);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// GET /api/config/settings
router.get('/settings', (_req, res) => {
  const content = readFileIfExists(PATHS.settings) || '{}';
  res.json({ content, exists: fs.existsSync(PATHS.settings) });
});

// PUT /api/config/settings
router.put('/settings', (req, res) => {
  const { content } = req.body as { content: string };
  if (content === undefined) {
    res.status(400).json({ error: 'Content is required' });
    return;
  }
  // Validate JSON
  try {
    JSON.parse(content);
  } catch {
    res.status(400).json({ error: 'Invalid JSON' });
    return;
  }
  try {
    writeFileSafe(PATHS.settings, content);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
