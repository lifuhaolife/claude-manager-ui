import { Router } from 'express';
import * as path from 'path';
import { PATHS, CLAUDE_HOME } from '../utils/paths';
import { readFileIfExists, writeFileSafe, listFilesInDir, listDirsInDir, deleteFileSafe, ensureDir } from '../utils/fs';
import { parseMarkdownFile } from '../utils/parser';
import { validateBody, CreateSkillSchema } from '../middleware/validation';
import { writeLimiter } from '../middleware/rateLimit';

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

// POST /api/skills - Create a new skill
router.post('/', writeLimiter, validateBody(CreateSkillSchema), (req, res) => {
  const { name, content, description } = req.body;

  // Ensure skills directory exists
  ensureDir(PATHS.skills);

  // Create file path
  const filePath = path.join(PATHS.skills, `${name}.md`);

  // Check if skill already exists
  const existingContent = readFileIfExists(filePath);
  if (existingContent) {
    res.status(409).json({
      error: 'Skill already exists',
      message: `A skill named "${name}" already exists. Use PUT to update it.`
    });
    return;
  }

  try {
    // Prepare content with optional frontmatter
    let fileContent = content;
    if (description) {
      fileContent = `---
description: ${description}
---

${content}`;
    }

    writeFileSafe(filePath, fileContent);

    // Return the created skill
    const savedContent = readFileIfExists(filePath);
    if (savedContent) {
      const skill = parseMarkdownFile(filePath, savedContent);
      res.status(201).json({
        success: true,
        message: 'Skill created successfully',
        skill: { ...skill, source: 'global' }
      });
    } else {
      res.status(201).json({
        success: true,
        message: 'Skill created successfully',
        filePath
      });
    }
  } catch (err) {
    console.error('Error creating skill:', err);
    res.status(500).json({
      error: 'Failed to create skill',
      message: err instanceof Error ? err.message : String(err)
    });
  }
});

// DELETE /api/skills/:name - Delete a skill
router.delete('/:name', writeLimiter, (req, res) => {
  const { name } = req.params;

  // Validate name to prevent directory traversal
  if (name.includes('..') || name.includes('/') || name.includes('\\')) {
    res.status(400).json({
      error: 'Invalid skill name',
      message: 'Skill name cannot contain path separators or parent directory references'
    });
    return;
  }

  // Find the skill file
  const filePath = path.join(PATHS.skills, `${name}.md`);

  // Check if file exists
  const content = readFileIfExists(filePath);
  if (!content) {
    res.status(404).json({
      error: 'Skill not found',
      message: `No skill named "${name}" found`
    });
    return;
  }

  try {
    const deleted = deleteFileSafe(filePath);
    if (deleted) {
      res.json({
        success: true,
        message: 'Skill deleted successfully',
        name
      });
    } else {
      res.status(500).json({
        error: 'Failed to delete skill',
        message: 'Could not delete the skill file'
      });
    }
  } catch (err) {
    console.error('Error deleting skill:', err);
    res.status(500).json({
      error: 'Failed to delete skill',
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
