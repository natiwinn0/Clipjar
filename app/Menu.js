'use client';
import { useEffect, useState } from 'react';

export const DEFAULTS = { name: '', theme: 'candy', blur: 22, auto: 'off', format: 'mp3' };
const THEMES = { candy: ['Candy', '#3b1c8c'], ocean: ['Ocean', '#05466b'], midnight: ['Midnight', '#100b26'] };

export function useSettings() {
  const [s, setS] = useState(DEFAULTS);
  const apply = (v) => {
    document.body.dataset.theme = v.theme;
    document.body.style.setProperty('--blur', `${v.blur}px`);
  };
  useEffect(() => {
    try { const v = read(); setS(v); apply(v); } catch {}
  }, []);
  const set = (key, value) => {
    const v = { ...s, [key]: value };
    setS(v); apply(v);
    try { localStorage.setItem('clipjar', JSON.stringify(v)); } catch {}
  };
  return [s, set];
}
export const read = () => {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('clipjar')) }; } catch { return DEFAULTS; }
};

export default function Menu({ s, set }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('');
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    setInstalled(matchMedia('(display-mode: standalone)').matches);
    const ready = (e) => { e.preventDefault(); setPrompt(e); };
    const done = () => setInstalled(true);
    addEventListener('beforeinstallprompt', ready);
    addEventListener('appinstalled', done);
    return () => { removeEventListener('beforeinstallprompt', ready); removeEventListener('appinstalled', done); };
  }, []);

  async function install() {
    if (!prompt) return setHelp(true);
    prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  }
  const close = () => { setOpen(false); setView(''); };

  return <>
    <button className="burger" aria-label="Open menu" onClick={() => setOpen(true)}>☰</button>
    {open && <div className="shade" onClick={close}>
      <nav className="drawer" onClick={(e) => e.stopPropagation()}>
        <button onClick={close}>Close</button>
        {!view && <>
          <button className="row" onClick={close}>Home</button>
          <button className="row" onClick={() => setView('settings')}>Settings</button>
        </>}
        {view && <>
          <button className="row" onClick={() => setView('')}>Back</button>
          <h2>Settings</h2>
          <details className="glass" name="set" open>
            <summary>Appearance</summary>
            <label>Background
              <select value={s.theme} onChange={(e) => set('theme', e.target.value)}>
                {Object.entries(THEMES).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}
              </select>
            </label>
            <label>Glass blur<input type="range" min="0" max="40" value={s.blur} onChange={(e) => set('blur', +e.target.value)} /></label>
          </details>
          <details className="glass" name="set">
            <summary>Profile</summary>
            <label>Your name<input value={s.name} maxLength={24} onChange={(e) => set('name', e.target.value)} /></label>
          </details>
          <details className="glass" name="set">
            <summary>Preferences</summary>
            <label>Auto download
              <select value={s.auto} onChange={(e) => set('auto', e.target.value)}>
                <option value="off">Off</option><option value="video">Video or photo</option><option value="audio">Full audio</option>
              </select>
            </label>
            <label>Audio format
              <select value={s.format} onChange={(e) => set('format', e.target.value)}>
                <option value="mp3">MP3</option><option value="m4a">M4A</option>
              </select>
            </label>
          </details>
        </>}
        <div className="foot">
          {help && <p>In Chrome, tap the three dots, then Add to Home screen, then Install. It may already be installed.</p>}
          <button disabled={installed} onClick={install}>{installed ? 'App installed' : 'Install app'}</button>
        </div>
      </nav>
    </div>}
  </>;
}
