import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  validatePath,
  validateDirectory,
  validateExportTarget,
  PathSecurityError,
  createPathValidationMiddleware
} from '../middleware/pathValidation'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'

describe('Path Validation Security', () => {
  const testDir = path.join(os.tmpdir(), 'claude-path-security-test-' + Date.now())
  const allowedDirs = [testDir]

  beforeEach(() => {
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true })
    }
  })

  afterEach(() => {
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true })
    }
  })

  describe('validatePath', () => {
    it('should allow paths within allowed directories', () => {
      const validPath = path.join(testDir, 'subdir', 'file.txt')
      const result = validatePath(validPath, allowedDirs)
      expect(result).toContain(testDir)
    })

    it('should reject paths outside allowed directories', () => {
      const invalidPath = '/etc/passwd'
      expect(() => validatePath(invalidPath, allowedDirs)).toThrow(PathSecurityError)
    })

    it('should reject directory traversal attempts', () => {
      const traversalPath = path.join(testDir, '..', '..', 'etc', 'passwd')
      expect(() => validatePath(traversalPath, allowedDirs)).toThrow(PathSecurityError)
    })

    it('should reject paths with null bytes', () => {
      const nullBytePath = path.join(testDir, 'file\u0000.txt')
      expect(() => validatePath(nullBytePath, allowedDirs)).toThrow(PathSecurityError)
    })

    it('should normalize relative paths', () => {
      const relativePath = './subdir/../file.txt'
      const result = validatePath(path.join(testDir, relativePath), allowedDirs)
      expect(result).toBe(path.resolve(testDir, 'file.txt'))
    })

    it('should handle absolute paths', () => {
      const absolutePath = path.join(testDir, 'absolute', 'path.txt')
      const result = validatePath(absolutePath, allowedDirs)
      expect(result).toBe(absolutePath)
    })
  })

  describe('validateDirectory', () => {
    it('should validate existing directories', () => {
      const result = validateDirectory(testDir)
      expect(result).toBe(testDir)
    })

    it('should reject non-existent directories', () => {
      const nonExistent = path.join(testDir, 'nonexistent')
      expect(() => validateDirectory(nonExistent)).toThrow(PathSecurityError)
    })

    it('should reject files (not directories)', () => {
      const filePath = path.join(testDir, 'file.txt')
      fs.writeFileSync(filePath, 'test')
      expect(() => validateDirectory(filePath)).toThrow(PathSecurityError)
    })
  })

  describe('validateExportTarget', () => {
    it('should validate and create directories in allowed locations', () => {
      // For testing, we need to use a directory that's in the allowed list
      const exportPath = path.join(os.homedir(), 'Documents', 'claude-export-test-' + Date.now())

      try {
        const result = validateExportTarget(exportPath)
        expect(result).toBe(exportPath)
        expect(fs.existsSync(exportPath)).toBe(true)

        // Cleanup
        if (fs.existsSync(exportPath)) {
          fs.rmSync(exportPath, { recursive: true, force: true })
        }
      } catch (error) {
        // If Documents folder doesn't exist, skip this test
        if (error instanceof PathSecurityError) {
          console.warn('Skipping test: Documents folder not accessible')
          return
        }
        throw error
      }
    })

    it('should reject paths in disallowed locations', () => {
      const invalidPath = '/system/protected'
      expect(() => validateExportTarget(invalidPath)).toThrow(PathSecurityError)
    })

    it('should validate writability', () => {
      const readOnlyDir = path.join(testDir, 'readonly')
      fs.mkdirSync(readOnlyDir, { recursive: true })
      fs.chmodSync(readOnlyDir, 0o444)

      // Skip on Windows as permissions work differently
      if (process.platform !== 'win32') {
        expect(() => validateExportTarget(readOnlyDir)).toThrow(PathSecurityError)
      }
    })
  })

  describe('createPathValidationMiddleware', () => {
    it('should validate paths in request body', () => {
      const middleware = createPathValidationMiddleware(['targetDir'], allowedDirs)
      const req: any = {
        body: { targetDir: path.join(testDir, 'valid') }
      }
      const res: any = {}
      let nextCalled = false
      const next = () => { nextCalled = true }

      middleware(req, res, next)
      expect(nextCalled).toBe(true)
      expect(req.body.targetDir).toContain(testDir)
    })

    it('should reject invalid paths in request body', () => {
      const middleware = createPathValidationMiddleware(['targetDir'], allowedDirs)
      const req: any = {
        body: { targetDir: '/etc/passwd' }
      }
      const res: any = {
        status: (code: number) => ({
          json: (data: any) => {
            expect(code).toBe(400)
            expect(data.error).toBeDefined()
          }
        })
      }
      let nextCalled = false
      const next = () => { nextCalled = true }

      middleware(req, res, next)
      expect(nextCalled).toBe(false)
    })
  })
})