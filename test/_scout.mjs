import { start } from './lib.mjs';
const h = await start({ viewport: { width: 1000, height: 560 } });
await h.play();
const views = JSON.parse(process.argv[2]);
for (const [n, x, y, z, yaw] of views) { await h.tp(x, y, z, yaw, 1500); await h.shot('_scout-' + n); }
await h.close();
