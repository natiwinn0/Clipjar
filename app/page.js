'use client';
import { useEffect, useRef, useState } from 'react';
import Menu, { useSettings, read } from './Menu';

const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

export default function Home() {
  const [link, setLink] = useState('');
  const [post, setPost] = useState(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [video, setVideo] = useState(null);
  const [preview, setPreview] = useState('');
  const [len, setLen] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [prefs, setPref] = useSettings();
  const [type, setType] = useState('mp3');
  useEffect(() => setType(prefs.format), [prefs.format]);
  const ff = useRef(null);
  const player = useRef(null);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const found = [q.get('url'), q.get('text'), q.get('title')].join(' ').match(/https:\/\/\S+/)?.[0];
    if (found) { setLink(found); load(found); }
  }, []);

  async function job(label, fn) {
    setBusy(label); setMsg('');
    try { await fn(); } catch (e) { setMsg(e.message || String(e)); }
    setBusy('');
  }
  const load = (u) => job('Finding your post…', async () => {
    setPost(null); setVideo(null); setPreview('');
    const url = u.match(/https:\/\/\S+/)?.[0];
    if (!url) throw new Error('Paste a full https link.');
    const r = await fetch('/api/info', { method: 'POST', body: JSON.stringify({ url }) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error);
    const found = { ...d, url };
    setPost(found);
    const { auto, format } = read();
    if (auto === 'off') return;
    setBusy('Auto downloading…');
    if (!found.video) return save(await get('image', found), 'jpg', found);
    const v = await get('video', found);
    setVideo(v);
    if (auto === 'video') save(v, 'mp4', found);
    else save(await convert(v, format), format, found);
  });
  async function get(kind, p = post) {
    const r = await fetch(`/api/file?kind=${kind}&url=${encodeURIComponent(p.url)}`);
    if (!r.ok) throw new Error(await r.text());
    return r.blob();
  }
  function save(blob, ext, p = post) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${p.title.replace(/[^\p{L}\p{N} ]/gu, '').slice(0, 50) || 'clip'}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    setMsg('Saved to your Downloads folder.');
  }
  const getVideo = async () => {
    if (video) return video;
    const v = await get('video'); setVideo(v); return v;
  };
  const prepare = () => job('Getting the audio…', async () => setPreview(URL.createObjectURL(await getVideo())));

  async function convert(source, format, from, to) {
    if (!ff.current) {
      const { FFmpeg } = await import('@ffmpeg/ffmpeg');
      const f = new FFmpeg();
      const base = `${location.origin}/ffmpeg`;
      await f.load({ classWorkerURL: `${base}/worker.js`, coreURL: `${base}/ffmpeg-core.js`, wasmURL: `${base}/ffmpeg-core.wasm` });
      ff.current = f;
    }
    const f = ff.current;
    await f.writeFile('in.mp4', new Uint8Array(await source.arrayBuffer()));
    const out = `out.${format}`;
    const codec = format === 'mp3' ? ['-c:a', 'libmp3lame', '-q:a', '2'] : ['-c:a', 'aac', '-b:a', '192k'];
    const cut = to ? ['-ss', String(from), '-to', String(to)] : [];
    const code = await f.exec(['-y', '-i', 'in.mp4', ...cut, '-vn', ...codec, out]);
    if (code !== 0) throw new Error('No audio could be taken from this video.');
    return new Blob([await f.readFile(out)], { type: format === 'mp3' ? 'audio/mpeg' : 'audio/mp4' });
  }
  const saveAudio = () => job('Cutting your audio…', async () => {
    if (end <= start) throw new Error('Set the end after the start.');
    save(await convert(video, type, start, end), type);
  });

  return (
    <main>
      <header><Menu s={prefs} set={setPref} /><h1>Clipjar</h1></header>
      {prefs.name && <p>Hi {prefs.name}</p>}
      <section className="glass">
        <input aria-label="Link" placeholder="Paste a TikTok or Facebook link" value={link} onChange={(e) => setLink(e.target.value)} />
        <button disabled={!!busy || !link} onClick={() => load(link)}>Find post</button>
      </section>
      <p role="status">{busy || msg}</p>
      {post && (
        <section className="glass">
          {post.thumb && <img src={post.thumb} alt={post.title} referrerPolicy="no-referrer" />}
          <strong>{post.title.slice(0, 100)}</strong>
          {post.video ? <>
            <button disabled={!!busy} onClick={() => job('Downloading video…', async () => save(await getVideo(), 'mp4'))}>Save video</button>
            {!preview && <button disabled={!!busy} onClick={prepare}>Trim and save audio</button>}
          </> : null}
          <button disabled={!!busy} onClick={() => job('Downloading image…', async () => save(await get('image'), 'jpg'))}>{post.video ? 'Save cover photo' : 'Save photo'}</button>
        </section>
      )}
      {preview && (
        <section className="glass">
          <audio ref={player} src={preview} controls
            onLoadedMetadata={(e) => { setLen(e.target.duration); setStart(0); setEnd(e.target.duration); }}
            onTimeUpdate={(e) => { if (e.target.currentTime >= end) e.target.pause(); }} />
          <label>Start {fmt(start)}<input type="range" max={len} step="0.1" value={start} onChange={(e) => setStart(+e.target.value)} /></label>
          <label>End {fmt(end)}<input type="range" max={len} step="0.1" value={end} onChange={(e) => setEnd(+e.target.value)} /></label>
          <button onClick={() => { player.current.currentTime = start; player.current.play(); }}>Play selection</button>
          <select aria-label="Format" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="mp3">MP3</option><option value="m4a">M4A</option>
          </select>
          <button disabled={!!busy} onClick={saveAudio}>Save audio</button>
        </section>
      )}
    </main>
  );
}
