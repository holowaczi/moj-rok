// Składa gotową aplikację w docs/ z plików w web/. Uruchom po każdej zmianie: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = f => readFileSync(new URL('web/' + f, import.meta.url), 'utf8');
const out = (f, s) => writeFileSync(new URL('docs/' + f, import.meta.url), s);
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('Brak fragmentu: ' + a.slice(0, 60)); return s.replace(a, () => b); };
let h = read('app.html');
h = swap(h, 'content="width=device-width,initial-scale=1">', `content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; worker-src 'self'; connect-src 'self'; manifest-src 'self'; style-src 'unsafe-inline'; font-src data:; img-src 'self' data:">
<meta name="robots" content="noindex"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Mój rok"><meta name="theme-color" content="#14366f">`);
h = h.replace(/<meta name="claude:search"[^>]*>\n/, '').replace(/<link rel="stylesheet"[^>]*>\n/, () => `<style>${read('fonts.css')}</style>\n`);
h = swap(h, '</style></head>', `button,nav a{-webkit-user-select:none;user-select:none;touch-action:manipulation}
@media(max-width:700px){.band{padding-top:env(safe-area-inset-top)}}
@media(max-width:700px){.bar{padding-bottom:env(safe-area-inset-bottom)}#toast{bottom:calc(78px + env(safe-area-inset-bottom))}#rest{bottom:calc(70px + env(safe-area-inset-bottom))}}
@media(min-width:701px){.bar{padding-top:env(safe-area-inset-top)}}
#nag{max-width:none;background:var(--tint);padding:12px max(5vw,16px);display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between}#nag[hidden]{display:none}
</style></head>`);
h = swap(h, '<main id="main">', '<div id="nag" hidden><span>Minął miesiąc bez kopii danych.</span><button data-sys="open">Zapisz kopię</button></div>\n<main id="main">');
h = swap(h, '<div id="note"', '<dialog id="sys" aria-label="Kopia danych i instalacja"></dialog>\n<div id="note"');
h = swap(h, '<!--sys-->', `<div class="card"><button class="row" data-sys="open"><span>Kopia danych</span><span class="end">${'${ic(\'go\')}'}</span></button></div>`);
h = swap(h, 'Twoje dane są niedostępne w tym widoku. Otwórz stronę po zalogowaniu do Claude.', 'Nie udało się otworzyć pamięci urządzenia. Zamknij aplikację i otwórz ją ponownie.');
h = swap(h, 'Zapis jest teraz niedostępny. Otwórz stronę zalogowany w Claude.', 'Zapis jest teraz niedostępny.');
h = swap(h, '<script>\n{', `<script>\n${read('local.js')}</script>\n<script>\n{`);
out('index.html', h);
out('sw.js', read('sw.js').replace('__V__', createHash('sha256').update(h + read('sw.js')).digest('hex').slice(0, 10)));
out('manifest.webmanifest', JSON.stringify({ id: './', name: 'Mój rok 2027', short_name: 'Mój rok', lang: 'pl', start_url: './', scope: './', display: 'standalone', background_color: '#14366f', theme_color: '#14366f', icons: [192, 512].map(n => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));
