import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { readFileIfExists, writeFileSafe, listFilesInDir, listDirsInDir, deleteFileSafe } from '../utils/fs'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'

describe('File System Utilities', () => {
  const testDir = path.join(os.tmpdir(), 'claude-manager-test-' + Date.now())

  beforeAll(() => {
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true })
    }
  })

  afterAll(() => {
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true })
    }
  })

  describe('readFileIfExists', () => {
    it('should return null if file does not exist', () => {
      const result = readFileIfExists('/nonexistent/file.txt')
      expect(result).toBeNull()
    })

    it('should return file content if file exists', () => {
      const testFile = path.join(testDir, 'test.txt')
      fs.writeFileSync(testFile, 'test content')
      const result = readFileIfExists(testFile)
      expect(result).toBe('test content')
    })
  })

  describe('writeFileSafe', () => {
    it('should create directory if it does not exist', () => {
      const nestedFile = path.join(testDir, 'nested', 'dir', 'file.txt')
      writeFileSafe(nestedFile, 'nested content')
      expect(fs.existsSync(nestedFile)).toBe(true)
      expect(fs.readFileSync(nestedFile, 'utf-8')).toBe('nested content')
    })
  })

  describe('listFilesInDir', () => {
    it('should return empty array if directory does not exist', () => {
      const result = listFilesInDir('/nonexistent/directory')
      expect(result).toEqual([])
    })

    it('should list files with specified extensions', () => {
      fs.writeFileSync(path.join(testDir, 'file1.md'), '')
      fs.writeFileSync(path.join(testDir, 'file2.txt'), '')
      const result = listFilesInDir(testDir, ['.md'])
      expect(result.length).toBe(1)
      expect(result[0]).toContain('file1.md')
    })
  })

  describe('deleteFileSafe', () => {
    it('should return false if file does not exist', () => {
      const result = deleteFileSafe('/nonexistent/file.txt')
      expect(result).toBe(false)
    })

    it('should delete file and return true', () => {
      const testFile = path.join(testDir, 'to-delete.txt')
      fs.writeFileSync(testFile, 'delete me')
      const result = deleteFileSafe(testFile)
      expect(result).toBe(true)
      expect(fs.existsSync(testFile)).toBe(false)
    })
  })
})