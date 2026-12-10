const puppeteer = require('puppeteer-core');
const fs = require('fs');
const MOCK = fs.readFileSync(__dirname + '/mock.js', 'utf8');
const FILE = 'file://' + require('path').resolve(__dirname, '../freiraum.html');
const results = []; let errors = [];
const ok = (name, cond, info = '') => { results.push([cond ? 'OK  ' : 'FAIL', name, info]); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function open(browser, lang, preStore) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 900 });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.evaluateOnNewDocument((mock, lang, pre) => {
    localStorage.setItem('freiraum-lang', lang); localStorage.removeItem('freiraum-trust');
    eval(mock); if (pre) Object.assign(window.__store, pre);
  }, MOCK, lang, preStore || null);
  await page.goto(FILE); await sleep(1200);
  return page;
}
const vis = (p, sel) => p.$eval(sel, e => { if (e.hidden || e.closest('[hidden],.hide')) return false; const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && e.getClientRects().length > 0; }).catch(() => false);
const txt = (p, sel) => p.$eval(sel, e => e.textContent.trim()).catch(() => '');
const calls = p => p.evaluate(() => window.__calls.map(c => c.join(' | ')));
const clickBtnInItem = (p, title, action) => p.evaluate((title, action) => {
  const li = [...document.querySelectorAll('.item')].find(l => l.querySelector('.it')?.textContent.includes(title));
  if (!li) return 'no item'; const b = li.querySelector(`button[data-a="${action}"]`); if (!b) return 'no button'; if (b.disabled) return 'disabled'; b.click(); return 'clicked';
}, title, action);

(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--no-sandbox'] });
  const ctx = browser.defaultBrowserContext(); await ctx.overridePermissions('file://', ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']).catch(() => {});
  let p = await open(browser, 'de');

  // 1 Startbildschirm
  ok('Start: drei Schritte sichtbar', await vis(p, '#stepsBand'));
  ok('Start: Diagramm ausgeblendet', !(await vis(p, '#atlasBand')));
  ok('Start: Trust-Block sichtbar, eingeklappt', (await vis(p, '#trustBand')) && !(await vis(p, '#trBody')));
  ok('Start: freier Platz angezeigt', (await txt(p, '#vFree')) === '18,5 GB', await txt(p, '#vFree'));

  // 2 Scan
  await p.click('#stGo'); await sleep(5);
  ok('Scan: Fortschritt sichtbar', await vis(p, '#progress'));
  for (let i = 0; i < 60 && await vis(p, '#progress'); i++) await sleep(200);
  ok('Scan: abgeschlossen', !(await vis(p, '#progress')) && await vis(p, '#atlasBand'));
  ok('Scan: Schritte ausgeblendet', !(await vis(p, '#stepsBand')));
  const items = await p.$$eval('.item .it', e => e.map(x => x.textContent));
  for (const want of ['Chrome-Cache', 'Xcode DerivedData', 'Figma-124.dmg', 'Rohschnitt Kopie.mov', 'Google Drive', 'Temporäre Dateien', "Archiv's 2023.zip", 'com.spotify.client'])
    ok('Vorschlag gefunden: ' + want, items.some(i => i.includes(want)));
  ok('Gefahrlos-Summe > 0', /GB|MB/.test(await txt(p, '#vSafe')), await txt(p, '#vSafe'));
  ok('Scan gespeichert (scan.json)', (await calls(p)).some(c => c.startsWith('writeFile') && c.includes('scan.json')));
  ok('Duplikat korrekt erkannt (Original bleibt)', !items.some(i => i.startsWith('Rohschnitt.movDuplikat')));
  ok('Duplikat: Original wird nicht zusätzlich als Video oder alt angeboten', !items.some(i => i.startsWith('Rohschnitt.mov')));

  // 3 Diagramm
  await p.evaluate(() => document.querySelector('#sun path[data-i="0"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await sleep(200);
  const crumbs1 = await p.$$eval('#crumbs button', b => b.length);
  ok('Diagramm: Klick zoomt hinein', crumbs1 === 2, 'Ebenen: ' + crumbs1);
  await p.evaluate(() => document.querySelector('#sun circle[data-up]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await sleep(200);
  ok('Diagramm: Mitte führt zurück', (await p.$$eval('#crumbs button', b => b.length)) === 1);
  await p.evaluate(() => document.querySelector('#sun path[data-i="0"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await sleep(150);
  await p.evaluate(() => document.querySelector('#crumbs button').click()); await sleep(150);
  ok('Diagramm: Breadcrumb führt zurück', (await p.$$eval('#crumbs button', b => b.length)) === 1);

  // 4 Finder aus der Legende
  let n0 = (await calls(p)).length;
  await p.evaluate(() => document.querySelector('#kids .fb').click()); await sleep(200);
  ok('Legende: Im Finder zeigen', (await calls(p)).slice(n0).some(c => c.startsWith('show')));

  // 5 Finder aus der Liste
  n0 = (await calls(p)).length; await clickBtnInItem(p, 'Chrome-Cache', 'f'); await sleep(200);
  ok('Liste: Im Finder zeigen', (await calls(p)).slice(n0).some(c => c.startsWith('show') && c.includes('Chrome')));

  // 6 Papierkorb mit Bestätigung
  await clickBtnInItem(p, 'Chrome-Cache', 't'); await sleep(150);
  ok('Papierkorb: Bestätigung erscheint zuerst', await vis(p, '#modal'));
  ok('Papierkorb: noch nichts verschoben vor Bestätigung', (await p.evaluate(() => window.__trashed.size)) === 0);
  await p.keyboard.press('Escape'); await sleep(100);
  ok('Papierkorb: Esc bricht ab', !(await vis(p, '#modal')) && (await p.evaluate(() => window.__trashed.size)) === 0);
  await clickBtnInItem(p, 'Chrome-Cache', 't'); await sleep(150); await p.click('#myes'); await sleep(400);
  ok('Papierkorb: nach Bestätigung verschoben', await p.evaluate(() => [...window.__trashed].some(x => x.includes('Chrome'))));
  ok('Papierkorb: Overlay mit Animation erscheint', await vis(p, '#doneOv'));
  ok('Papierkorb: Eintrag als erledigt markiert', await p.evaluate(() => [...document.querySelectorAll('.item.done .it')].some(e => e.textContent.includes('Chrome'))));

  // 7 Overlay: Papierkorb öffnen (der gemeldete Fehler)
  n0 = (await calls(p)).length; await p.click('#dOpen'); await sleep(400);
  const c7 = (await calls(p)).slice(n0);
  ok('Overlay: „Papierkorb öffnen“ öffnet den Papierkorb', c7.some(c => c.startsWith('exec') && c.includes("/usr/bin/open '/Users/test/.Trash'")), c7.join(' / '));
  ok('Overlay: Rückmeldung sichtbar', (await vis(p, '#toast')) && (await txt(p, '#toastT')).includes('Papierkorb'), await txt(p, '#toastT'));
  ok('Overlay: schließt sich, Hinweisleiste erscheint', !(await vis(p, '#doneOv')) && await vis(p, '#tbar'));

  // 8 Hinweisleiste
  n0 = (await calls(p)).length; await p.click('#tbOpen'); await sleep(300);
  ok('Hinweisleiste: Papierkorb öffnen', (await calls(p)).slice(n0).some(c => c.includes("open '/Users/test/.Trash'")));

  // 9 Papierkorb-Eintrag in der Liste
  n0 = (await calls(p)).length; const r9 = await clickBtnInItem(p, 'Papierkorb', 'f'); await sleep(300);
  ok('Papierkorb-Eintrag: Im Finder zeigen öffnet Papierkorb', r9 === 'clicked' && (await calls(p)).slice(n0).some(c => c.includes("open '/Users/test/.Trash'")), r9);
  ok('Papierkorb-Eintrag: kein Papierkorb-Button', (await clickBtnInItem(p, 'Papierkorb', 't')) === 'disabled');

  // 10 Gesperrte Orte
  ok('Cloud-Ordner: Papierkorb gesperrt', (await clickBtnInItem(p, 'Google Drive', 't')) === 'disabled');
  ok('Downloads gesamt: Papierkorb gesperrt', ['disabled', 'no item'].includes(await clickBtnInItem(p, 'Übriger Inhalt', 't')));

  // 11 Pfad mit Apostroph
  await clickBtnInItem(p, "Archiv's", 't'); await sleep(150); await p.click('#myes'); await sleep(400);
  ok("Pfad mit Apostroph verschiebbar", await p.evaluate(() => [...window.__trashed].some(x => x.includes("Archiv's"))));
  await p.click('#dOk'); await sleep(200);
  ok('Overlay: Verstanden schließt', !(await vis(p, '#doneOv')));
  ok('Hinweisleiste summiert', /GB|MB/.test(await txt(p, '#tbTxt')), await txt(p, '#tbTxt'));
  await p.click('#tbX'); await sleep(100);
  ok('Hinweisleiste: × blendet aus', !(await vis(p, '#tbar')));

  // 12 Mehrfachpfade (temporäre Dateien)
  n0 = (await calls(p)).length; await clickBtnInItem(p, 'Temporäre Dateien', 'f'); await sleep(300);
  ok('Temporäre Dateien: Ordner öffnen', (await calls(p)).slice(n0).some(c => c.includes('/usr/bin/open') && c.includes('/var/folders')));

  // 13 Trust-Block und Protokoll
  await p.click('#trToggle'); await sleep(150);
  ok('Trust: Details aufklappbar', await vis(p, '#trBody'));
  await p.evaluate(() => { document.getElementById('logBox').open = true; }); await sleep(200);
  const logRows = await p.$$eval('#lgBody tr', r => r.map(x => x.textContent));
  ok('Protokoll: Papierkorb-Aktion eingetragen', logRows.some(r => r.includes('Papierkorb') && r.includes('Chrome')));
  ok('Protokoll: Befehle eingetragen', logRows.some(r => r.includes('/usr/bin/du')));
  n0 = (await calls(p)).length; await p.click('#lgFolder'); await sleep(300);
  ok('Protokoll: Ablageordner öffnen', (await calls(p)).slice(n0).some(c => c.includes('Application Support/Freiraum')));
  await p.click('#lgCopy'); await sleep(300);
  ok('Protokoll: Kopieren meldet Erfolg', ['Kopiert', 'Copied'].includes(await txt(p, '#lgCopy')), await txt(p, '#lgCopy'));
  await p.click('#trToggle'); await sleep(100);
  ok('Trust: wieder einklappbar', !(await vis(p, '#trBody')));

  // 14 Sprache und Darstellung
  await p.click('#lang button[data-l="en"]'); await sleep(250);
  ok('Sprache: Englisch', (await txt(p, '#scan')) === 'Scan again' && (await p.$$eval('.item .it', e => e.map(x => x.textContent))).some(t => t.includes('Chrome cache')));
  ok('Sprache: Nachweise und Siegel übersetzt', (await txt(p, '[data-i="lv3"]')).includes('Evidence') && (await txt(p, '#sealTxt')).includes('SELF-DECLARED'));
  await p.click('#lang button[data-l="de"]'); await sleep(200);
  await p.click('#theme button[data-t="dark"]'); await sleep(100);
  ok('Darstellung: Dunkel', (await p.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  await p.click('#theme button[data-t="auto"]'); await sleep(100);

  // 15 Neu scannen und abbrechen
  await p.click('#scan'); await sleep(30); await p.click('#scan'); await sleep(1500);
  ok('Scan abbrechen: Ergebnis bleibt erhalten', await vis(p, '#atlasBand') && !(await vis(p, '#progress')));


  // 15b Wächter: keine Fehlalarme im normalen Betrieb, fremde Befehle werden blockiert
  await p.evaluate(() => { document.getElementById('trBody').hidden = false; document.getElementById('logBox').open = true; });
  const before = await p.$$eval('#lgBody tr', r => r.filter(x => /Blockiert|Blocked/.test(x.textContent)).length);
  ok('Wächter: kein Fehlalarm bei Scan und allen Aktionen', before === 0, 'blockiert: ' + before);
  const g = await p.evaluate(() => ({
    rm: window.__freiraumGuard('/bin/rm', ['-rf', '/Users/test']),
    shRm: window.__freiraumGuard('/bin/sh', ['-c', 'rm -rf ~', 'sh']),
    curl: window.__freiraumGuard('/usr/bin/curl', ['https://example.com']),
    openOut: window.__freiraumGuard("/usr/bin/open '/etc/passwd'"),
    traversal: window.__freiraumGuard('/usr/bin/du', ['-k', '-x', '-d', '4', '/Users/test/../../etc']),
    duOk: window.__freiraumGuard('/usr/bin/du', ['-k', '-x', '-d', '4', '/Users/test/Library']),
    openOk: window.__freiraumGuard("/usr/bin/open '/Users/test/.Trash'"),
    dfOk: window.__freiraumGuard('/bin/df -k /'),
  }));
  const ct = await p.evaluate(() => ({
    dropbox: window.__freiraumCanTrash('/Users/test/Dropbox/Fotos/Katalog Previews.lrdata'),
    gdrive: window.__freiraumCanTrash('/Users/test/Google Drive/Projekt/film.mov'),
    cloudStorage: window.__freiraumCanTrash('/Users/test/Library/CloudStorage/OneDrive-Firma/a.zip'),
    icloud: window.__freiraumCanTrash('/Users/test/Library/Mobile Documents/com~apple~CloudDocs/a.zip'),
    local: window.__freiraumCanTrash('/Users/test/Movies/Projekte/film.mov') }));
  ok('Cloud-Ordner: kein Papierkorb in Dropbox, Google Drive, OneDrive, iCloud', !ct.dropbox && !ct.gdrive && !ct.cloudStorage && !ct.icloud, JSON.stringify(ct));
  ok('Cloud-Ordner: lokale Datei bleibt erlaubt', ct.local === true, JSON.stringify(ct));
  ok('Wächter: rm wird blockiert', g.rm === false);
  ok('Wächter: fremdes Shell-Skript wird blockiert', g.shRm === false);
  ok('Wächter: Netzwerkbefehl wird blockiert', g.curl === false);
  ok('Wächter: Pfad außerhalb des Benutzerordners wird blockiert', g.openOut === false);
  ok('Wächter: Pfad mit .. wird blockiert', g.traversal === false);
  ok('Wächter: erlaubte Befehle laufen durch', g.duOk === true && g.openOk === true && g.dfOk === true, JSON.stringify(g));
  await sleep(200);
  const after = await p.$$eval('#lgBody tr', r => r.filter(x => /Blockiert|Blocked/.test(x.textContent)).length);
  ok('Wächter: blockierte Versuche im Protokoll', after === 5, 'Einträge: ' + after);
  ok('Wächter: Meldung am Bildschirm', (await vis(p, '#toast')) && /Blockiert|Blocked/.test(await txt(p, '#toastT')), await txt(p, '#toastT'));
  ok('Wächter: nichts davon wurde ausgeführt', !(await calls(p)).some(c => /rm -rf|curl|\/etc/.test(c)));
  await p.click('#toastX');

  // 16 Neustart: gespeicherter Stand
  const store = await p.evaluate(() => window.__store);
  const p2 = await open(browser, 'de', store);
  ok('Neustart: letzter Scan geladen', await vis(p2, '#atlasBand'));
  ok('Neustart: erledigte Einträge bleiben erledigt', await p2.evaluate(() => [...document.querySelectorAll('.item.done .it')].some(e => e.textContent.includes('Chrome'))));
  ok('Neustart: Protokoll geladen', (await txt(p2, '#lgN')).match(/\d+/) && +((await txt(p2, '#lgN')).match(/\d+/)[0]) > 5, await txt(p2, '#lgN'));

  // 17 Ausweichweg: wenn auch "open" scheitert, kommt eine verständliche Meldung
  await p2.evaluate(() => { const D = window.claude; });
  await p2.evaluate(async () => { const D = await window.claude.use('desktop'); D.childProcess.exec = async c => { window.__calls.push(['exec', c]); return { stdout: '', stderr: 'blocked', code: 1 }; }; });
  await p2.evaluate(() => document.querySelector('#tbOpen')?.click()); await sleep(400);
  const t17 = await txt(p2, '#toastT');
  ok('Fehlerfall: verständliche Meldung statt Stille', (await vis(p2, '#toast')) && t17.includes('Dock'), t17);

  // iCloud Schreibtisch und Dokumente
  const pi = await open(browser, 'de'); await pi.evaluate(() => { window.__icloudDT = true; });
  await pi.click('#stGo'); await sleep(300);
  for (let i = 0; i < 60 && await vis(pi, '#progress'); i++) await sleep(200);
  ok('iCloud-Dokumente: kein Papierkorb, wenn Schreibtisch und Dokumente synchronisiert sind', ['disabled', 'no button', 'no item'].includes(await clickBtnInItem(pi, "Archiv's", 't')), await clickBtnInItem(pi, "Archiv's", 't'));
  await pi.close();
  ok('Keine JavaScript-Fehler', errors.length === 0, errors.join(' | '));
  await browser.close();
  const fails = results.filter(r => r[0] === 'FAIL').length;
  console.log(results.map(r => r.join('  ') ).join('\n'));
  console.log(`\n${results.length - fails} von ${results.length} bestanden`);
})().catch(e => { console.error('TESTLAUF ABGEBROCHEN', e); process.exit(1); });
