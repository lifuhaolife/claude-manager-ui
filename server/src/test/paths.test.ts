import { describe, it, expect } from 'vitest'
import { PATHS, CLAUDE_HOME, getProjectPaths } from '../utils/paths'
import * as path from 'path'
import * as os from 'os'

describe('Path Utilities', () => {
  describe('CLAUDE_HOME', () => {
    it('should point to .claude directory in user home', () => {
      const expected = path.join(os.homedir(), '.claude')
      expect(CLAUDE_HOME).toBe(expected)
    })
  })

  describe('PATHS', () => {
    it('should define all required paths', () => {
      expect(PATHS.skills).toBeDefined()
      expect(PATHS.agents).toBeDefined()
      expect(PATHS.commands).toBeDefined()
      expect(PATHS.plugins).toBeDefined()
      expect(PATHS.rules).toBeDefined()
      expect(PATHS.settings).toBeDefined()
      expect(PATHS.claudeMd).toBeDefined()
    })

    it('should have paths under CLAUDE_HOME', () => {
      expect(PATHS.skills.startsWith(CLAUDE_HOME)).toBe(true)
      expect(PATHS.agents.startsWith(CLAUDE_HOME)).toBe(true)
    })
  })

  describe('getProjectPaths', () => {
    it('should return project-specific paths', () => {
      const projectDir = '/test/project'
      const paths = getProjectPaths(projectDir)

      expect(paths.root).toBe(path.join(projectDir, '.claude'))
      expect(paths.skills).toBe(path.join(projectDir, '.claude', 'skills'))
      expect(paths.agents).toBe(path.join(projectDir, '.claude', 'agents'))
    })
  })
})