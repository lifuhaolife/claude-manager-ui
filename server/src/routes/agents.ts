import { Router } from 'express';
import * as path from 'path';
import { PATHS, CLAUDE_HOME } from '../utils/paths';
import { readFileIfExists, writeFileSafe, listFilesInDir, listDirsInDir, deleteFileSafe, ensureDir } from '../utils/fs';
import { parseMarkdownFile, extractAgentInfo } from '../utils/parser';
import { validateBody, CreateAgentSchema } from '../middleware/validation';
import { writeLimiter } from '../middleware/rateLimit';

const router = Router();

const PLUGINS_CACHE_DIR = path.join(CLAUDE_HOME, 'plugins', 'cache');

router.get('/', (_req, res) => {
  const agents = loadAllAgents();
  res.json(agents);
});

router.get('/:name', (req, res) => {
  const { name } = req.params;
  const agents = loadAllAgents();
  const agent = agents.find(a => a.name === name);
  if (!agent) {
    res.status(404).json({ error: 'Agent not found' });
    return;
  }
  res.json(agent);
});

// POST /api/agents - Create a new agent
router.post('/', writeLimiter, validateBody(CreateAgentSchema), (req, res) => {
  const { name, content, type } = req.body;

  // Ensure agents directory exists
  ensureDir(PATHS.agents);

  // Create file path
  const filePath = path.join(PATHS.agents, `${name}.md`);

  // Check if agent already exists
  const existingContent = readFileIfExists(filePath);
  if (existingContent) {
    res.status(409).json({
      error: 'Agent already exists',
      message: `An agent named "${name}" already exists. Use PUT to update it.`
    });
    return;
  }

  try {
    // Prepare content with optional frontmatter
    let fileContent = content;
    if (type) {
      fileContent = `---
type: ${type}
---

${content}`;
    }

    writeFileSafe(filePath, fileContent);

    // Return the created agent
    const savedContent = readFileIfExists(filePath);
    if (savedContent) {
      const agent = parseMarkdownFile(filePath, savedContent);
      const info = extractAgentInfo(savedContent);
      res.status(201).json({
        success: true,
        message: 'Agent created successfully',
        agent: { ...agent, ...info, source: 'global' }
      });
    } else {
      res.status(201).json({
        success: true,
        message: 'Agent created successfully',
        filePath
      });
    }
  } catch (err) {
    console.error('Error creating agent:', err);
    res.status(500).json({
      error: 'Failed to create agent',
      message: err instanceof Error ? err.message : String(err)
    });
  }
});

// DELETE /api/agents/:name - Delete an agent
router.delete('/:name', writeLimiter, (req, res) => {
  const { name } = req.params;

  // Validate name to prevent directory traversal
  if (name.includes('..') || name.includes('/') || name.includes('\\')) {
    res.status(400).json({
      error: 'Invalid agent name',
      message: 'Agent name cannot contain path separators or parent directory references'
    });
    return;
  }

  // Find the agent file
  const filePath = path.join(PATHS.agents, `${name}.md`);

  // Check if file exists
  const content = readFileIfExists(filePath);
  if (!content) {
    res.status(404).json({
      error: 'Agent not found',
      message: `No agent named "${name}" found`
    });
    return;
  }

  try {
    const deleted = deleteFileSafe(filePath);
    if (deleted) {
      res.json({
        success: true,
        message: 'Agent deleted successfully',
        name
      });
    } else {
      res.status(500).json({
        error: 'Failed to delete agent',
        message: 'Could not delete the agent file'
      });
    }
  } catch (err) {
    console.error('Error deleting agent:', err);
    res.status(500).json({
      error: 'Failed to delete agent',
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

  const targetPath = filePath || path.join(PATHS.agents, `${name}.md`);
  try {
    writeFileSafe(targetPath, content);
    res.json({ success: true, filePath: targetPath });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

function loadAllAgents() {
  const agents = [];

  // Load from direct .md files in agents dir (if exists)
  if (listFilesInDir(PATHS.agents, ['.md']).length) {
    const directFiles = listFilesInDir(PATHS.agents, ['.md']);
    for (const filePath of directFiles) {
      const content = readFileIfExists(filePath);
      if (content) {
        const parsed = parseMarkdownFile(filePath, content);
        const agentInfo = extractAgentInfo(content);
        agents.push({
          ...parsed,
          ...agentInfo,
          source: 'global',
        });
      }
    }
  }

  // Load from plugin subdirs
  const subDirs = listDirsInDir(PATHS.agents);
  for (const dir of subDirs) {
    const subFiles = listFilesInDir(dir, ['.md']);
    for (const filePath of subFiles) {
      const content = readFileIfExists(filePath);
      if (content) {
        const parsed = parseMarkdownFile(filePath, content);
        const agentInfo = extractAgentInfo(content);
        parsed.tags = [...parsed.tags, path.basename(dir)];
        agents.push({
          ...parsed,
          ...agentInfo,
          source: 'plugin',
          plugin: path.basename(dir),
        });
      }
    }
  }

  // Load from plugin cache directories
  const pluginAgents = loadFromPluginCache('agents');
  agents.push(...pluginAgents);

  return agents;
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