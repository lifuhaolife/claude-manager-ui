import { z } from 'zod'

/**
 * Template definitions for skills and agents
 */

export interface Template {
  id: string
  name: string
  description: string
  category: 'skill' | 'agent'
  content: string
  variables?: TemplateVariable[]
  tags?: string[]
  author?: string
}

export interface TemplateVariable {
  name: string
  label: string
  type: 'text' | 'select' | 'boolean'
  default?: string | boolean
  options?: string[] // For select type
  required?: boolean
}

export const SkillTemplates: Template[] = [
  {
    id: 'skill:blank',
    name: 'Blank Skill',
    description: 'Start from scratch with a minimal template',
    category: 'skill',
    content: `# {{name}}

{{description}}

## Usage

[Describe how to use this skill]

## Examples

\`\`\`
[Add example code or commands]
\`\`\`
`,
    variables: [
      { name: 'name', label: 'Skill Name', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'text', default: 'A custom skill for...' },
    ],
    tags: ['basic'],
  },
  {
    id: 'skill:code-review',
    name: 'Code Review',
    description: 'Template for code review skills',
    category: 'skill',
    content: `# {{name}}

You are a code reviewer specializing in {{language}} development.

## Review Focus

- **Code Quality**: {{qualityFocus}}
- **Performance**: Identify performance bottlenecks and optimization opportunities
- **Security**: Check for common vulnerabilities and security best practices
- **Testing**: Ensure adequate test coverage

## Review Checklist

{{#checkSecurity}}
### Security
- [ ] No hardcoded secrets or credentials
- [ ] Input validation is present
- [ ] SQL injection prevention
- [ ] XSS prevention
{{/checkSecurity}}

### Code Style
- [ ] Follows {{language}} best practices
- [ ] Proper error handling
- [ ] Clear naming conventions

## Output Format

Provide feedback in the following structure:

1. **Summary**: Brief overview of the code
2. **Issues**: List of problems found (Critical, High, Medium, Low)
3. **Suggestions**: Recommendations for improvement
4. **Positive Aspects**: What was done well
`,
    variables: [
      { name: 'name', label: 'Skill Name', type: 'text', default: 'Code Review' },
      { name: 'language', label: 'Programming Language', type: 'select', options: ['TypeScript', 'JavaScript', 'Python', 'Go', 'Rust', 'Java'], default: 'TypeScript' },
      { name: 'qualityFocus', label: 'Quality Focus', type: 'text', default: 'Clean code, maintainability, and best practices' },
      { name: 'checkSecurity', label: 'Include Security Checks', type: 'boolean', default: true },
    ],
    tags: ['code-review', 'quality'],
    author: 'Claude Manager',
  },
  {
    id: 'skill:api-design',
    name: 'API Design Guide',
    description: 'Template for API design and documentation skills',
    category: 'skill',
    content: `# {{name}}

Guidelines for designing RESTful APIs following best practices.

## Principles

1. **Resource-Based**: Use nouns for endpoints, not verbs
2. **HTTP Methods**: Use appropriate methods (GET, POST, PUT, DELETE, PATCH)
3. **Status Codes**: Return appropriate HTTP status codes
4. **Versioning**: {{versioningStrategy}}

## Endpoint Structure

\`\`\`
{{baseUrl}}/v{{apiVersion}}/{{resource}}
\`\`\`

## Response Format

### Success Response
\`\`\`json
{
  "success": true,
  "data": {},
  "meta": {
    "timestamp": "ISO-8601",
    "requestId": "uuid"
  }
}
\`\`\`

### Error Response
\`\`\`json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": []
  }
}
\`\`\`

## Authentication

{{authentication}}

## Rate Limiting

- Default: {{rateLimit}} requests per minute
- Include \`Retry-After\` header on 429 responses
`,
    variables: [
      { name: 'name', label: 'Skill Name', type: 'text', default: 'API Design Guide' },
      { name: 'baseUrl', label: 'Base URL', type: 'text', default: 'https://api.example.com' },
      { name: 'apiVersion', label: 'API Version', type: 'text', default: '1' },
      { name: 'versioningStrategy', label: 'Versioning Strategy', type: 'select', options: ['URL path (/v1/)', 'Header (Accept-Version)', 'Query param (?v=1)'], default: 'URL path (/v1/)' },
      { name: 'authentication', label: 'Authentication Method', type: 'select', options: ['JWT Bearer', 'API Key', 'OAuth 2.0', 'None'], default: 'JWT Bearer' },
      { name: 'rateLimit', label: 'Rate Limit', type: 'text', default: '100' },
    ],
    tags: ['api', 'rest', 'documentation'],
  },
]

export const AgentTemplates: Template[] = [
  {
    id: 'agent:general',
    name: 'General Purpose Agent',
    description: 'A versatile agent for general development tasks',
    category: 'agent',
    content: `# {{name}}

## Purpose

{{purpose}}

## Capabilities

- Read and analyze code
- Write and modify files
- Execute shell commands
- Search and research

## Tools

{{#useRead}}- Read: Can read file contents{{/useRead}}
{{#useWrite}}- Write: Can create and modify files{{/useWrite}}
{{#useBash}}- Bash: Can execute shell commands{{/useBash}}
{{#useSearch}}- Search: Can search files and code{{/useSearch}}

## Behavior

1. **Thorough Analysis**: Always analyze the full context before making changes
2. **Clear Communication**: Explain reasoning and ask for clarification when needed
3. **Safe Operations**: Validate before destructive operations
4. **Documentation**: Document changes and provide context

## Constraints

- Maximum file size: {{maxFileSize}}MB
- Timeout for operations: {{timeout}}s
- Require confirmation for: {{requireConfirmation}}
`,
    variables: [
      { name: 'name', label: 'Agent Name', type: 'text', default: 'General Assistant' },
      { name: 'purpose', label: 'Purpose', type: 'text', default: 'Assist with general development tasks' },
      { name: 'useRead', label: 'Can Read Files', type: 'boolean', default: true },
      { name: 'useWrite', label: 'Can Write Files', type: 'boolean', default: true },
      { name: 'useBash', label: 'Can Run Commands', type: 'boolean', default: true },
      { name: 'useSearch', label: 'Can Search', type: 'boolean', default: true },
      { name: 'maxFileSize', label: 'Max File Size (MB)', type: 'text', default: '5' },
      { name: 'timeout', label: 'Timeout (seconds)', type: 'text', default: '30' },
      { name: 'requireConfirmation', label: 'Require Confirmation For', type: 'select', options: ['All changes', 'Destructive operations only', 'Never'], default: 'Destructive operations only' },
    ],
    tags: ['general', 'development'],
  },
  {
    id: 'agent:testing',
    name: 'Test-Driven Development Agent',
    description: 'Agent specialized in TDD workflow and testing',
    category: 'agent',
    content: `# {{name}}

## Specialization

Test-Driven Development (TDD) for {{language}}

## TDD Workflow

1. **RED**: Write failing tests first
2. **GREEN**: Write minimal code to pass tests
3. **REFACTOR**: Improve code while keeping tests green

## Test Framework

{{testFramework}}

## Coverage Requirements

- Minimum coverage: {{minCoverage}}%
- Must cover:
  - All public APIs
  - Edge cases
  - Error scenarios

## Test Organization

\`\`\`
tests/
├── unit/           # Unit tests
├── integration/    # Integration tests
├── e2e/           # End-to-end tests
└── __mocks__/     # Mock files
\`\`\`

## Best Practices

1. **Descriptive Names**: Test names should describe the expected behavior
2. **Arrange-Act-Assert**: Follow AAA pattern
3. **Single Responsibility**: One assertion per test when possible
4. **DRY**: Use fixtures and helpers to avoid repetition

## Tools

- Read: Read source code and test files
- Write: Create and modify test files
- Bash: Run tests and check coverage
`,
    variables: [
      { name: 'name', label: 'Agent Name', type: 'text', default: 'TDD Agent' },
      { name: 'language', label: 'Language', type: 'select', options: ['TypeScript', 'JavaScript', 'Python', 'Go', 'Rust', 'Java'], default: 'TypeScript' },
      { name: 'testFramework', label: 'Test Framework', type: 'select', options: ['Vitest + React Testing Library', 'Jest', 'pytest', 'Go testing', 'cargo test'], default: 'Vitest + React Testing Library' },
      { name: 'minCoverage', label: 'Minimum Coverage %', type: 'text', default: '80' },
    ],
    tags: ['testing', 'tdd', 'quality'],
  },
]

export const AllTemplates = [...SkillTemplates, ...AgentTemplates]

/**
 * Get templates by category
 */
export function getTemplatesByCategory(category: 'skill' | 'agent'): Template[] {
  return AllTemplates.filter(t => t.category === category)
}

/**
 * Get template by ID
 */
export function getTemplateById(id: string): Template | undefined {
  return AllTemplates.find(t => t.id === id)
}

/**
 * Template processing schema
 */
export const ProcessTemplateSchema = z.object({
  templateId: z.string(),
  variables: z.record(z.string(), z.union([z.string(), z.boolean()])),
})