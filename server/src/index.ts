import express from 'express';
import cors from 'cors';
import * as path from 'path';
import * as fs from 'fs';

import scanRouter from './routes/scan';
import skillsRouter from './routes/skills';
import agentsRouter from './routes/agents';
import hooksRouter from './routes/hooks';
import commandsRouter from './routes/commands';
import pluginsRouter from './routes/plugins';
import configRouter from './routes/config';
import exportRouter from './routes/export';

const app = express();
const PORT = process.env.PORT || 5555;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// API routes
app.use('/api/scan', scanRouter);
app.use('/api/skills', skillsRouter);
app.use('/api/agents', agentsRouter);
app.use('/api/hooks', hooksRouter);
app.use('/api/commands', commandsRouter);
app.use('/api/plugins', pluginsRouter);
app.use('/api/config', configRouter);
app.use('/api/export', exportRouter);

// Serve static frontend in production
const clientDistPath = path.join(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`\n🚀 Claude Manager UI server running at http://localhost:${PORT}`);
  console.log(`   API: http://localhost:${PORT}/api/scan`);
  if (fs.existsSync(clientDistPath)) {
    console.log(`   UI:  http://localhost:${PORT}`);
  } else {
    console.log(`   UI:  http://localhost:5173 (run npm run dev:client)`);
  }
});

export default app;
