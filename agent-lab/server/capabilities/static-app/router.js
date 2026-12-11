import express from 'express';
import { existsSync } from 'fs';
import { resolve } from 'path';

export function mountStaticApp(app, distDir) {
  if (!existsSync(distDir)) {
    return;
  }

  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(resolve(distDir, 'index.html'));
  });
}
