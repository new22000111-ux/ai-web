import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Base directory for file operations (project root)
const BASE_DIR = path.resolve(__dirname, '..');

/**
 * MCP Server for Website Management
 * Provides tools for AI assistants to manage website files remotely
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

    // Error handling
    this.server.onerror = (error) => console.error('[MCP Error]', error);
    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  /**
   * Normalize and validate file paths
   */
  validatePath(filePath) {
    const normalized = path.normalize(filePath);
    const absolutePath = path.isAbsolute(normalized)
      ? normalized
      : path.join(BASE_DIR, normalized);

    // Security: Ensure path is within BASE_DIR
    if (!absolutePath.startsWith(BASE_DIR)) {
      throw new Error('Access denied: Path outside project directory');
    }

    // Prevent access to sensitive directories
    const relativePath = path.relative(BASE_DIR, absolutePath);
    const forbidden = ['.git', 'node_modules', '.env'];
    if (forbidden.some(dir => relativePath.startsWith(dir))) {
      throw new Error(`Access denied: Cannot access ${relativePath}`);
    }

    return absolutePath;
  }

  setupToolHandlers() {
    // List available tools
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
          name: 'delete_directory',
          description: 'Delete a directory and its contents from the website',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to the directory to delete (relative to project root)',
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

    // Handle tool calls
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

          case 'delete_directory':
            return await this.deleteDirectory(args.path);

          case 'move_file':
            return await this.moveFile(args.source, args.destination);

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  async readFile(filePath) {
    const absolutePath = this.validatePath(filePath);
    const content = await fs.readFile(absolutePath, 'utf-8');

    return {
      content: [
        {
          type: 'text',
          text: content,
        },
      ],
    };
  }

  async writeFile(filePath, content) {
    const absolutePath = this.validatePath(filePath);

    // Create directory if it doesn't exist
    const dir = path.dirname(absolutePath);
    await fs.mkdir(dir, { recursive: true });

    await fs.writeFile(absolutePath, content, 'utf-8');

    return {
      content: [
        {
          type: 'text',
          text: `File written successfully: ${filePath}`,
        },
      ],
    };
  }

  async deleteFile(filePath) {
    const absolutePath = this.validatePath(filePath);
    await fs.unlink(absolutePath);

    return {
      content: [
        {
          type: 'text',
          text: `File deleted successfully: ${filePath}`,
        },
      ],
    };
  }

  async listFiles(dirPath) {
    const absolutePath = this.validatePath(dirPath);
    const entries = await fs.readdir(absolutePath, { withFileTypes: true });

    const fileList = entries.map(entry => ({
      name: entry.name,
      type: entry.isDirectory() ? 'directory' : 'file',
      path: path.join(dirPath, entry.name),
    }));

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(fileList, null, 2),
        },
      ],
    };
  }

  async createDirectory(dirPath) {
    const absolutePath = this.validatePath(dirPath);
    await fs.mkdir(absolutePath, { recursive: true });

    return {
      content: [
        {
          type: 'text',
          text: `Directory created successfully: ${dirPath}`,
        },
      ],
    };
  }

  async deleteDirectory(dirPath) {
    const absolutePath = this.validatePath(dirPath);
    await fs.rm(absolutePath, { recursive: true, force: true });

    return {
      content: [
        {
          type: 'text',
          text: `Directory deleted successfully: ${dirPath}`,
        },
      ],
    };
  }

  async moveFile(source, destination) {
    const absoluteSource = this.validatePath(source);
    const absoluteDestination = this.validatePath(destination);

    // Create destination directory if it doesn't exist
    const destDir = path.dirname(absoluteDestination);
    await fs.mkdir(destDir, { recursive: true });

    await fs.rename(absoluteSource, absoluteDestination);

    return {
      content: [
        {
          type: 'text',
          text: `File moved successfully from ${source} to ${destination}`,
        },
      ],
    };
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Website Management MCP server running on stdio');
  }
}

// Start the server
const server = new WebsiteManagementServer();
server.run().catch(console.error);
