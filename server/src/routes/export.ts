import { Router } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { PATHS, CLAUDE_HOME } from '../utils/paths';
import { readFileIfExists, writeFileSafe, ensureDir, listFilesInDir, listDirsInDir } from '../utils/fs';
import { validateExportTarget, PathSecurityError } from '../middleware/pathValidation';
import { validateBody, ExportConfigSchema } from '../middleware/validation';

const router = Router();

interface ExportConfig {
  targetDir: string;
  include: {
    claudeMd: boolean;
    settings: boolean;
    skills: string[];     // skill names to include
    agents: string[];     // agent names to include
    commands: string[];   // command names to include
    rules: boolean;
  };
}

interface ExportPreview {
  files: Array<{ path: string; type: string; content?: string }>;
  totalFiles: number;
}

// POST /api/export/preview - preview what will be exported
router.post('/preview', validateBody(ExportConfigSchema), (req, res) => {
  const config = req.body;
  const preview = buildExportPreview(config);
  res.json(preview);
});

// POST /api/export/run - actually export
router.post('/run', validateBody(ExportConfigSchema), (req, res) => {
  const config = req.body;

  if (!config.targetDir) {
    res.status(400).json({ error: 'Target directory is required' });
    return;
  }

  // Security: Validate the target directory path
  let validatedTargetDir: string;
  try {
    validatedTargetDir = validateExportTarget(config.targetDir);
  } catch (err) {
    if (err instanceof PathSecurityError) {
      res.status(400).json({
        error: 'Invalid target directory',
        message: err.message
      });
      return;
    }
    throw err;
  }

  try {
    const claudeDir = path.join(validatedTargetDir, '.claude');
    ensureDir(claudeDir);

    const exported: string[] = [];

    // Export CLAUDE.md
    if (config.include.claudeMd) {
      const content = readFileIfExists(PATHS.claudeMd);
      if (content) {
        writeFileSafe(path.join(claudeDir, 'CLAUDE.md'), content);
        exported.push('CLAUDE.md');
      }
    }

    // Export settings.json
    if (config.include.settings) {
      const content = readFileIfExists(PATHS.settings);
      if (content) {
        writeFileSafe(path.join(claudeDir, 'settings.json'), content);
        exported.push('settings.json');
      }
    }

    // Export skills
    if (config.include.skills.length > 0) {
      const skillsDir = path.join(claudeDir, 'skills');
      ensureDir(skillsDir);
      for (const skillName of config.include.skills) {
        const skillPath = findFileByName(PATHS.skills, skillName, ['.md']);
        if (skillPath) {
          const content = readFileIfExists(skillPath);
          if (content) {
            writeFileSafe(path.join(skillsDir, `${skillName}.md`), content);
            exported.push(`skills/${skillName}.md`);
          }
        }
      }
    }

    // Export agents
    if (config.include.agents.length > 0) {
      const agentsDir = path.join(claudeDir, 'agents');
      ensureDir(agentsDir);
      for (const agentName of config.include.agents) {
        const agentPath = findFileByName(PATHS.agents, agentName, ['.md']);
        if (agentPath) {
          const content = readFileIfExists(agentPath);
          if (content) {
            writeFileSafe(path.join(agentsDir, `${agentName}.md`), content);
            exported.push(`agents/${agentName}.md`);
          }
        }
      }
    }

    // Export commands
    if (config.include.commands.length > 0) {
      const commandsDir = path.join(claudeDir, 'commands');
      ensureDir(commandsDir);
      for (const cmdName of config.include.commands) {
        const cmdPath = findFileByName(PATHS.commands, cmdName, ['.md']);
        if (cmdPath) {
          const content = readFileIfExists(cmdPath);
          if (content) {
            writeFileSafe(path.join(commandsDir, `${cmdName}.md`), content);
            exported.push(`commands/${cmdName}.md`);
          }
        }
      }
    }

    // Export rules
    if (config.include.rules && fs.existsSync(PATHS.rules)) {
      copyDirToTarget(PATHS.rules, path.join(claudeDir, 'rules'));
      exported.push('rules/');
    }

    res.json({ success: true, exported, targetDir: validatedTargetDir });
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({
      error: 'Export failed',
      message: err instanceof Error ? err.message : String(err)
    });
  }
});

function buildExportPreview(config: ExportConfig): ExportPreview {
  const files: Array<{ path: string; type: string; content?: string }> = [];

  if (config.include.claudeMd) {
    const content = readFileIfExists(PATHS.claudeMd);
    if (content) files.push({ path: '.claude/CLAUDE.md', type: 'markdown', content: content.slice(0, 500) });
  }

  if (config.include.settings) {
    const content = readFileIfExists(PATHS.settings);
    if (content) files.push({ path: '.claude/settings.json', type: 'json', content: content.slice(0, 500) });
  }

  for (const skillName of config.include.skills) {
    files.push({ path: `.claude/skills/${skillName}.md`, type: 'skill' });
  }

  for (const agentName of config.include.agents) {
    files.push({ path: `.claude/agents/${agentName}.md`, type: 'agent' });
  }

  for (const cmdName of config.include.commands) {
    files.push({ path: `.claude/commands/${cmdName}.md`, type: 'command' });
  }

  if (config.include.rules) {
    files.push({ path: '.claude/rules/', type: 'directory' });
  }

  return { files, totalFiles: files.length };
}

function findFileByName(dirPath: string, name: string, extensions: string[]): string | null {
  const allFiles = listFilesInDir(dirPath, extensions);
  return allFiles.find(f => path.basename(f, path.extname(f)) === name) || null;
}

function copyDirToTarget(src: string, dest: string): void {
  ensureDir(dest);
  if (!fs.existsSync(src)) return;
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirToTarget(srcPath, destPath);
    } else {
      const content = readFileIfExists(srcPath);
      if (content !== null) writeFileSafe(destPath, content);
    }
  }
}

export default router;
