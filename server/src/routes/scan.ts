import { Router } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { PATHS, CLAUDE_HOME } from '../utils/paths';

const router = Router();

const PLUGINS_CACHE_DIR = path.join(CLAUDE_HOME, 'plugins', 'cache');

router.get('/', (_req, res) => {
  const result = {
    claudeHome: CLAUDE_HOME,
    exists: fs.existsSync(CLAUDE_HOME),
    counts: {
      skills: countAllResources('skills'),
      agents: countAllResources('agents'),
      commands: countAllResources('commands'),
      plugins: countDirsIn(PATHS.plugins),
      rules: countFilesIn(PATHS.rules, ['.md'], true),
    },
    hasSettings: fs.existsSync(PATHS.settings),
    hasClaudeMd: fs.existsSync(PATHS.claudeMd),
  };
  res.json(result);
});

function countAllResources(resourceType: 'skills' | 'agents' | 'commands'): number {
  let count = 0;

  // Count from direct .md files
  const resourceDir = resourceType === 'skills' ? PATHS.skills
    : resourceType === 'agents' ? PATHS.agents
    : PATHS.commands;
  count += countFilesIn(resourceDir, ['.md'], true);

  // Count from plugin cache directories
  count += countFromPluginCache(resourceType);

  return count;
}

function countFromPluginCache(resourceType: 'skills' | 'agents' | 'commands'): number {
  let count = 0;
  if (!fs.existsSync(PLUGINS_CACHE_DIR)) return 0;

  const pluginDirs = fs.readdirSync(PLUGINS_CACHE_DIR, { withFileTypes: true })
    .filter(e => e.isDirectory())
    .map(e => path.join(PLUGINS_CACHE_DIR, e.name));

  for (const pluginDir of pluginDirs) {
    // Check nested structure (cache/plugin-name/plugin-name/version/resource)
    const nestedPluginDirs = fs.readdirSync(pluginDir, { withFileTypes: true })
      .filter(e => e.isDirectory())
      .map(e => path.join(pluginDir, e.name));

    for (const nestedDir of nestedPluginDirs) {
      const versionDirs = fs.readdirSync(nestedDir, { withFileTypes: true })
        .filter(e => e.isDirectory())
        .map(e => path.join(nestedDir, e.name));

      for (const versionDir of versionDirs) {
        const resourceDir = path.join(versionDir, resourceType);
        count += countFilesIn(resourceDir, ['.md'], false);
      }
    }
  }

  return count;
}

function countFilesIn(dirPath: string, extensions: string[], recursive = false): number {
  if (!fs.existsSync(dirPath)) return 0;
  try {
    let count = 0;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory() && recursive) {
        count += countFilesIn(`${dirPath}/${entry.name}`, extensions, recursive);
      } else if (entry.isFile()) {
        if (extensions.length === 0 || extensions.some(ext => entry.name.endsWith(ext))) {
          count++;
        }
      }
    }
    return count;
  } catch {
    return 0;
  }
}

function countDirsIn(dirPath: string): number {
  if (!fs.existsSync(dirPath)) return 0;
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    return entries.filter(e => e.isDirectory()).length;
  } catch {
    return 0;
  }
}

export default router;
