import * as os from 'os';
import * as path from 'path';

export const CLAUDE_HOME = path.join(os.homedir(), '.claude');

export const PATHS = {
  skills: path.join(CLAUDE_HOME, 'skills'),
  agents: path.join(CLAUDE_HOME, 'agents'),
  commands: path.join(CLAUDE_HOME, 'commands'),
  plugins: path.join(CLAUDE_HOME, 'plugins'),
  rules: path.join(CLAUDE_HOME, 'rules'),
  settings: path.join(CLAUDE_HOME, 'settings.json'),
  claudeMd: path.join(CLAUDE_HOME, 'CLAUDE.md'),
};

export function getProjectPaths(projectDir: string) {
  const claudeDir = path.join(projectDir, '.claude');
  return {
    root: claudeDir,
    skills: path.join(claudeDir, 'skills'),
    agents: path.join(claudeDir, 'agents'),
    commands: path.join(claudeDir, 'commands'),
    plugins: path.join(claudeDir, 'plugins'),
    settings: path.join(claudeDir, 'settings.json'),
    claudeMd: path.join(claudeDir, 'CLAUDE.md'),
  };
}
