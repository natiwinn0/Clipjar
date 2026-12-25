import fs from 'node:fs';
fs.mkdirSync('public/ffmpeg', { recursive: true });
for (const d of ['node_modules/@ffmpeg/ffmpeg/dist/esm', 'node_modules/@ffmpeg/core/dist/esm'])
  fs.cpSync(d, 'public/ffmpeg', { recursive: true });
if (process.platform === 'linux') {
  const r = await fetch('https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux');
  if (!r.ok) throw new Error('yt-dlp download failed: ' + r.status);
  fs.mkdirSync('bin', { recursive: true });
  fs.writeFileSync('bin/yt-dlp', Buffer.from(await r.arrayBuffer()), { mode: 0o755 });
}
