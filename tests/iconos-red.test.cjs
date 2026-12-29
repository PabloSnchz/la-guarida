// Tests de js/iconos-red.js (ICO-1, 2026-12-29): íconos de la web que no se quedan colgados.
// Pablo: «no muestra aleatoriamente algunos de los íconos». Los que fallaban tenían un ícono de
// icon.horse guardado y, si icon.horse no respondía, saltaban al emoji sin probar otro servicio.
// Correr: node --test tests/*.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const D = require('../js/data.js').Data;
const I = require('../js/iconos-red.js').GNIconos;
const fn = I.crearGetFaviconHTML(D, D.getFaviconHTML);
const attr = (h, a) => { const m = new RegExp('\\s' + a + '="([^"]*)"').exec(h); return m ? m[1] : null; };
const amp = s => s.replace(/&amp;/g, '&');

test('versión y API', () => {
  assert.equal(I.VERSION, '1.0.0');
  assert.ok(I.ESPERA_MS >= 2000 && I.ESPERA_MS <= 6000, 'corta en pocos segundos');
  for (const f of ['decidir', 'crearGetFaviconHTML', 'siguiente', 'cargo', 'vigilar', 'vigilarTodo', 'rehacerChips', 'instalar']) assert.equal(typeof I[f], 'function', f);
});

test('red de casa: 192.168.x.x, 10.x, 127.x, localhost y .local; lo demás no', () => {
  for (const h of ['192.168.1.45', '10.21.0.3', '127.0.0.1', 'localhost', '172.16.0.1', '172.31.9.9', 'shiruvana.local']) assert.ok(I.esRedLocal(h), h);
  for (const h of ['google.com', '172.32.0.1', '11.0.0.1', '192.169.0.1', '']) assert.ok(!I.esRedLocal(h), h);
});

test('los casos de Pablo: un ícono de icon.horse guardado ya no va directo al emoji', () => {
  const casos = [
    { url: 'https://www.google.com/', icon_url: 'https://icon.horse/icon/www.google.com' },
    { url: 'https://www.mercadolibre.com.ar/', icon_url: 'https://icon.horse/icon/www.mercadolibre.com.ar' },
    { url: 'https://www.primevideo.com/', icon_url: 'https://icon.horse/icon/www.primevideo.com', emoji: '🎬' }
  ];
  for (const it of casos) {
    const d = I.decidir(it, D);
    assert.equal(d.tipo, 'cadena', it.url);
    const dom = new URL(it.url).hostname;
    assert.deepEqual(d.lista, I.cadena(dom), 'Google → icon.horse → DuckDuckGo');
    const h = fn(it, 40, 'fav-icon');
    assert.match(h, /^<img class="fav-icon fi-web" src="https:\/\/www\.google\.com\/s2\/favicons\?domain=/);
    const resto = amp(attr(h, 'data-gn-cadena')).split(' ');
    assert.deepEqual(resto, I.cadena(dom).slice(1), 'quedan icon.horse y DuckDuckGo');
    assert.ok(h.includes('onerror="GNIconos.siguiente(this)"') && h.includes('onload="GNIconos.cargo(this)"'));
    assert.match(h, new RegExp('<span class="fav-emoji" style="display:none;[^"]*">' + (it.emoji || '🔗') + '</span>$'), 'el emoji queda de último recurso');
  }
});

test('La casa (192.168.1.45) lleva el gato de la casa: ningún servicio de afuera llega a mi red', () => {
  const casa = { url: 'http://192.168.1.45:18099/', icon_url: 'https://icon.horse/icon/192.168.1.45' };
  assert.equal(I.decidir(casa, D).tipo, 'casa');
  const h = fn(casa, 40, 'fav-icon');
  assert.match(h, /^<img class="fav-icon fi-llena" src="data:image\/svg\+xml,[^"]+" alt="" data-sitio="casa"/);
  const svg = decodeURIComponent(attr(h, 'src').replace(/^data:image\/svg\+xml,/, ''));
  assert.ok(svg.includes('#E8B34B') && svg.includes('#2EC4B6'), 'disco ámbar, ojos turquesa');
  const marca = fs.readFileSync(path.join(ROOT, 'assets/brand/gato-negro.svg'), 'utf8');
  const gato = /<path d="(M8 25V12[^"]+)"/;
  assert.equal(gato.exec(svg)[1], gato.exec(marca)[1], 'el gato de la marca');
  assert.ok(!h.includes('icon.horse') && !h.includes('google.com'), 'sin pedidos que van a fallar');
  // Una imagen propia de la red de casa se respeta (no hay cadena de afuera detrás).
  const propia = I.decidir({ url: 'http://192.168.1.45:18099/', icon_url: 'http://192.168.1.45:18099/gato.png' }, D);
  assert.deepEqual(propia, { tipo: 'cadena', lista: ['http://192.168.1.45:18099/gato.png'] });
});

test('una imagen elegida a mano se prueba primero y, si falla, sigue la cadena', () => {
  const it = { url: 'https://copilotstudio.microsoft.com/x', icon_url: 'https://mi.cdn/ico.png' };
  const d = I.decidir(it, D);
  assert.deepEqual(d.lista, ['https://mi.cdn/ico.png'].concat(I.cadena('copilotstudio.microsoft.com')));
  assert.match(fn(it, 40, 'fav-icon'), /^<img class="fav-icon fi-llena" src="https:\/\/mi\.cdn\/ico\.png"/);
});

test('lo que ya andaba sigue igual: nuestros sitios, icon_data, emoji elegido, sin url', () => {
  const casos = [
    { url: 'https://shiruna-gato-negro.github.io/gw2-factory-dev/', icon_url: 'https://icon.horse/icon/x' },
    { url: 'https://github.com/PabloSnchz' },
    { url: 'https://x.com', icon_data: 'data:image/png;base64,AAA' },
    { url: 'https://x.com', emoji: '🎮' },
    { name: 'sin url' }
  ];
  for (const it of casos) {
    assert.equal(I.decidir(it, D).tipo, 'original', JSON.stringify(it));
    assert.equal(fn(it, 40, 'fav-icon'), D.getFaviconHTML(it, 40, 'fav-icon'), 'mismo HTML que data.js');
  }
});

test('las comillas y los & de las direcciones no rompen el HTML', () => {
  const h = fn({ url: 'https://a.com/?q="x"&y=1' }, 20, 'link-icon');
  assert.match(h, /^<img class="link-icon fi-web"/);
  assert.ok(!/src="[^"]*"[^ >]/.test(h), 'el src cierra bien');
  assert.ok(h.includes('&amp;sz=128'));
  assert.match(h, /<span class="link-emoji"/);
});

/** <img> mínimo para probar la cadena en Node. */
function img(html) {
  const attrs = { 'data-gn-cadena': amp(attr(html, 'data-gn-cadena') || '') };
  const clases = new Set((attr(html, 'class') || '').split(' '));
  const emoji = { style: { display: 'none' } };
  return {
    src: amp(attr(html, 'src')), complete: false, naturalWidth: 0, style: {}, nextElementSibling: emoji, emoji,
    classList: { add: c => clases.add(c), remove: c => clases.delete(c), has: c => clases.has(c) },
    getAttribute: k => (k in attrs ? attrs[k] : null), setAttribute: (k, v) => { attrs[k] = String(v); }
  };
}

test('siguiente: recorre Google → icon.horse → DuckDuckGo y recién ahí muestra el emoji', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const h = fn({ url: 'https://www.google.com/', icon_url: 'https://icon.horse/icon/www.google.com' }, 40, 'fav-icon');
  const im = img(h);
  assert.match(im.src, /google\.com\/s2/);
  I.siguiente(im); assert.match(im.src, /^https:\/\/icon\.horse\//);
  I.siguiente(im); assert.match(im.src, /^https:\/\/icons\.duckduckgo\.com\//);
  assert.equal(im.emoji.style.display, 'none');
  I.siguiente(im);
  assert.equal(im.style.display, 'none'); assert.equal(im.emoji.style.display, 'inline-block');
  assert.equal(im.getAttribute('data-gn-fin'), '1');
  I.siguiente(im); assert.equal(im.emoji.style.display, 'inline-block', 'no hace nada más');
});

test('corte por tiempo: si un servicio se cuelga, a los ESPERA_MS pasa al siguiente', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const im = img(fn({ url: 'https://www.mercadolibre.com.ar/' }, 40, 'fav-icon'));
  assert.equal(I.vigilarTodo({ querySelectorAll: () => [im] }), 1);
  assert.equal(I.vigilarTodo({ querySelectorAll: () => [im] }), 0, 'un solo reloj por imagen aunque la grilla se repase');
  t.mock.timers.tick(I.ESPERA_MS - 1); assert.match(im.src, /google\.com\/s2/, 'todavía espera');
  t.mock.timers.tick(1); assert.match(im.src, /icon\.horse/, 'Google colgado → icon.horse');
  im.complete = true; im.naturalWidth = 64; I.cargo(im);
  t.mock.timers.tick(I.ESPERA_MS * 3);
  assert.match(im.src, /icon\.horse/, 'cargó: se queda'); assert.equal(im.getAttribute('data-gn-ok'), '1');
  assert.equal(I.vigilarTodo({ querySelectorAll: () => [im] }), 0, 'lo que ya cargó no se vigila');
  const otro = img(fn({ url: 'https://www.primevideo.com/' }, 40, 'fav-icon'));
  I.vigilarTodo({ querySelectorAll: () => [otro] });
  t.mock.timers.tick(I.ESPERA_MS); assert.match(otro.src, /icon\.horse/);
  t.mock.timers.tick(I.ESPERA_MS); assert.match(otro.src, /duckduckgo/, 'icon.horse también colgado → DuckDuckGo');
  t.mock.timers.tick(I.ESPERA_MS); assert.equal(otro.emoji.style.display, 'inline-block', 'todos colgados → emoji');
});

test('cargo: una imagen vacía (1 px) cuenta como falla', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const im = img(fn({ url: 'https://erase.bg/' }, 40, 'fav-icon'));
  im.complete = true; im.naturalWidth = 1; I.cargo(im);
  assert.match(im.src, /icon\.horse/);
  assert.equal(im.getAttribute('data-gn-ok'), null);
});

test('«Lo de siempre»: el chip usa el mismo ícono que la tarjeta, una sola vez', () => {
  D.state.favorites = [{ id: 1, name: 'Google', url: 'https://www.google.com/', icon_url: 'https://icon.horse/icon/www.google.com' },
    { id: 2, name: 'Github', url: 'https://github.com/PabloSnchz' }];
  D.state.categories = [{ id: 10, name: 'Casa', links: [{ id: 11, name: 'La casa', url: 'http://192.168.1.45:18099/' }] }];
  const mk = title => { const a = { title, 'data-ico': '1' }; const span = { innerHTML: '<img old>' };
    return { span, getAttribute: k => (k in a ? a[k] : null), setAttribute: (k, v) => { a[k] = v; }, querySelector: s => (s === '.gn-usual__ico' ? span : null) }; };
  const chips = [mk('Google'), mk('Github'), mk('La casa'), mk('No existe')];
  const box = { querySelectorAll: s => (s === '.gn-usual__chip[data-ico]' ? chips : []) };
  assert.equal(I.rehacerChips(D, box, fn), 2);
  assert.match(chips[0].span.innerHTML, /^<img class="gn-usual__img fi-web" src="https:\/\/www\.google\.com\/s2\//);
  assert.equal(chips[1].span.innerHTML, '<img old>', 'nuestros sitios ya estaban bien');
  assert.match(chips[2].span.innerHTML, /data-sitio="casa"/);
  assert.equal(chips[3].span.innerHTML, '<img old>');
  assert.equal(I.rehacerChips(D, box, fn), 0, 'no lo hace dos veces');
});

test('instalar: envuelve Data.getFaviconHTML una sola vez', () => {
  const falso = { getFaviconHTML: () => 'orig', sitioPropio: D.sitioPropio, esFaviconWeb: D.esFaviconWeb };
  assert.equal(I.instalar(falso), true);
  assert.equal(falso.getFaviconHTML({ url: 'https://x.com', emoji: '🎮' }, 20, 'link-icon'), 'orig');
  assert.match(falso.getFaviconHTML({ url: 'https://x.com' }, 20, 'link-icon'), /google\.com\/s2/);
  assert.equal(I.instalar(falso), false);
  assert.equal(I.instalar(null), false);
});

test('index.html lo carga justo después de data.js (antes de app.js)', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const s = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  assert.equal(s.indexOf('js/iconos-red.js'), s.indexOf('js/data.js') + 1);
  assert.ok(s.indexOf('js/iconos-red.js') < s.indexOf('js/app.js'));
});
