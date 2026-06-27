import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.static(join(__dirname, 'public')));

// Sirve index.html para cualquier ruta no encontrada (SPA fallback)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`\n🖥️   Consumer App — TechStore Perú Dashboard (port ${PORT})`);
  console.log(`    Abre: http://localhost:${PORT}\n`);
});
