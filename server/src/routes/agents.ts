import { Router } from 'express';
import * as path from 'path';
import { PATHS, CLAUDE_HOME } from '../utils/paths';
import { readFileIfExists, listFilesInDir, listDirsInDir } from '../utils/fs';
import { parseMarkdownFile, extractAgentInfo } from '../utils/parser';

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
