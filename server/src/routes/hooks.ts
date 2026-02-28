import { Router } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { PATHS, CLAUDE_HOME } from '../utils/paths';
import { readFileIfExists, writeFileSafe, listDirsInDir } from '../utils/fs';

const router = Router();

const PLUGINS_CACHE_DIR = path.join(CLAUDE_HOME, 'plugins', 'cache');

interface Hook {
  type: string;
  matcher: string;
  hooks: HookEntry[];
  description?: string;
  source?: string;
  plugin?: string;
}

interface HookEntry {
  type: string;
  command: string;
  async?: boolean;
  timeout?: number;
}

interface Settings {
  hooks?: Record<string, Hook[]>;
  [key: string]: unknown;
}

router.get('/', (_req, res) => {
  const allHooks = loadAllHooks();

  const result = Object.entries(allHooks).map(([eventType, hookList]) => ({
    eventType,
    hooks: hookList,
  }));

  res.json({
    hooks: result,
    conflicts: detectConflicts(allHooks),
  });
});

router.put('/', (req, res) => {
  const { hooks } = req.body as { hooks: Record<string, Hook[]> };
  const settings = loadSettings();
  const updated = { ...settings, hooks };
  try {
    writeFileSafe(PATHS.settings, JSON.stringify(updated, null, 2));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

function loadSettings(): Settings {
  if (!fs.existsSync(PATHS.settings)) return {};
  const content = readFileIfExists(PATHS.settings);
  if (!content) return {};
  try {
    return JSON.parse(content) as Settings;
  } catch {
    return {};
  }
}

function loadAllHooks(): Record<string, Hook[]> {
  const allHooks: Record<string, Hook[]> = {};

  // Load hooks from settings.json
  const settings = loadSettings();
  if (settings.hooks) {
    for (const [eventType, hookList] of Object.entries(settings.hooks)) {
      if (!allHooks[eventType]) allHooks[eventType] = [];
      allHooks[eventType].push(...hookList.map(h => ({ ...h, source: 'user' })));
    }
  }

  // Load hooks from plugins
  const pluginHooks = loadPluginHooks();
  for (const [eventType, hookList] of Object.entries(pluginHooks)) {
    if (!allHooks[eventType]) allHooks[eventType] = [];
    allHooks[eventType].push(...hookList);
  }

  return allHooks;
}

function loadPluginHooks(): Record<string, Hook[]> {
  const hooks: Record<string, Hook[]> = {};

  if (!fs.existsSync(PLUGINS_CACHE_DIR)) return hooks;

  const pluginDirs = listDirsInDir(PLUGINS_CACHE_DIR);

  for (const pluginDir of pluginDirs) {
    const pluginName = path.basename(pluginDir);

    // Check nested structure (plugin-name/plugin-name/version/hooks/hooks.json)
    const nestedDirs = listDirsInDir(pluginDir);
    for (const nestedDir of nestedDirs) {
      const versionDirs = listDirsInDir(nestedDir);
      for (const versionDir of versionDirs) {
        const hooksJsonPath = path.join(versionDir, 'hooks', 'hooks.json');
        if (fs.existsSync(hooksJsonPath)) {
          try {
            const content = readFileIfExists(hooksJsonPath);
            if (content) {
              const parsed = JSON.parse(content) as { hooks?: Record<string, Hook[]> };
              if (parsed.hooks) {
                for (const [eventType, hookList] of Object.entries(parsed.hooks)) {
                  if (!hooks[eventType]) hooks[eventType] = [];
                  hooks[eventType].push(
                    ...hookList.map(h => ({
                      ...h,
                      source: 'plugin',
                      plugin: pluginName,
                    }))
                  );
                }
              }
            }
          } catch {
            // Ignore parse errors
          }
        }
      }
    }
  }

  return hooks;
}

function detectConflicts(hooks: Record<string, Hook[]>): Array<{
  eventType: string;
  matcher: string;
  count: number;
}> {
  const conflicts: Array<{ eventType: string; matcher: string; count: number }> = [];

  for (const [eventType, hookList] of Object.entries(hooks)) {
    const matcherCounts: Record<string, number> = {};
    for (const hook of hookList) {
      const key = hook.matcher || '*';
      matcherCounts[key] = (matcherCounts[key] || 0) + 1;
    }
    for (const [matcher, count] of Object.entries(matcherCounts)) {
      if (count > 1) {
        conflicts.push({ eventType, matcher, count });
      }
    }
  }

  return conflicts;
}

export default router;
