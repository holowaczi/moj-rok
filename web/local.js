// Dane w pamięci telefonu (IndexedDB), kopia zapasowa i instrukcja instalacji.
// Nic nie jest wysyłane do internetu.
{
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = obj(b[k]) ? merge(obj(o[k]) ? o[k] : {}, b[k]) : b[k]; return o; };
  const COL = ['plan', 'log', 'gym', 'money', 'films', 'proj', 'reviews', 'areas', 'habits', 'goals', 'periods', 'meta'];
  const box = document.getElementById('sys'), $ = i => document.getElementById(i);
  const ios = /iPhone|iPad/.test(navigator.userAgent), installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const subs = []; let data = null;

  const open = new Promise((ok, no) => { const r = indexedDB.open('moj-rok', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  // Zmiana odbywa się w jednej transakcji, więc dwie otwarte karty nie nadpiszą sobie danych.
  const change = async f => { const d = await open; return new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'), s = t.objectStore('kv'), g = s.get('data'); let out; g.onsuccess = () => { try { out = f(g.result); if (out) s.put(out, 'data'); } catch (e) { t.abort(); no(e); } }; t.oncomplete = () => ok(out || g.result); t.onerror = t.onabort = () => no(t.error); }); };
  const snap = c => ({ docs: Object.keys(data.docs).filter(p => p.startsWith(c + '/')).sort().map(p => ({ id: p.slice(c.length + 1), exists: true, data: () => data.docs[p] })), metadata: { fromCache: false } });
  const fire = c => subs.forEach(s => (!c || s.c === c) && s.f(snap(s.c)));

  async function write(o) {
    data = await change(d => {
      const old = d.docs[o.path]; if (o.op === 'merge' && !old) throw { code: 'invalid_argument' };
      const docs = { ...d.docs };
      if (o.op === 'delete') delete docs[o.path]; else docs[o.path] = o.op === 'merge' ? merge(old, o.data) : o.data;
      return { ...d, docs };
    });
    fire(o.path.split('/')[0]);
  }
  const db = {
    doc: path => ({ set: d => write({ op: 'set', path, data: d }), update: d => write({ op: 'merge', path, data: d }), delete: () => write({ op: 'delete', path }) }),
    collection: c => ({ onSnapshot: f => { subs.push({ c, f }); setTimeout(() => f(snap(c))); } }),
  };
  const ready = (async () => {
    data = await change(d => d ? null : { version: 1, docs: {}, saved: Date.now() });
    navigator.storage?.persist?.().catch(() => {});
    return db;
  })();
  window.claude = { use: n => n === 'db' && (installed || !ios) ? ready.catch(() => null) : new Promise(() => {}) };

  const say = t => { if ($('sys-msg')) $('sys-msg').textContent = t; };
  const valid = d => obj(d) && obj(d.docs) && Object.entries(d.docs).every(([k, v]) => /^[a-z]+\/[\w.-]{1,80}$/.test(k) && COL.includes(k.split('/')[0]) && obj(v));
  const days = () => Math.floor((Date.now() - data.saved) / 864e5);
  function settings() {
    box.innerHTML = `<div class="pad"><h2>Kopia danych</h2><p>Wszystko, co wpisujesz, jest tylko w tym urządzeniu. Usunięcie aplikacji usuwa też dane, dlatego raz w miesiącu zapisz kopię, np. w iCloud Drive.</p>
      ${data.backup ? `<p class="soft small">Ostatnia kopia: ${new Date(data.saved).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' })}</p>` : ''}
      <div class="btns"><button class="p" data-sys="save">Zapisz kopię</button></div>
      <label class="f">Wczytaj kopię<input id="sys-file" type="file" accept=".json,application/json"></label><div id="sys-ask"></div>
      <p class="err" id="sys-msg" role="status"></p><div class="btns"><button data-sys="close">Zamknij</button></div></div>`;
    if (!box.open) box.showModal();
  }
  async function backup() {
    const d = new Date(), name = `moj-rok-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    const file = new File([JSON.stringify({ version: 1, docs: data.docs })], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; throw e; } }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    data = await change(x => ({ ...x, saved: Date.now(), backup: true })); nag(); settings(); say('Kopia gotowa.');
  }
  const nag = () => { $('nag').hidden = !data || days() < 30; };
  let incoming = null;
  box.addEventListener('change', async e => {
    if (e.target.id !== 'sys-file' || !e.target.files[0]) return;
    say(''); $('sys-ask').innerHTML = ''; incoming = null;
    try { const d = JSON.parse(await e.target.files[0].text()); if (!valid(d)) throw 0; incoming = d.docs; $('sys-ask').innerHTML = '<p><b>Zastąpić obecne dane tą kopią?</b></p><div class="btns" style="margin-top:8px"><button data-sys="load">Zastąp dane</button></div>'; }
    catch { say('To nie jest kopia danych z tej aplikacji.'); }
  });
  document.addEventListener('click', async e => {
    const a = e.target.closest('[data-sys]')?.dataset.sys; if (!a) return;
    try {
      if (a === 'open') { await ready; document.getElementById('dlg').close(); settings(); }
      if (a === 'close') box.close();
      if (a === 'save') await backup();
      if (a === 'load' && incoming) { const docs = incoming; incoming = null; data = await change(d => ({ ...d, docs })); fire(); settings(); say('Dane wczytane.'); }
    } catch { say('Nie udało się. Spróbuj ponownie.'); }
  });
  if (ios && !installed) {
    box.innerHTML = '<div class="pad"><h2>Dodaj aplikację do ekranu początkowego</h2><ol style="margin:0;padding-left:22px;display:grid;gap:8px"><li>W Safari dotknij przycisku Udostępnij.</li><li>Wybierz „Do ekranu początkowego”, potem „Dodaj”.</li><li>Otwórz aplikację nową ikoną „Mój rok”.</li></ol><p class="soft">Dane zapisują się w zainstalowanej aplikacji, dlatego zaczynasz dopiero tam.</p></div>';
    box.addEventListener('cancel', e => e.preventDefault()); box.showModal();
  }
  ready.then(nag, () => {});
  // Po powrocie do aplikacji pokazujemy to, co mogła zapisać inna karta.
  document.addEventListener('visibilitychange', async () => { if (document.hidden || !data) return; const d = await change(() => null); if (JSON.stringify(d) !== JSON.stringify(data)) { data = d; fire(); } nag(); });
  // Nowa wersja: odświeżamy od razu, ale nie w trakcie wpisywania.
  if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { const go = () => document.querySelector('dialog[open]') ? setTimeout(go, 3000) : location.reload(); go(); });
  navigator.serviceWorker?.register('sw.js');
}
