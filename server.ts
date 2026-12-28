import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createApiRouter } from './server/apiRouter.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);

// Mount API routes
app.use('/api', createApiRouter());

// Serve built production frontend
const distPath = path.resolve(process.cwd(), 'dist');
app.use(express.static(distPath));

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    next();
    return;
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`MINAL KHAN server listening on http://0.0.0.0:${PORT}`);
});
