import { z } from 'zod'

/**
 * Zod schemas for validating API inputs
 */

// Export configuration schema
export const ExportConfigSchema = z.object({
  targetDir: z.string()
    .min(1, 'Target directory is required')
    .max(500, 'Path too long')
    .refine(val => !val.includes('..'), 'Path cannot contain ".."')
    .refine(val => !val.includes('\0'), 'Path cannot contain null bytes'),
  include: z.object({
    claudeMd: z.boolean().default(false),
    settings: z.boolean().default(false),
    skills: z.array(z.string().min(1)).default([]),
    agents: z.array(z.string().min(1)).default([]),
    commands: z.array(z.string().min(1)).default([]),
    rules: z.boolean().default(false),
  }),
})

// Skill creation schema
export const CreateSkillSchema = z.object({
  name: z.string()
    .min(1, 'Name is required')
    .max(100, 'Name too long')
    .regex(/^[a-z0-9-]+$/, 'Name must be lowercase alphanumeric with dashes only'),
  content: z.string()
    .min(1, 'Content is required')
    .max(100000, 'Content too large'),
  description: z.string().max(500).optional(),
})

// Agent creation schema
export const CreateAgentSchema = z.object({
  name: z.string()
    .min(1, 'Name is required')
    .max(100, 'Name too long')
    .regex(/^[a-z0-9-]+$/, 'Name must be lowercase alphanumeric with dashes only'),
  content: z.string()
    .min(1, 'Content is required')
    .max(100000, 'Content too large'),
  type: z.enum(['general-purpose', 'specialized']).optional(),
})

// Command creation schema
export const CreateCommandSchema = z.object({
  name: z.string()
    .min(1, 'Name is required')
    .max(100, 'Name too long')
    .regex(/^[a-z0-9-]+$/, 'Name must be lowercase alphanumeric with dashes only'),
  content: z.string()
    .min(1, 'Content is required')
    .max(100000, 'Content too large'),
  alias: z.string().max(50).optional(),
})

// Hook creation schema
export const CreateHookSchema = z.object({
  name: z.string()
    .min(1, 'Name is required')
    .max(100, 'Name too long'),
  type: z.enum(['PreToolUse', 'PostToolUse', 'Stop']),
  command: z.string().min(1, 'Command is required'),
  enabled: z.boolean().default(true),
})

// Plugin installation schema
export const InstallPluginSchema = z.object({
  name: z.string().min(1, 'Plugin name is required'),
  version: z.string().optional(),
  source: z.enum(['npm', 'github', 'local']).default('npm'),
})

// Settings update schema
export const UpdateSettingsSchema = z.object({
  autoApprove: z.boolean().optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  language: z.string().min(2).max(10).optional(),
  extendedThinking: z.boolean().optional(),
})

// Template processing schema
export const ProcessTemplateSchema = z.object({
  templateId: z.string().min(1, 'Template ID is required'),
  variables: z.record(z.string(), z.union([z.string(), z.boolean()])),
})

/**
 * Type exports derived from schemas
 */
export type ExportConfig = z.infer<typeof ExportConfigSchema>
export type CreateSkillInput = z.infer<typeof CreateSkillSchema>
export type CreateAgentInput = z.infer<typeof CreateAgentSchema>
export type CreateCommandInput = z.infer<typeof CreateCommandSchema>
export type CreateHookInput = z.infer<typeof CreateHookSchema>
export type InstallPluginInput = z.infer<typeof InstallPluginSchema>
export type UpdateSettingsInput = z.infer<typeof UpdateSettingsSchema>

/**
 * Generic validation error response
 */
export interface ValidationErrorResponse {
  error: 'Validation failed'
  details: Array<{
    field: string
    message: string
  }>
}

/**
 * Validates input against a Zod schema
 * Returns the validated data or throws with formatted errors
 */
export function validateInput<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data)

  if (!result.success) {
    const error = result.error as any
    const errors: ValidationErrorResponse = {
      error: 'Validation failed',
      details: (error?.errors || []).map((err: any) => ({
        field: err.path.join('.'),
        message: err.message,
      })),
    }
    throw errors
  }

  return result.data
}

/**
 * Express middleware factory for validating request body
 */
export function validateBody(schema: z.ZodSchema) {
  return (req: any, res: any, next: any) => {
    try {
      req.body = validateInput(schema, req.body)
      next()
    } catch (err) {
      if (typeof err === 'object' && err !== null && 'error' in err) {
        res.status(400).json(err)
      } else {
        next(err)
      }
    }
  }
}