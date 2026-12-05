import { start } from './lib.mjs';
const h = await start();
await h.play();
const cur = await h.tp(108.6, 3.5, 28.5, -0.55, 800);
console.log(cur, JSON.stringify(await h.ev(() => { const c = window.__cat, b = c.cat.body; const it = c.interact.list.filter(i => ['boneka','kasur_k15','gitar'].includes(i.id)).map(i => [i.id, i.enabled(), Math.hypot(b.x - i.pos.x, b.z - i.pos.z).toFixed(2), (b.y - i.pos.y).toFixed(2), i.yTol]); return { b: [b.x, b.y, b.z], st: c.cat.state, it }; })));
await h.close();
