/**
 * Basic MCP (Model Context Protocol) Server Integration
 * Allows external tools to interact with Claude configurations
 *
 * MCP is a protocol for AI assistants to interact with external tools and data sources
 */

import { Router } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { PATHS } from '../utils/paths';
import { readFileIfExists, listFilesInDir } from '../utils/fs';
import { parseMarkdownFile } from '../utils/parser';

const router = Router();

/**
 * MCP Server Manifest
 * Describes the capabilities of this MCP server
 */
const MCP_MANIFEST = {
  name: 'claude-manager',
  version: '1.0.0',
  description: 'Claude Configuration Manager - Manage skills, agents, and commands',
  capabilities: {
    resources: true, // Can list and read resources
    tools: true, // Can execute tools
    prompts: false, // Does not support prompts
  },
  resources: [
    {
      uri: 'claude://skills',
      name: 'Skills',
      description: 'List all available skills',
      mimeType: 'application/json',
    },
    {
      uri: 'claude://agents',
      name: 'Agents',
      description: 'List all available agents',
      mimeType: 'application/json',
    },
    {
      uri: 'claude://commands',
      name: 'Commands',
      description: 'List all available commands',
      mimeType: 'application/json',
    },
  ],
  tools: [
    {
      name: 'create_skill',
      description: 'Create a new skill',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Skill name' },
          content: { type: 'string', description: 'Skill content in markdown' },
        },
        required: ['name', 'content'],
      },
    },
    {
      name: 'read_config',
      description: 'Read a configuration file',
      inputSchema: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['skill', 'agent', 'command'], description: 'Resource type' },
          name: { type: 'string', description: 'Resource name' },
        },
        required: ['type', 'name'],
      },
    },
  ],
};

/**
 * GET /api/mcp/manifest - Get MCP server manifest
 */
router.get('/manifest', (_req, res) => {
  res.json(MCP_MANIFEST);
});

/**
 * GET /api/mcp/resources - List available resources
 */
router.get('/resources', (_req, res) => {
  const resources: any[] = [];

  // Skills
  const skillFiles = listFilesInDir(PATHS.skills, ['.md']);
  for (const file of skillFiles) {
    const content = readFileIfExists(file);
    if (content) {
      const parsed = parseMarkdownFile(file, content);
      resources.push({
        uri: `claude://skills/${parsed.name}`,
        name: parsed.title,
        description: parsed.description,
        mimeType: 'text/markdown',
        metadata: {
          type: 'skill',
          tags: parsed.tags,
          filePath: file,
        },
      });
    }
  }

  // Agents
  const agentFiles = listFilesInDir(PATHS.agents, ['.md']);
  for (const file of agentFiles) {
    const content = readFileIfExists(file);
    if (content) {
      const parsed = parseMarkdownFile(file, content);
      resources.push({
        uri: `claude://agents/${parsed.name}`,
        name: parsed.title,
        description: parsed.description,
        mimeType: 'text/markdown',
        metadata: {
          type: 'agent',
          tags: parsed.tags,
          filePath: file,
        },
      });
    }
  }

  // Commands
  const commandFiles = listFilesInDir(PATHS.commands, ['.md']);
  for (const file of commandFiles) {
    const content = readFileIfExists(file);
    if (content) {
      const parsed = parseMarkdownFile(file, content);
      resources.push({
        uri: `claude://commands/${parsed.name}`,
        name: parsed.title,
        description: parsed.description,
        mimeType: 'text/markdown',
        metadata: {
          type: 'command',
          tags: parsed.tags,
          filePath: file,
        },
      });
    }
  }

  res.json({
    resources,
    total: resources.length,
  });
});

/**
 * GET /api/mcp/resources/:uri - Read a specific resource
 */
router.get('/resources/:type/:name', (req, res) => {
  const { type, name } = req.params;

  if (!['skill', 'agent', 'command'].includes(type)) {
    res.status(400).json({
      error: 'Invalid resource type',
      message: 'Type must be skill, agent, or command',
    });
    return;
  }

  // Find the resource
  const basePath = type === 'skill' ? PATHS.skills : type === 'agent' ? PATHS.agents : PATHS.commands;
  const filePath = path.join(basePath, `${name}.md`);

  const content = readFileIfExists(filePath);
  if (!content) {
    res.status(404).json({
      error: 'Resource not found',
      message: `${type} '${name}' does not exist`,
    });
    return;
  }

  const parsed = parseMarkdownFile(filePath, content);

  res.json({
    uri: `claude://${type}s/${name}`,
    name: parsed.title,
    mimeType: 'text/markdown',
    text: content,
    metadata: {
      type,
      tags: parsed.tags,
      filePath,
    },
  });
});

/**
 * POST /api/mcp/tools/:tool - Execute a tool
 */
router.post('/tools/:tool', async (req, res) => {
  const { tool } = req.params;
  const args = req.body;

  switch (tool) {
    case 'create_skill': {
      const { name, content } = args;

      if (!name || !content) {
        res.status(400).json({
          error: 'Invalid arguments',
          message: 'name and content are required',
        });
        return;
      }

      try {
        const filePath = path.join(PATHS.skills, `${name}.md`);
        const { writeFileSafe } = await import('../utils/fs');
        writeFileSafe(filePath, content);

        res.json({
          tool: 'create_skill',
          result: {
            success: true,
            message: `Skill '${name}' created successfully`,
            uri: `claude://skills/${name}`,
          },
        });
      } catch (error) {
        res.status(500).json({
          error: 'Tool execution failed',
          message: error instanceof Error ? error.message : String(error),
        });
      }
      break;
    }

    case 'read_config': {
      const { type, name } = args;

      if (!type || !name) {
        res.status(400).json({
          error: 'Invalid arguments',
          message: 'type and name are required',
        });
        return;
      }

      const basePath = type === 'skill' ? PATHS.skills : type === 'agent' ? PATHS.agents : PATHS.commands;
      const filePath = path.join(basePath, `${name}.md`);

      const content = readFileIfExists(filePath);
      if (!content) {
        res.status(404).json({
          error: 'Resource not found',
          message: `${type} '${name}' does not exist`,
        });
        return;
      }

      res.json({
        tool: 'read_config',
        result: {
          success: true,
          content,
          uri: `claude://${type}s/${name}`,
        },
      });
      break;
    }

    default:
      res.status(404).json({
        error: 'Tool not found',
        message: `Tool '${tool}' is not available`,
      });
  }
});

export default router;