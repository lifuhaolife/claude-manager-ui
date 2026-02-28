import matter from 'gray-matter';
import * as path from 'path';

export interface ParsedFile {
  name: string;
  filePath: string;
  title: string;
  description: string;
  tags: string[];
  content: string;
  frontmatter: Record<string, unknown>;
}

export function parseMarkdownFile(filePath: string, rawContent: string): ParsedFile {
  let fileName = path.basename(filePath, path.extname(filePath));

  // If the file is named "SKILL", use the parent directory name instead
  // This handles the standard Claude Code skill structure: skills/skill-name/SKILL.md
  if (fileName === 'SKILL') {
    const parentDir = path.basename(path.dirname(filePath));
    fileName = parentDir;
  }

  let parsed: matter.GrayMatterFile<string>;
  try {
    parsed = matter(rawContent);
  } catch {
    return {
      name: fileName,
      filePath,
      title: fileName,
      description: '',
      tags: [],
      content: rawContent,
      frontmatter: {},
    };
  }

  const fm = parsed.data as Record<string, unknown>;
  const content = parsed.content;

  // Extract title from frontmatter or first H1
  let title = (fm['title'] as string) || fileName;
  if (!fm['title']) {
    const h1Match = content.match(/^#\s+(.+)$/m);
    if (h1Match) title = h1Match[1];
  }

  // Extract description from frontmatter or first paragraph
  let description = (fm['description'] as string) || '';
  if (!description) {
    const lines = content.split('\n').filter(l => l.trim() && !l.startsWith('#'));
    if (lines[0]) {
      description = lines[0].trim().slice(0, 200);
    }
  }

  const tags: string[] = [];
  if (Array.isArray(fm['tags'])) {
    tags.push(...(fm['tags'] as string[]));
  } else if (typeof fm['tags'] === 'string') {
    tags.push(fm['tags']);
  }

  return {
    name: fileName,
    filePath,
    title,
    description,
    tags,
    content: rawContent,
    frontmatter: fm,
  };
}

export function extractAgentInfo(content: string): {
  model?: string;
  triggerWhen?: string;
  tools?: string[];
} {
  const modelMatch = content.match(/model[:\s]+([a-z0-9-]+)/i);
  const triggerMatch = content.match(/trigger when[:\s]+(.+)/i);
  const toolsMatch = content.match(/tools?[:\s]+(.+)/i);

  return {
    model: modelMatch ? modelMatch[1].toLowerCase() : undefined,
    triggerWhen: triggerMatch ? triggerMatch[1].trim() : undefined,
    tools: toolsMatch ? toolsMatch[1].split(/[,;]/).map(t => t.trim()) : undefined,
  };
}
