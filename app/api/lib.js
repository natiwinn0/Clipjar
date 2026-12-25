import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);
const HOSTS = /(^|\.)(tiktok\.com|facebook\.com|fb\.watch|fb\.com)$/;

export function check(url) {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !HOSTS.test(u.hostname)) throw new Error('Use a TikTok or Facebook link.');
  return u.href;
}
export const ytdlp = (args) =>
  run(process.cwd() + '/bin/yt-dlp', ['--no-playlist', '--no-warnings', '--no-cache-dir', ...args],
    { timeout: 50000, maxBuffer: 20e6 });

export async function info(url) {
  try {
    const j = JSON.parse((await ytdlp(['-J', url])).stdout);
    return { title: j.title || 'clip', thumb: j.thumbnail, video: true };
  } catch {
    // Photo posts: fall back to the page's preview image
    const html = await (await fetch(url, { headers: { 'user-agent': 'facebookexternalhit/1.1' } })).text();
    const img = html.match(/property="og:image" content="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&');
    if (!img) throw new Error('Could not read that post. Check that it is public.');
    return { title: 'photo', thumb: img, video: false };
  }
}
