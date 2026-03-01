import { Router } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { PATHS } from '../utils/paths';
import { readFileIfExists } from '../utils/fs';

const router = Router();

interface DiffConfig {
  type: 'skill' | 'agent' | 'command' | 'config';
  name: string;
  content1: string;
  content2: string;
}

interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  lineNumber1?: number;
  lineNumber2?: number;
}

/**
 * Simple diff algorithm (Myers' diff algorithm simplified)
 */
function computeDiff(oldText: string, newText: string): DiffLine[] {
  const oldLines = oldText.split('\n');
  const newLines = newText.split('\n');
  const diff: DiffLine[] = [];

  // Simple LCS-based diff
  const lcs: string[][] = [];

  for (let i = 0; i <= oldLines.length; i++) {
    lcs[i] = [];
    for (let j = 0; j <= newLines.length; j++) {
      if (i === 0 || j === 0) {
        lcs[i][j] = '';
      } else if (oldLines[i - 1] === newLines[j - 1]) {
        lcs[i][j] = lcs[i - 1][j - 1] + oldLines[i - 1] + '\n';
      } else {
        lcs[i][j] = lcs[i - 1][j].length > lcs[i][j - 1].length
          ? lcs[i - 1][j]
          : lcs[i][j - 1];
      }
    }
  }

  // Backtrack to build diff
  let i = oldLines.length;
  let j = newLines.length;

  const result: DiffLine[] = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
      result.unshift({
        type: 'unchanged',
        content: oldLines[i - 1],
        lineNumber1: i,
        lineNumber2: j,
      });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || lcs[i][j - 1] === lcs[i][j])) {
      result.unshift({
        type: 'added',
        content: newLines[j - 1],
        lineNumber2: j,
      });
      j--;
    } else if (i > 0) {
      result.unshift({
        type: 'removed',
        content: oldLines[i - 1],
        lineNumber1: i,
      });
      i--;
    }
  }

  return result;
}

/**
 * POST /api/diff - Compare two configurations
 */
router.post('/', (req, res) => {
  const { type, name, content1, content2 } = req.body as DiffConfig;

  if (!type || !name || content1 === undefined || content2 === undefined) {
    res.status(400).json({
      error: 'Missing required fields',
      message: 'type, name, content1, and content2 are required',
    });
    return;
  }

  try {
    const diff = computeDiff(content1, content2);

    const stats = {
      added: diff.filter(d => d.type === 'added').length,
      removed: diff.filter(d => d.type === 'removed').length,
      unchanged: diff.filter(d => d.type === 'unchanged').length,
    };

    res.json({
      type,
      name,
      diff,
      stats,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Error computing diff:', error);
    res.status(500).json({
      error: 'Failed to compute diff',
      message: error instanceof Error ? error.message : String(error),
    });
  }
});

/**
 * GET /api/diff/history/:type/:name - Get version history for a resource
 */
router.get('/history/:type/:name', (req, res) => {
  const { type, name } = req.params;

  // In a real implementation, this would query a version control system
  // For now, we'll return a mock history
  res.json({
    type,
    name,
    versions: [
      {
        version: 1,
        timestamp: Date.now() - 86400000, // 1 day ago
        message: 'Initial version',
      },
      {
        version: 2,
        timestamp: Date.now() - 3600000, // 1 hour ago
        message: 'Updated configuration',
      },
      {
        version: 3,
        timestamp: Date.now(),
        message: 'Current version',
      },
    ],
  });
});

/**
 * POST /api/diff/versions - Compare specific versions
 */
router.post('/versions', (req, res) => {
  const { type, name, version1, version2 } = req.body;

  if (!type || !name || version1 === undefined || version2 === undefined) {
    res.status(400).json({
      error: 'Missing required fields',
      message: 'type, name, version1, and version2 are required',
    });
    return;
  }

  // Mock implementation - in production, this would fetch from version control
  res.json({
    type,
    name,
    version1,
    version2,
    message: 'Version comparison not yet implemented. Requires version control integration.',
  });
});

export default router;