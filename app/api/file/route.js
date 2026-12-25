import fs from 'node:fs';
import { Readable } from 'node:stream';
import { randomUUID } from 'node:crypto';
import { check, info, ytdlp } from '../lib';
export const maxDuration = 60;

export async function GET(req) {
  try {
    const q = new URL(req.url).searchParams;
    const url = check(q.get('url'));
    if (q.get('kind') === 'image') {
      const { thumb } = await info(url);
      const r = await fetch(thumb);
      return new Response(r.body, { headers: { 'content-type': r.headers.get('content-type') || 'image/jpeg' } });
    }
    const out = `/tmp/${randomUUID()}.mp4`;
    await ytdlp(['-f', 'b[ext=mp4][vcodec^=h264]/b[ext=mp4][vcodec^=avc]/b[ext=mp4]/b', '-o', out, url]);
    const stream = fs.createReadStream(out);
    stream.on('close', () => fs.rm(out, () => {}));
    return new Response(Readable.toWeb(stream), { headers: { 'content-type': 'video/mp4' } });
  } catch (e) {
    return new Response('Download failed: ' + e.message.slice(0, 200), { status: 400 });
  }
}
