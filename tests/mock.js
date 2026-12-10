// Simulierte Desktop-Umgebung von Claude für Freiraum. Verhält sich wie macOS:
// shell.openPath auf ~/.Trash scheitert (Datenschutzsperre), "open" funktioniert.
(() => {
  const HOME = '/Users/test', TMP = '/var/folders/ab/xyz/T';
  const G = 1024 * 1024; // du liefert KiB, 1 GiB = 1024*1024 KiB
  const calls = []; window.__calls = calls;
  const store = {}; window.__store = store;
  const trashed = new Set(); window.__trashed = trashed;
  const tree = {
    [HOME + '/Library']: 60 * G, [HOME + '/Library/Caches']: 12 * G, [HOME + '/Library/Caches/Google']: 4 * G,
    [HOME + '/Library/Caches/Google/Chrome']: 3.8 * G, [HOME + '/Library/Caches/com.spotify.client']: 2 * G,
    [HOME + '/Library/Caches/com.apple.Safari']: 0.6 * G, [HOME + '/Library/Developer']: 20 * G,
    [HOME + '/Library/Developer/Xcode']: 19 * G, [HOME + '/Library/Developer/Xcode/DerivedData']: 9 * G,
    [HOME + '/Library/CloudStorage']: 15 * G, [HOME + '/Library/CloudStorage/GoogleDrive-test']: 15 * G,
    [HOME + '/Downloads']: 8 * G, [HOME + '/Downloads/Projekt-Assets']: 3 * G,
    [HOME + '/Movies']: 30 * G, [HOME + '/Documents']: 10 * G, [HOME + '/.Trash']: 0,
  };
  const dirsOf = p => Object.keys(tree).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/'));
  const big = [
    [2.2e9, HOME + '/Movies/Rohschnitt.mov', 1650000000], [2.2e9, HOME + '/Desktop/Rohschnitt Kopie.mov', 1700000000],
    [4.5e8, HOME + "/Documents/Archiv's 2023.zip", 1600000000], [1.2e8, HOME + '/Downloads/Figma-124.dmg', 1790000000],
  ];
  function child(lines, code = 0) {
    const h = { out: [], err: [], exit: [], close: [] };
    setTimeout(() => { h.out.forEach(f => f(lines.join('\n') + (lines.length ? '\n' : ''))); h.close.forEach(f => f(code, null)); h.exit.forEach(f => f(code, null)); }, 25);
    return { pid: Promise.resolve(1), stdout: { on: (e, f) => h.out.push(f) }, stderr: { on: (e, f) => h.err.push(f) },
      stdin: { write: async () => {}, end: async () => {} }, on: (e, f) => (h[e] || (h[e] = [])).push(f), kill: async () => {} };
  }
  const D = {
    install: { state: async () => 'installed', request: async () => 'installed' },
    permissions: { state: async () => 'granted', request: async () => ({ 'full-access': 'granted' }), manage: async () => {} },
    window: { setOptions: async o => ({ applied: 'now', reloading: false, options: o }), place: async () => ({}) },
    app: { dock: { setIcon: async () => ({ written: true }), setBadge: async () => true } },
    os: { homedir: async () => HOME, tmpdir: async () => TMP + '/', platform: async () => 'darwin' },
    fs: {
      readdir: async p => { calls.push(['readdir', p]); if (p === HOME) return [...['Library', 'Downloads', 'Movies', 'Documents', '.Trash'].map(n => ({ name: n, isDirectory: true, isFile: false, isSymbolicLink: false })), { name: '.zshrc', isDirectory: false, isFile: true, isSymbolicLink: false }];
        if (p.endsWith('/com~apple~CloudDocs/Desktop') && !window.__icloudDT) { const e = new Error('ENOENT: no such file or directory'); e.code = 'ENOENT'; throw e; }
        if (p === HOME + '/Library/CloudStorage') return [{ name: 'GoogleDrive-test', isDirectory: true, isFile: false, isSymbolicLink: false }]; return []; },
      stat: async p => ({ size: 100, mtimeMs: Date.now() - 400 * 864e5, isFile: true, isDirectory: false }),
      lstat: async p => ({ size: 2048, mtimeMs: Date.now(), isFile: true }),
      exists: async p => p in tree,
      readFile: async (p) => { calls.push(['readFile', p]); if (p in store) return store[p]; throw new Error('ENOENT: no such file'); },
      writeFile: async (p, c) => { calls.push(['writeFile', p]); store[p] = c; },
      mkdir: async () => {},
    },
    shell: {
      showItemInFolder: async p => { calls.push(['show', p]); },
      openPath: async p => { calls.push(['openPath', p]); if (p.endsWith('/.Trash')) throw new Error('EPERM: operation not permitted'); },
      trashItem: async p => { calls.push(['trash', p]); trashed.add(p); },
    },
    childProcess: {
      exec: async c => { calls.push(['exec', c]);
        if (c.startsWith('/bin/df')) return { stdout: 'Filesystem 1024-blocks Used Available Capacity iused ifree %iused Mounted on\n/dev/disk3s1s1 239362496 221251944 18110552 93% 1 1 0% /\n', stderr: '', code: 0 };
        if (c.startsWith('/usr/bin/open ')) return { stdout: '', stderr: '', code: 0 };
        return { stdout: '', stderr: 'unknown', code: 1 }; },
      spawn: (cmd, args) => { calls.push(['spawn', cmd, args.join(' ')]);
        if (cmd === '/usr/bin/du' && args[0] === '-k') { const d = +args[3], p = args[4]; const out = [];
          const walk = (q, lvl) => { if (lvl > d) return; dirsOf(q).forEach(c => { walk(c, lvl + 1); out.push(Math.round(tree[c]) + '\t' + c); }); };
          if (p in tree) { walk(p, 1); out.push(Math.round(tree[p]) + '\t' + p); }
          else if (p === '/Applications') { out.push(8 * G + '\t/Applications/Xcode.app', 10 * G + '\t/Applications'); }
          return child(out); }
        if (cmd === '/usr/bin/du' && args[0] === '-sk') return child(args.slice(1).map(p => '1000\t' + p));
        if (cmd === '/bin/sh') { const sc = args[1], a1 = args[3];
          if (sc.includes('-mtime +7')) return child([`20480\t${a1}/old-cache`, `10240\t${a1}/tmp.xyz`]);
          if (sc.includes("-iname '*.dmg'")) return child([`125829120\t${HOME}/Downloads/Figma-124.dmg`]);
          if (sc.includes('-size +50M')) return child(big.map(([s, p, m]) => `${s}\t${m}\t${m}\t${p}`));
          if (sc.includes('photoslibrary')) return child([]);
          if (sc.includes('head -c')) return child(['aaaa' + (a1.includes('Rohschnitt') ? 'same' : a1)]);
          return child([]); }
        if (cmd === '/sbin/md5') return child([args[1].includes('Rohschnitt') ? 'fullsame' : 'x' + args[1]]);
        return child([], 1); },
    },
    Menu: { setApplicationMenu: async () => {}, popup: async () => {} }, tray: { set: async () => true, remove: async () => {} },
  };
  window.claude = { use: async name => (name === 'desktop' ? D : null) };
})();
