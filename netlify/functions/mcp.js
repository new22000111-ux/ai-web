import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import fs from 'fs/promises';
import path from 'path';

// Base directory for file operations
const BASE_DIR = process.env.LAMBDA_TASK_ROOT
  ? path.resolve(process.env.LAMBDA_TASK_ROOT, '../..')
  : process.cwd();

/**
 * MCP Server Handler for Netlify Functions
 */
class WebsiteManagementServer {
  constructor() {
    this.server = new Server(
      {
        name: 'website-management-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupToolHandlers();
  }

  validatePath(filePath) {
    const normalized = path.normalize(filePath);
    const absolutePath = path.isAbsolute(normalized)
      ? normalized
      : path.join(BASE_DIR, normalized);

    if (!absolutePath.startsWith(BASE_DIR)) {
      throw new Error('Access denied: Path outside project directory');
    }

    const relativePath = path.relative(BASE_DIR, absolutePath);
    const forbidden = ['.git', 'node_modules', '.env'];
    if (forbidden.some(dir => relativePath.startsWith(dir))) {
      throw new Error(`Access denied: Cannot access ${relativePath}`);
    }

    return absolutePath;
  }

  setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'read_file',
          description: 'Read the contents of a file from the website',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to the file (relative to project root)',
              },
            },
            required: ['path'],
          },
        },
        {
          name: 'write_file',
          description: 'Create or overwrite a file in the website',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to the file (relative to project root)',
              },
              content: {
                type: 'string',
                description: 'Content to write to the file',
              },
            },
            required: ['path', 'content'],
          },
        },
        {
          name: 'delete_file',
          description: 'Delete a file from the website',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to the file to delete (relative to project root)',
              },
            },
            required: ['path'],
          },
        },
        {
          name: 'list_files',
          description: 'List files and directories in a given path',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to list (relative to project root, defaults to root)',
                default: '.',
              },
            },
          },
        },
        {
          name: 'create_directory',
          description: 'Create a new directory in the website',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to the directory to create (relative to project root)',
              },
            },
            required: ['path'],
          },
        },
        {
          name: 'move_file',
          description: 'Move or rename a file in the website',
          inputSchema: {
            type: 'object',
            properties: {
              source: {
                type: 'string',
                description: 'Source path (relative to project root)',
              },
              destination: {
                type: 'string',
                description: 'Destination path (relative to project root)',
              },
            },
            required: ['source', 'destination'],
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      try {
        const { name, arguments: args } = request.params;

        switch (name) {
          case 'read_file':
            return await this.readFile(args.path);
          case 'write_file':
            return await this.writeFile(args.path, args.content);
          case 'delete_file':
            return await this.deleteFile(args.path);
          case 'list_files':
            return await this.listFiles(args.path || '.');
          case 'create_directory':
            return await this.createDirectory(args.path);
          case 'move_file':
            return await this.moveFile(args.source, args.destination);
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [{ type: 'text', text: `Error: ${error.message}` }],
          isError: true,
        };
      }
    });
  }

  async readFile(filePath) {
    const absolutePath = this.validatePath(filePath);
    const content = await fs.readFile(absolutePath, 'utf-8');
    return { content: [{ type: 'text', text: content }] };
  }

  async writeFile(filePath, content) {
    const absolutePath = this.validatePath(filePath);
    const dir = path.dirname(absolutePath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(absolutePath, content, 'utf-8');
    return { content: [{ type: 'text', text: `File written: ${filePath}` }] };
  }

  async deleteFile(filePath) {
    const absolutePath = this.validatePath(filePath);
    await fs.unlink(absolutePath);
    return { content: [{ type: 'text', text: `File deleted: ${filePath}` }] };
  }

  async listFiles(dirPath) {
    const absolutePath = this.validatePath(dirPath);
    const entries = await fs.readdir(absolutePath, { withFileTypes: true });
    const fileList = entries.map(entry => ({
      name: entry.name,
      type: entry.isDirectory() ? 'directory' : 'file',
      path: path.join(dirPath, entry.name),
    }));
    return { content: [{ type: 'text', text: JSON.stringify(fileList, null, 2) }] };
  }

  async createDirectory(dirPath) {
    const absolutePath = this.validatePath(dirPath);
    await fs.mkdir(absolutePath, { recursive: true });
    return { content: [{ type: 'text', text: `Directory created: ${dirPath}` }] };
  }

  async moveFile(source, destination) {
    const absoluteSource = this.validatePath(source);
    const absoluteDestination = this.validatePath(destination);
    const destDir = path.dirname(absoluteDestination);
    await fs.mkdir(destDir, { recursive: true });
    await fs.rename(absoluteSource, absoluteDestination);
    return { content: [{ type: 'text', text: `File moved from ${source} to ${destination}` }] };
  }
}

// Netlify Function Handler
export default async (req, context) => {
  // Set CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  // Handle OPTIONS request
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }

  try {
    const server = new WebsiteManagementServer();
    const url = new URL(req.url);

    if (url.pathname.endsWith('/sse')) {
      // SSE endpoint for MCP communication
      const transport = new SSEServerTransport('/message', res);
      await server.server.connect(transport);

      return new Response('SSE Connected', {
        status: 200,
        headers: {
          ...headers,
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    }

    // Info endpoint
    return new Response(JSON.stringify({
      name: 'Website Management MCP Server',
      version: '1.0.0',
      description: 'MCP server for AI-powered website management',
      capabilities: ['read_file', 'write_file', 'delete_file', 'list_files', 'create_directory', 'move_file'],
    }), {
      status: 200,
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
    });
  }
};

export const config = {
  path: '/api/mcp/*',
};
