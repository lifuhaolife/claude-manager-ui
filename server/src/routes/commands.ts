import { Router } from 'express';
import * as path from 'path';
import { PATHS, CLAUDE_HOME } from '../utils/paths';
import { readFileIfExists, writeFileSafe, listFilesInDir, listDirsInDir, deleteFileSafe, ensureDir } from '../utils/fs';
import { parseMarkdownFile } from '../utils/parser';
import { validateBody, CreateCommandSchema } from '../middleware/validation';
import { writeLimiter } from '../middleware/rateLimit';

const router = Router();

const PLUGINS_CACHE_DIR = path.join(CLAUDE_HOME, 'plugins', 'cache');

router.get('/', (_req, res) => {
  const commands = loadAllCommands();
  res.json(commands);
});

router.get('/:name', (req, res) => {
  const { name } = req.params;
  const commands = loadAllCommands();
  const command = commands.find(c => c.name === name);
  if (!command) {
    res.status(404).json({ error: 'Command not found' });
    return;
  }
  res.json(command);
});

// POST /api/commands - Create a new command
router.post('/', writeLimiter, validateBody(CreateCommandSchema), (req, res) => {
  const { name, content, alias } = req.body;

  // Ensure commands directory exists
  ensureDir(PATHS.commands);

  // Create file path
  const filePath = path.join(PATHS.commands, `${name}.md`);

  // Check if command already exists
  const existingContent = readFileIfExists(filePath);
  if (existingContent) {
    res.status(409).json({
      error: 'Command already exists',
      message: `A command named "${name}" already exists. Use PUT to update it.`
    });
    return;
  }

  try {
    // Prepare content with optional frontmatter
    let fileContent = content;
    if (alias) {
      fileContent = `---
alias: ${alias}
---

${content}`;
    }

    writeFileSafe(filePath, fileContent);

    // Return the created command
    const savedContent = readFileIfExists(filePath);
    if (savedContent) {
      const command = parseMarkdownFile(filePath, savedContent);
      res.status(201).json({
        success: true,
        message: 'Command created successfully',
        command: { ...command, source: 'global' }
      });
    } else {
      res.status(201).json({
        success: true,
        message: 'Command created successfully',
        filePath
      });
    }
  } catch (err) {
    console.error('Error creating command:', err);
    res.status(500).json({
      error: 'Failed to create command',
      message: err instanceof Error ? err.message : String(err)
    });
  }
});

// DELETE /api/commands/:name - Delete a command
router.delete('/:name', writeLimiter, (req, res) => {
  const { name } = req.params;

  // Validate name to prevent directory traversal
  if (name.includes('..') || name.includes('/') || name.includes('\\')) {
    res.status(400).json({
      error: 'Invalid command name',
      message: 'Command name cannot contain path separators or parent directory references'
    });
    return;
  }

  // Find the command file
  const filePath = path.join(PATHS.commands, `${name}.md`);

  // Check if file exists
  const content = readFileIfExists(filePath);
  if (!content) {
    res.status(404).json({
      error: 'Command not found',
      message: `No command named "${name}" found`
    });
    return;
  }

  try {
    const deleted = deleteFileSafe(filePath);
    if (deleted) {
      res.json({
        success: true,
        message: 'Command deleted successfully',
        name
      });
    } else {
      res.status(500).json({
        error: 'Failed to delete command',
        message: 'Could not delete the command file'
      });
    }
  } catch (err) {
    console.error('Error deleting command:', err);
    res.status(500).json({
      error: 'Failed to delete command',
      message: err instanceof Error ? err.message : String(err)
    });
  }
});

router.put('/:name', (req, res) => {
  const { name } = req.params;
  const { content, filePath } = req.body as { content: string; filePath?: string };

  if (!content) {
    res.status(400).json({ error: 'Content is required' });
    return;
  }

  const targetPath = filePath || path.join(PATHS.commands, `${name}.md`);
  try {
    writeFileSafe(targetPath, content);
    res.json({ success: true, filePath: targetPath });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

function loadAllCommands() {
  const commands = [];

  // Load from direct .md files in commands dir
  const directFiles = listFilesInDir(PATHS.commands, ['.md']);
  for (const filePath of directFiles) {
    const content = readFileIfExists(filePath);
    if (content) {
      commands.push({ ...parseMarkdownFile(filePath, content), source: 'global' });
    }
  }

  // Load from plugin subdirs
  const subDirs = listDirsInDir(PATHS.commands);
  for (const dir of subDirs) {
    const subFiles = listFilesInDir(dir, ['.md']);
    for (const filePath of subFiles) {
      const content = readFileIfExists(filePath);
      if (content) {
        const parsed = parseMarkdownFile(filePath, content);
        parsed.tags = [...parsed.tags, path.basename(dir)];
        commands.push({ ...parsed, source: 'plugin', plugin: path.basename(dir) });
      }
    }
  }

  // Load from plugin cache directories
  const pluginCommands = loadFromPluginCache('commands');
  commands.push(...pluginCommands);

  return commands;
}

function loadFromPluginCache(resourceType: 'skills' | 'agents' | 'commands') {
  const items = [];
  const pluginDirs = listDirsInDir(PLUGINS_CACHE_DIR);

  for (const pluginDir of pluginDirs) {
    // Check for resource in plugin root
    const resourceDir = path.join(pluginDir, resourceType);
    if (listFilesInDir(resourceDir, ['.md']).length) {
      const files = listFilesInDir(resourceDir, ['.md']);
      for (const filePath of files) {
        const content = readFileIfExists(filePath);
        if (content) {
          const parsed = parseMarkdownFile(filePath, content);
          const pluginName = path.basename(pluginDir);
          parsed.tags = [...parsed.tags, pluginName];
          items.push({ ...parsed, source: 'plugin', plugin: pluginName });
        }
      }
    }

    // Check nested structure
    const nestedPluginDirs = listDirsInDir(pluginDir);
    for (const nestedDir of nestedPluginDirs) {
      const versionDirs = listDirsInDir(nestedDir);
      for (const versionDir of versionDirs) {
        const nestedResourceDir = path.join(versionDir, resourceType);
        if (listFilesInDir(nestedResourceDir, ['.md']).length) {
          const files = listFilesInDir(nestedResourceDir, ['.md']);
          for (const filePath of files) {
            const content = readFileIfExists(filePath);
            if (content) {
              const parsed = parseMarkdownFile(filePath, content);
              const pluginName = path.basename(pluginDir);
              parsed.tags = [...parsed.tags, pluginName];
              items.push({ ...parsed, source: 'plugin', plugin: pluginName });
            }
          }
        }
      }
    }
  }

  return items;
}

export default router;