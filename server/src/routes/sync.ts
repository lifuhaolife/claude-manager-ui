import { Router } from 'express';
import * as path from 'path';
import * as fs from 'fs';
import { PATHS, getProjectPaths } from '../utils/paths';
import { readFileIfExists, writeFileSafe, ensureDir, listFilesInDir, listDirsInDir } from '../utils/fs';
import { parseMarkdownFile } from '../utils/parser';

const router = Router();

interface SyncSource {
  type: 'global' | 'project';
  path: string;
}

interface SyncTarget {
  projectDir: string;
  resources: {
    skills?: boolean | string[];
    agents?: boolean | string[];
    commands?: boolean | string[];
    config?: boolean;
  };
  mode: 'copy' | 'link' | 'reference';
}

interface SyncConflict {
  resource: string;
  type: 'skill' | 'agent' | 'command';
  sourcePath: string;
  targetPath: string;
  sourceContent: string;
  targetContent: string;
}

/**
 * GET /api/sync/projects - List all available projects
 */
router.get('/projects', (_req, res) => {
  const projects: Array<{ path: string; name: string; hasConfig: boolean }> = [];

  // Scan common project directories
  const homeDir = require('os').homedir();
  const projectDirs = [
    path.join(homeDir, 'projects'),
    path.join(homeDir, 'Documents'),
    path.join(homeDir, 'workspace'),
  ].filter(p => fs.existsSync(p));

  for (const dir of projectDirs) {
    const subDirs = listDirsInDir(dir);
    for (const projectDir of subDirs) {
      const claudeDir = path.join(projectDir, '.claude');
      const hasConfig = fs.existsSync(claudeDir);

      projects.push({
        path: projectDir,
        name: path.basename(projectDir),
        hasConfig,
      });
    }
  }

  res.json({
    projects,
    globalPath: PATHS.claudeMd,
    totalFound: projects.length,
  });
});

/**
 * POST /api/sync/preview - Preview sync operation
 */
router.post('/preview', (req, res) => {
  const { projectDir, resources, mode } = req.body as SyncTarget;

  if (!projectDir) {
    res.status(400).json({
      error: 'Missing project directory',
      message: 'projectDir is required',
    });
    return;
  }

  const targetPaths = getProjectPaths(projectDir);
  const conflicts: SyncConflict[] = [];
  const operations: Array<{ action: string; source: string; target: string }> = [];

  // Check for conflicts
  if (resources.skills) {
    const sourceSkills = listFilesInDir(PATHS.skills, ['.md']);
    const targetSkills = listFilesInDir(targetPaths.skills, ['.md']);

    for (const skillPath of sourceSkills) {
      const skillName = path.basename(skillPath);
      const targetPath = path.join(targetPaths.skills, skillName);

      if (fs.existsSync(targetPath)) {
        const sourceContent = readFileIfExists(skillPath);
        const targetContent = readFileIfExists(targetPath);

        if (sourceContent && targetContent && sourceContent !== targetContent) {
          conflicts.push({
            resource: skillName,
            type: 'skill',
            sourcePath: skillPath,
            targetPath,
            sourceContent,
            targetContent,
          });
        }
      } else {
        operations.push({
          action: 'copy',
          source: skillPath,
          target: targetPath,
        });
      }
    }
  }

  if (resources.agents) {
    const sourceAgents = listFilesInDir(PATHS.agents, ['.md']);
    const targetAgents = listFilesInDir(targetPaths.agents, ['.md']);

    for (const agentPath of sourceAgents) {
      const agentName = path.basename(agentPath);
      const targetPath = path.join(targetPaths.agents, agentName);

      if (fs.existsSync(targetPath)) {
        const sourceContent = readFileIfExists(agentPath);
        const targetContent = readFileIfExists(targetPath);

        if (sourceContent && targetContent && sourceContent !== targetContent) {
          conflicts.push({
            resource: agentName,
            type: 'agent',
            sourcePath: agentPath,
            targetPath,
            sourceContent,
            targetContent,
          });
        }
      } else {
        operations.push({
          action: 'copy',
          source: agentPath,
          target: targetPath,
        });
      }
    }
  }

  res.json({
    projectDir,
    hasConflicts: conflicts.length > 0,
    conflicts,
    operations,
    summary: {
      totalOperations: operations.length,
      totalConflicts: conflicts.length,
    },
  });
});

/**
 * POST /api/sync/execute - Execute sync operation
 */
router.post('/execute', (req, res) => {
  const { projectDir, resources, mode, resolution } = req.body as SyncTarget & {
    resolution?: 'source' | 'target' | 'skip';
  };

  if (!projectDir) {
    res.status(400).json({
      error: 'Missing project directory',
      message: 'projectDir is required',
    });
    return;
  }

  const targetPaths = getProjectPaths(projectDir);
  const synced: string[] = [];
  const errors: Array<{ resource: string; error: string }> = [];

  try {
    // Ensure target directories exist
    ensureDir(targetPaths.skills);
    ensureDir(targetPaths.agents);
    ensureDir(targetPaths.commands);

    // Sync skills
    if (resources.skills) {
      const sourceSkills = listFilesInDir(PATHS.skills, ['.md']);

      for (const skillPath of sourceSkills) {
        try {
          const skillName = path.basename(skillPath);
          const targetPath = path.join(targetPaths.skills, skillName);

          // Check if target exists and resolution
          if (fs.existsSync(targetPath) && resolution !== 'source') {
            if (resolution === 'skip') {
              continue;
            }
            // 'target' means keep target, so skip
            if (resolution === 'target') {
              continue;
            }
          }

          const content = readFileIfExists(skillPath);
          if (content) {
            writeFileSafe(targetPath, content);
            synced.push(`skills/${skillName}`);
          }
        } catch (error) {
          errors.push({
            resource: skillPath,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
    }

    // Sync agents
    if (resources.agents) {
      const sourceAgents = listFilesInDir(PATHS.agents, ['.md']);

      for (const agentPath of sourceAgents) {
        try {
          const agentName = path.basename(agentPath);
          const targetPath = path.join(targetPaths.agents, agentName);

          if (fs.existsSync(targetPath) && resolution !== 'source') {
            if (resolution === 'skip') {
              continue;
            }
            if (resolution === 'target') {
              continue;
            }
          }

          const content = readFileIfExists(agentPath);
          if (content) {
            writeFileSafe(targetPath, content);
            synced.push(`agents/${agentName}`);
          }
        } catch (error) {
          errors.push({
            resource: agentPath,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
    }

    // Sync commands
    if (resources.commands) {
      const sourceCommands = listFilesInDir(PATHS.commands, ['.md']);

      for (const cmdPath of sourceCommands) {
        try {
          const cmdName = path.basename(cmdPath);
          const targetPath = path.join(targetPaths.commands, cmdName);

          if (fs.existsSync(targetPath) && resolution !== 'source') {
            if (resolution === 'skip') {
              continue;
            }
            if (resolution === 'target') {
              continue;
            }
          }

          const content = readFileIfExists(cmdPath);
          if (content) {
            writeFileSafe(targetPath, content);
            synced.push(`commands/${cmdName}`);
          }
        } catch (error) {
          errors.push({
            resource: cmdPath,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
    }

    res.json({
      success: true,
      projectDir,
      synced,
      errors,
      summary: {
        totalSynced: synced.length,
        totalErrors: errors.length,
      },
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({
      error: 'Sync failed',
      message: error instanceof Error ? error.message : String(error),
      synced,
      errors,
    });
  }
});

export default router;