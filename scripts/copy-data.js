import * as fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

async function copy() {
  try {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const src = path.resolve(__dirname, '..', 'src', 'data', 'kl_highways.geojson');
    const destDir = path.resolve(__dirname, '..', 'public', 'data');
    const dest = path.join(destDir, 'kl_highways.geojson');

    if (!fs.existsSync(src)) {
      console.log('Source geojson not found at', src);
      return;
    }

    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

    fs.copyFileSync(src, dest);
    console.log('Copied kl_highways.geojson to public/data/');
  } catch (err) {
    console.error('Failed to copy geojson:', err);
    process.exit(1);
  }
}

copy();
