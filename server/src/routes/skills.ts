import { Router } from 'express';
import * as path from 'path';
import { PATHS, CLAUDE_HOME } from '../utils/paths';
import { readFileIfExists, writeFileSafe, listFilesInDir, listDirsInDir } from '../utils/fs';
import { parseMarkdownFile } from '../utils/parser';

const router = Router();

const PLUGINS_CACHE_DIR = path.join(CLAUDE_HOME, 'plugins', 'cache');

router.get('/', (_req, res) => {
  const skills = loadAllSkills();
  res.json(skills);
});

router.get('/:name', (req, res) => {
  const { name } = req.params;
  const skills = loadAllSkills();
  const skill = skills.find(s => s.name === name);
  if (!skill) {
    res.status(404).json({ error: 'Skill not found' });
    return;
  }
  res.json(skill);
});

router.put('/:name', (req, res) => {
  const { name } = req.params;
  const { content, filePath } = req.body as { content: string; filePath?: string };

  if (!content) {
    res.status(400).json({ error: 'Content is required' });
    return;
  }

  const targetPath = filePath || path.join(PATHS.skills, `${name}.md`);
  try {
    writeFileSafe(targetPath, content);
    res.json({ success: true, filePath: targetPath });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

function loadAllSkills() {
  const skills = [];

  // Load from direct .md files in skills dir
  const directFiles = listFilesInDir(PATHS.skills, ['.md']);
  for (const filePath of directFiles) {
    const content = readFileIfExists(filePath);
    if (content) {
      skills.push({ ...parseMarkdownFile(filePath, content), source: 'global' });
    }
  }

  // Load from subdirectories (plugin-based skills)
  const subDirs = listDirsInDir(PATHS.skills);
  for (const dir of subDirs) {
    const subFiles = listFilesInDir(dir, ['.md']);
    for (const filePath of subFiles) {
      const content = readFileIfExists(filePath);
      if (content) {
        const parsed = parseMarkdownFile(filePath, content);
        parsed.tags = [...parsed.tags, path.basename(dir)];
        skills.push({ ...parsed, source: 'plugin', plugin: path.basename(dir) });
      }
    }
  }

  // Load from plugin cache directories
  const pluginSkills = loadFromPluginCache('skills');
  skills.push(...pluginSkills);

  return skills;
}

function loadFromPluginCache(resourceType: 'skills' | 'agents' | 'commands'): Array<{ name: string; filePath: string; title: string; description: string; tags: string[]; content: string; source: string; plugin?: string }> {
  const items: Array<{ name: string; filePath: string; title: string; description: string; tags: string[]; content: string; source: string; plugin?: string }> = [];
  if (!listDirsInDir(PLUGINS_CACHE_DIR).length) return items;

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
