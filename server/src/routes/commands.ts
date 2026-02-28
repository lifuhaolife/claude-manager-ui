import { Router } from 'express';
import * as path from 'path';
import { PATHS, CLAUDE_HOME } from '../utils/paths';
import { readFileIfExists, writeFileSafe, listFilesInDir, listDirsInDir, deleteFileSafe } from '../utils/fs';
import { parseMarkdownFile } from '../utils/parser';

const router = Router();

const PLUGINS_CACHE_DIR = path.join(CLAUDE_HOME, 'plugins', 'cache');

router.get('/', (_req, res) => {
  const commands = loadAllCommands();
  res.json(commands);
});

router.get('/:name', (req, res) => {
  const { name } = req.params;
  const commands = loadAllCommands();
  const cmd = commands.find(c => c.name === name);
  if (!cmd) {
    res.status(404).json({ error: 'Command not found' });
    return;
  }
  res.json(cmd);
});

router.put('/:name', (req, res) => {
  const { name } = req.params;
  const { content } = req.body as { content: string };
  if (!content) {
    res.status(400).json({ error: 'Content is required' });
    return;
  }
  const targetPath = path.join(PATHS.commands, `${name}.md`);
  try {
    writeFileSafe(targetPath, content);
    res.json({ success: true, filePath: targetPath });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete('/:name', (req, res) => {
  const { name } = req.params;
  const targetPath = path.join(PATHS.commands, `${name}.md`);
  const deleted = deleteFileSafe(targetPath);
  if (deleted) {
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Command not found' });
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

  // Plugin commands in subdirs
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

    // Check nested structure (e.g., cache/plugin-name/plugin-name/version/resource)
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
