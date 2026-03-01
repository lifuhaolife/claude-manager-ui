import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import * as path from 'path';
import * as fs from 'fs';
import { createServer } from 'http';

import scanRouter from './routes/scan';
import skillsRouter from './routes/skills';
import agentsRouter from './routes/agents';
import hooksRouter from './routes/hooks';
import commandsRouter from './routes/commands';
import pluginsRouter from './routes/plugins';
import configRouter from './routes/config';
import exportRouter from './routes/export';
import templatesRouter from './routes/templates';
import diffRouter from './routes/diff';
import syncRouter from './routes/sync';
import mcpRouter from './routes/mcp';
import { apiLimiter, exportLimiter } from './middleware/rateLimit';
import { errorHandler, handle404 } from './middleware/errorHandler';
import { realtimeService } from './services/realtime';

const app = express();
const PORT = process.env.PORT || 5555;

// Create HTTP server
const server = createServer(app);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: true,
  crossOriginResourcePolicy: { policy: "same-origin" },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  permittedCrossDomainPolicies: { permittedPolicies: "none" },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  xssFilter: true,
}));

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Apply rate limiting to all API routes
app.use('/api/', apiLimiter);

// API routes with specific rate limiting
app.use('/api/scan', scanRouter);
app.use('/api/skills', skillsRouter);
app.use('/api/agents', agentsRouter);
app.use('/api/hooks', hooksRouter);
app.use('/api/commands', commandsRouter);
app.use('/api/plugins', pluginsRouter);
app.use('/api/config', configRouter);
app.use('/api/templates', templatesRouter);
app.use('/api/diff', diffRouter);
app.use('/api/sync', syncRouter);
app.use('/api/mcp', mcpRouter);
app.use('/api/export', exportLimiter, exportRouter); // Extra rate limiting for exports

// Serve static frontend in production
const clientDistPath = path.join(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Handle 404 - must be after all routes
app.use(handle404);

// Global error handler - must be last
app.use(errorHandler);

// Initialize real-time services (WebSocket + File Watcher)
realtimeService.initialize(server);
console.log('✅ Real-time file watching enabled');

server.listen(PORT, () => {
  console.log(`\n🚀 Claude Manager UI server running at http://localhost:${PORT}`);
  console.log(`   API: http://localhost:${PORT}/api/scan`);
  console.log(`   WebSocket: ws://localhost:${PORT}/ws`);
  if (fs.existsSync(clientDistPath)) {
    console.log(`   UI:  http://localhost:${PORT}`);
  } else {
    console.log(`   UI:  http://localhost:5173 (run npm run dev:client)`);
  }
});

export default app;
