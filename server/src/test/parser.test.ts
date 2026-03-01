import { describe, it, expect } from 'vitest'
import { parseMarkdownFile, extractAgentInfo } from '../utils/parser'
import * as path from 'path'

describe('Markdown Parser', () => {
  describe('parseMarkdownFile', () => {
    it('should parse markdown with frontmatter', () => {
      const markdown = `---
title: My Skill
description: A test skill
tags:
  - test
  - example
---

# Content here`

      const result = parseMarkdownFile('/test/skill.md', markdown)
      expect(result.name).toBe('skill')
      expect(result.title).toBe('My Skill')
      expect(result.description).toBe('A test skill')
      expect(result.tags).toEqual(['test', 'example'])
      expect(result.content).toContain('# Content here')
    })

    it('should use filename as name and title when no frontmatter', () => {
      const markdown = `# Just Content

No frontmatter here.`

      const result = parseMarkdownFile('/test/my-skill.md', markdown)
      expect(result.name).toBe('my-skill')
      expect(result.title).toBe('Just Content')
      expect(result.frontmatter).toEqual({})
    })

    it('should handle empty markdown', () => {
      const result = parseMarkdownFile('/test/empty.md', '')
      expect(result.name).toBe('empty')
      expect(result.title).toBe('empty')
      expect(result.content).toBe('')
    })

    it('should handle malformed frontmatter gracefully', () => {
      const markdown = `---
invalid yaml: [unclosed
---

# Content`

      const result = parseMarkdownFile('/test/bad.md', markdown)
      // Should not throw, just return empty frontmatter
      expect(result.frontmatter).toEqual({})
      expect(result.name).toBe('bad')
    })

    it('should use parent directory name for SKILL.md files', () => {
      const markdown = `---
title: Test Skill
---

Content`

      const result = parseMarkdownFile('/skills/my-awesome-skill/SKILL.md', markdown)
      expect(result.name).toBe('my-awesome-skill')
      expect(result.filePath).toBe('/skills/my-awesome-skill/SKILL.md')
    })

    it('should extract title from first H1 if not in frontmatter', () => {
      const markdown = `---
description: A description
---

# My Awesome Title

Content here`

      const result = parseMarkdownFile('/test/file.md', markdown)
      expect(result.title).toBe('My Awesome Title')
    })

    it('should extract description from first paragraph if not in frontmatter', () => {
      const markdown = `# Title

This is the first paragraph that serves as a description. It should be extracted automatically.

More content here.`

      const result = parseMarkdownFile('/test/file.md', markdown)
      expect(result.description).toContain('This is the first paragraph')
    })

    it('should handle string tags', () => {
      const markdown = `---
tags: single-tag
---

Content`

      const result = parseMarkdownFile('/test/file.md', markdown)
      expect(result.tags).toEqual(['single-tag'])
    })

    it('should truncate long descriptions', () => {
      const longDesc = 'A'.repeat(300)
      const markdown = `# Title

${longDesc}`

      const result = parseMarkdownFile('/test/file.md', markdown)
      expect(result.description.length).toBeLessThanOrEqual(200)
    })
  })

  describe('extractAgentInfo', () => {
    it('should extract model information', () => {
      const content = `
# My Agent

Model: sonnet-4-6

This agent uses the Sonnet model.
`
      const info = extractAgentInfo(content)
      expect(info.model).toBe('sonnet-4-6')
    })

    it('should extract trigger information', () => {
      const content = `
# Agent

Trigger when: user asks about testing

Instructions here.
`
      const info = extractAgentInfo(content)
      expect(info.triggerWhen).toBe('user asks about testing')
    })

    it('should extract tools list', () => {
      const content = `
# Agent

Tools: Read, Write, Bash

Agent can use these tools.
`
      const info = extractAgentInfo(content)
      expect(info.tools).toEqual(['Read', 'Write', 'Bash'])
    })

    it('should handle tools separated by semicolon', () => {
      const content = 'Tools: Read; Write; Bash'
      const info = extractAgentInfo(content)
      expect(info.tools).toEqual(['Read', 'Write', 'Bash'])
    })

    it('should return undefined for missing fields', () => {
      const content = 'Just regular content without metadata'
      const info = extractAgentInfo(content)
      expect(info.model).toBeUndefined()
      expect(info.triggerWhen).toBeUndefined()
      expect(info.tools).toBeUndefined()
    })
  })
})