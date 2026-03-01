import * as path from 'path'
import * as fs from 'fs'

/**
 * Security middleware to validate and sanitize file paths
 * Prevents directory traversal attacks and ensures paths stay within allowed directories
 */

export class PathSecurityError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PathSecurityError'
  }
}

/**
 * Validates that a path is safe and within allowed boundaries
 * @param userPath - The path provided by user input
 * @param allowedBaseDirs - Array of allowed base directories
 * @returns Normalized absolute path if valid
 * @throws PathSecurityError if path is invalid or outside allowed directories
 */
export function validatePath(userPath: string, allowedBaseDirs: string[]): string {
  // Normalize the path to resolve .. and .
  const normalizedPath = path.normalize(userPath)

  // Check for null bytes (potential security issue)
  if (normalizedPath.includes('\0')) {
    throw new PathSecurityError('Path contains null bytes')
  }

  // Convert to absolute path
  const absolutePath = path.isAbsolute(normalizedPath)
    ? normalizedPath
    : path.resolve(normalizedPath)

  // Check if path is within any allowed base directory
  const isAllowed = allowedBaseDirs.some(baseDir => {
    const normalizedBase = path.resolve(baseDir)
    return absolutePath.startsWith(normalizedBase + path.sep) || absolutePath === normalizedBase
  })

  if (!isAllowed) {
    throw new PathSecurityError(
      `Path "${userPath}" is outside allowed directories`
    )
  }

  return absolutePath
}

/**
 * Validates that a path exists and is a directory
 */
export function validateDirectory(dirPath: string): string {
  if (!fs.existsSync(dirPath)) {
    throw new PathSecurityError(`Directory does not exist: ${dirPath}`)
  }

  const stats = fs.statSync(dirPath)
  if (!stats.isDirectory()) {
    throw new PathSecurityError(`Path is not a directory: ${dirPath}`)
  }

  return dirPath
}

/**
 * Validates a target directory for export operations
 * Ensures it exists, is writable, and is safe
 */
export function validateExportTarget(targetDir: string): string {
  // List of allowed base directories for export
  // For security, we only allow exports to specific locations
  const allowedBaseDirs = [
    process.cwd(), // Current working directory (project)
    path.join(require('os').homedir(), 'projects'), // User's projects folder
    path.join(require('os').homedir(), 'Documents'), // User's documents
    path.join(require('os').homedir(), 'Desktop'), // User's desktop
    path.join(require('os').homedir(), 'Downloads'), // User's downloads
  ].filter(dir => {
    // Only include directories that exist
    try {
      return fs.existsSync(dir)
    } catch {
      return false
    }
  })

  // Validate the path
  const validatedPath = validatePath(targetDir, allowedBaseDirs)

  // Check if directory exists, create if needed
  if (!fs.existsSync(validatedPath)) {
    try {
      fs.mkdirSync(validatedPath, { recursive: true })
    } catch (err) {
      throw new PathSecurityError(`Cannot create directory: ${validatedPath}`)
    }
  }

  // Verify it's a directory
  validateDirectory(validatedPath)

  // Check if writable
  try {
    fs.accessSync(validatedPath, fs.constants.W_OK)
  } catch {
    throw new PathSecurityError(`Directory is not writable: ${validatedPath}`)
  }

  return validatedPath
}

/**
 * Middleware factory for Express routes
 * Creates middleware that validates paths in request body
 */
export function createPathValidationMiddleware(
  pathFields: string[],
  allowedBaseDirs: string[]
) {
  return (req: any, res: any, next: any) => {
    try {
      for (const field of pathFields) {
        const value = req.body[field]
        if (value && typeof value === 'string') {
          req.body[field] = validatePath(value, allowedBaseDirs)
        }
      }
      next()
    } catch (err) {
      if (err instanceof PathSecurityError) {
        res.status(400).json({
          error: 'Invalid path',
          message: err.message
        })
      } else {
        next(err)
      }
    }
  }
}