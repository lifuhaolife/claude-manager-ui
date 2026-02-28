import { Router } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { PATHS, CLAUDE_HOME } from '../utils/paths';
import { readFileIfExists, listDirsInDir } from '../utils/fs';

const router = Router();

const PLUGINS_CACHE_DIR = path.join(CLAUDE_HOME, 'plugins', 'cache');
const INSTALLED_PLUGINS_FILE = path.join(CLAUDE_HOME, 'plugins', 'installed_plugins.json');

interface PluginManifest {
  name: string;
  description?: string;
  version?: string;
  skills?: string[];
  commands?: string[];
  agents?: string[];
  [key: string]: unknown;
}

interface InstalledPluginInfo {
  scope: string;
  installPath: string;
  version: string;
  installedAt: string;
  lastUpdated: string;
  gitCommitSha?: string;
}

interface PluginData {
  name: string;
  description?: string;
  version?: string;
  enabled: boolean;
  skillCount: number;
  commandCount: number;
  agentCount: number;
  dirPath: string;
  installPath?: string;
}

router.get('/', (_req, res) => {
  const plugins = loadAllPlugins();
  res.json(plugins);
});

router.get('/:name', (req, res) => {
  const { name } = req.params;
  const plugins = loadAllPlugins();
  const plugin = plugins.find(p => p.name === name);
  if (!plugin) {
    res.status(404).json({ error: 'Plugin not found' });
    return;
  }
  res.json(plugin);
});

router.post('/:name/toggle', (req, res) => {
  const { name } = req.params;
  const { enabled } = req.body as { enabled: boolean };
  // For cache-based plugins, we can't toggle them
  const userPluginPath = path.join(PATHS.plugins, name);
  if (fs.existsSync(userPluginPath)) {
    const disabledPath = path.join(userPluginPath, '.disabled');
    try {
      if (!enabled) {
        fs.writeFileSync(disabledPath, '', 'utf-8');
      } else {
        if (fs.existsSync(disabledPath)) {
          fs.unlinkSync(disabledPath);
        }
      }
      res.json({ success: true, enabled });
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  } else {
    res.status(400).json({ error: 'Cannot toggle cache-based plugins' });
  }
});

function loadAllPlugins(): PluginData[] {
  const plugins = new Map<string, PluginData>();

  // First, load from installed_plugins.json
  const installedData = loadInstalledPlugins();

  // Load plugins from cache directory
  const cachePluginDirs = listDirsInDir(PLUGINS_CACHE_DIR);
  for (const pluginDir of cachePluginDirs) {
    const pluginName = path.basename(pluginDir);

    // Check for nested structure (e.g., everything-claude-code/everything-claude-code/1.4.1)
    const nestedDirs = listDirsInDir(pluginDir);
    for (const nestedDir of nestedDirs) {
      const nestedVersions = listDirsInDir(nestedDir);
      for (const versionDir of nestedVersions) {
        const pluginData = loadPluginFromDirectory(versionDir, pluginName, true);
        if (pluginData) {
          // Check if there's info from installed_plugins.json
          const installedInfo = installedData.get(pluginName);
          if (installedInfo) {
            pluginData.version = installedInfo.version;
            pluginData.installPath = installedInfo.installPath;
          }
          plugins.set(pluginName, pluginData);
        }
      }
    }
  }

  // Load user-installed plugins (non-cache)
  const userPluginDirs = listDirsInDir(PATHS.plugins);
  for (const dir of userPluginDirs) {
    const name = path.basename(dir);
    // Skip cache, marketplaces, etc.
    if (['cache', 'marketplaces'].includes(name)) continue;

    const pluginData = loadPluginFromDirectory(dir, name, false);
    if (pluginData) {
      plugins.set(name, pluginData);
    }
  }

  return Array.from(plugins.values());
}

function loadInstalledPlugins(): Map<string, InstalledPluginInfo> {
  const result = new Map<string, InstalledPluginInfo>();

  if (!fs.existsSync(INSTALLED_PLUGINS_FILE)) return result;

  const content = readFileIfExists(INSTALLED_PLUGINS_FILE);
  if (!content) return result;

  try {
    const parsed = JSON.parse(content) as { plugins?: Record<string, InstalledPluginInfo[]> };
    if (parsed.plugins) {
      for (const [key, infos] of Object.entries(parsed.plugins)) {
        if (Array.isArray(infos) && infos.length > 0) {
          result.set(key, infos[0]);
        }
      }
    }
  } catch {
    // ignore parse errors
  }

  return result;
}

function loadPluginFromDirectory(dir: string, name: string, isFromCache: boolean): PluginData | null {
  const manifestPath = path.join(dir, 'plugin.json');
  const disabledPath = path.join(dir, '.disabled');
  const enabled = !fs.existsSync(disabledPath);

  let manifest: PluginManifest = { name };

  const manifestContent = readFileIfExists(manifestPath);
  if (manifestContent) {
    try {
      manifest = { ...manifest, ...(JSON.parse(manifestContent) as PluginManifest) };
    } catch {
      // ignore parse errors
    }
  }

  // Count assets recursively
  const skillsDir = path.join(dir, 'skills');
  const commandsDir = path.join(dir, 'commands');
  const agentsDir = path.join(dir, 'agents');

  const skillCount = countFilesRecursive(skillsDir, '.md');
  const commandCount = countFilesRecursive(commandsDir, '.md');
  const agentCount = countFilesRecursive(agentsDir, '.md');

  // Only return if there's meaningful content
  if (skillCount === 0 && commandCount === 0 && agentCount === 0 && !manifest.description) {
    return null;
  }

  return {
    ...manifest,
    name,
    dirPath: dir,
    enabled: isFromCache ? true : enabled,
    skillCount,
    commandCount,
    agentCount,
  };
}

function countFilesRecursive(dirPath: string, ext: string): number {
  if (!fs.existsSync(dirPath)) return 0;
  try {
    let count = 0;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        count += countFilesRecursive(path.join(dirPath, entry.name), ext);
      } else if (entry.isFile() && entry.name.endsWith(ext)) {
        count++;
      }
    }
    return count;
  } catch {
    return 0;
  }
}

export default router;
