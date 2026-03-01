import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import * as chokidar from 'chokidar';
import { PATHS } from '../utils/paths';

interface WebSocketMessage {
  type: 'file:changed' | 'file:added' | 'file:deleted' | 'sync:request' | 'sync:complete';
  resource: 'skills' | 'agents' | 'commands' | 'hooks' | 'plugins' | 'config';
  path?: string;
  data?: any;
  timestamp: number;
}

class RealtimeService {
  private wss: WebSocketServer | null = null;
  private watcher: chokidar.FSWatcher | null = null;
  private clients: Set<WebSocket> = new Set();

  /**
   * Initialize WebSocket server and file watcher
   */
  initialize(server: HttpServer) {
    // Create WebSocket server
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws: WebSocket) => {
      console.log('📡 WebSocket client connected');
      this.clients.add(ws);

      // Send initial connection message
      this.sendToClient(ws, {
        type: 'sync:complete',
        resource: 'config',
        data: { message: 'Connected to real-time updates' },
        timestamp: Date.now(),
      });

      ws.on('close', () => {
        console.log('📡 WebSocket client disconnected');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });
    });

    // Initialize file watcher
    this.initializeWatcher();

    console.log('✅ Real-time service initialized');
  }

  /**
   * Initialize file system watcher
   */
  private initializeWatcher() {
    const watchPaths = [
      PATHS.skills,
      PATHS.agents,
      PATHS.commands,
      PATHS.plugins,
      PATHS.settings,
      PATHS.claudeMd,
    ].filter(p => p); // Filter out undefined paths

    this.watcher = chokidar.watch(watchPaths, {
      ignored: /(^|[\/\\])\../, // Ignore dotfiles
      persistent: true,
      ignoreInitial: true, // Don't fire events for existing files on startup
      awaitWriteFinish: {
        stabilityThreshold: 500, // Wait 500ms for file writes to complete
        pollInterval: 100,
      },
    });

    // File added
    this.watcher.on('add', (filePath) => {
      this.broadcast({
        type: 'file:added',
        resource: this.getResourceType(filePath),
        path: filePath,
        timestamp: Date.now(),
      });
    });

    // File changed
    this.watcher.on('change', (filePath) => {
      console.log(`📝 File changed: ${filePath}`);
      this.broadcast({
        type: 'file:changed',
        resource: this.getResourceType(filePath),
        path: filePath,
        timestamp: Date.now(),
      });
    });

    // File deleted
    this.watcher.on('unlink', (filePath) => {
      console.log(`🗑️  File deleted: ${filePath}`);
      this.broadcast({
        type: 'file:deleted',
        resource: this.getResourceType(filePath),
        path: filePath,
        timestamp: Date.now(),
      });
    });

    // Directory added
    this.watcher.on('addDir', (dirPath) => {
      console.log(`📁 Directory added: ${dirPath}`);
    });

    // Directory deleted
    this.watcher.on('unlinkDir', (dirPath) => {
      console.log(`📁 Directory deleted: ${dirPath}`);
    });

    // Error handling
    this.watcher.on('error', (error) => {
      console.error('File watcher error:', error);
    });
  }

  /**
   * Determine resource type from file path
   */
  private getResourceType(filePath: string): WebSocketMessage['resource'] {
    if (filePath.includes('/skills/')) return 'skills';
    if (filePath.includes('/agents/')) return 'agents';
    if (filePath.includes('/commands/')) return 'commands';
    if (filePath.includes('/hooks/')) return 'hooks';
    if (filePath.includes('/plugins/')) return 'plugins';
    return 'config';
  }

  /**
   * Broadcast message to all connected clients
   */
  broadcast(message: WebSocketMessage) {
    const messageStr = JSON.stringify(message);
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(messageStr);
      }
    });
  }

  /**
   * Send message to specific client
   */
  private sendToClient(ws: WebSocket, message: WebSocketMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  /**
   * Get number of connected clients
   */
  getClientCount(): number {
    return this.clients.size;
  }

  /**
   * Cleanup on shutdown
   */
  shutdown() {
    if (this.watcher) {
      this.watcher.close();
    }
    if (this.wss) {
      this.wss.close();
    }
    this.clients.clear();
    console.log('🔌 Real-time service shut down');
  }
}

// Export singleton instance
export const realtimeService = new RealtimeService();