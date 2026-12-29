/*!
 * js/iconos-red.js — ICO-1 (2026-12-29): íconos de la web que no se quedan colgados.
 *
 * Pablo: «no muestra aleatoriamente algunos de los íconos». Diagnóstico con la consola (Firefox):
 * los que fallaban (Google, Mercadolibre, Prime Video, Erase, Pngegg, La casa) tenían guardada
 * como ícono una dirección de icon.horse (botón «Auto-detectar») y, si icon.horse no respondía,
 * iban directo al emoji sin probar otro servicio. icon.horse es gratis y limita pedidos: falla
 * a veces sí y a veces no. Además nada cortaba por tiempo: un pedido colgado dejaba el hueco.
 *
 * Acá, sin tocar data.js (envuelvo Data.getFaviconHTML, que es lo que usa app.js):
 *  - los enlaces que dependen de un servicio de favicons (icon.horse, Google, DuckDuckGo, .ico)
 *    o que no tienen ícono prueban en cadena: Google → icon.horse → DuckDuckGo → emoji;
 *  - un ícono propio (una imagen elegida a mano) se prueba primero y, si falla, sigue la cadena;
 *  - cada intento tiene ESPERA_MS; si no cargó o cargó vacío, pasa al siguiente;
 *  - direcciones de la red de casa (La casa: 192.168.x.x, localhost) no pueden tener ícono de
 *    afuera (ningún servicio llega ahí): llevan el gato de la casa, dibujado acá;
 *  - nuestros sitios (SVG en línea), icon_data y el emoji elegido siguen como estaban;
 *  - «Lo de siempre» (data.js arma esos chips por su lado) usa el mismo ícono que la tarjeta.
 */
(function (root) {
  'use strict';
  var VERSION = '1.0.0';
  var ESPERA_MS = 3500;
  var SERVICIO = /icon\.horse\/|google\.com\/s2\/favicons|duckduckgo\.com\/ip3\//i;
  var GATO_PATH = 'M8 25V12l3-5 3 4h4l3-4 3 5v13c0 1-1 2-2 2H10c-1 0-2-1-2-2z';
  // La casa (vigía en la PC SHIRUVANA): el gato de la marca en disco ámbar, ojos turquesa.
  var CASA_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
    '<circle cx="16" cy="16" r="15.25" fill="#2A2112" stroke="#E8B34B" stroke-width="1.5"/>' +
    '<path d="' + GATO_PATH + '" fill="#0F1117"/>' +
    '<ellipse cx="13" cy="17" rx="1.6" ry="2.2" fill="#2EC4B6"/>' +
    '<ellipse cx="19" cy="17" rx="1.6" ry="2.2" fill="#2EC4B6"/></svg>';
  var CASA_URI = 'data:image/svg+xml,' + encodeURIComponent(CASA_SVG);
  // Relojes: los de la ventana en el navegador; en los tests (Node), los globales.
  var T = typeof root.setTimeout === 'function' ? root : globalThis;

  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, function (m) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]; });
  }
  function dominio(url) { try { return new URL(url).hostname.toLowerCase(); } catch (e) { return ''; } }
  function esRedLocal(h) {
    h = String(h || '');
    return /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || /\.local$/.test(h);
  }
  function cadena(dom) {
    if (!dom) return [];
    return [
      'https://www.google.com/s2/favicons?domain=' + dom + '&sz=128',
      'https://icon.horse/icon/' + dom,
      'https://icons.duckduckgo.com/ip3/' + dom + '.ico'
    ];
  }
  function clase(base, extra) { return ((base || '') + ' ' + extra).trim(); }
  function estiloCaja(s, radio) { return 'width:' + s + 'px;height:' + s + 'px;border-radius:' + radio + ';object-fit:contain;'; }
  function spanEmoji(cls, s, emoji, oculto) {
    return '<span class="' + cls + '" style="' + (oculto ? 'display:none;' : '') + 'width:' + s + 'px;height:' + s + 'px;font-size:' + (s * 0.7) + 'px;line-height:' + s + 'px;">' + esc(emoji) + '</span>';
  }

  /**
   * Qué hacer con un enlace. Devuelve { tipo: 'original' } (lo dibuja data.js como siempre),
   * { tipo: 'casa' } o { tipo: 'cadena', lista: [urls…] }.
   */
  function decidir(item, D) {
    item = item || {};
    var url = item.url || '';
    var icon = String(item.icon_url || '').trim();
    var emoji = String(item.emoji || '').trim();
    var esWeb = (D && D.esFaviconWeb) || function (u) { return SERVICIO.test(u); };
    if (item.icon_data) return { tipo: 'original' };
    if (D && D.sitioPropio && D.sitioPropio(url)) return { tipo: 'original' };
    var propio = icon && !esWeb(icon);
    var dom = dominio(url);
    if (dom && esRedLocal(dom) && !propio) return { tipo: 'casa' };
    if (!icon && emoji) return { tipo: 'original' };
    var lista = (propio ? [icon] : []).concat(esRedLocal(dom) ? [] : cadena(dom));
    lista = lista.filter(function (u, i, a) { return u && a.indexOf(u) === i; });
    if (!lista.length) return { tipo: 'original' };
    return { tipo: 'cadena', lista: lista };
  }

  function htmlCasa(s, cssClass) {
    return '<img class="' + clase(cssClass, 'fi-llena') + '" src="' + CASA_URI + '" alt="" data-sitio="casa" style="' + estiloCaja(s, '50%').replace('contain', 'cover') + '">';
  }

  function htmlCadena(lista, s, cssClass, emoji) {
    var emojiClass = cssClass === 'fav-icon' ? 'fav-emoji' : 'link-emoji';
    var primero = lista[0];
    var tipo = SERVICIO.test(primero) ? 'fi-web' : 'fi-llena';
    return '<img class="' + clase(cssClass, tipo) + '" src="' + esc(primero) + '" alt="" referrerpolicy="no-referrer"' +
      ' data-gn-cadena="' + esc(lista.slice(1).join(' ')) + '" style="' + estiloCaja(s, '8px') + '"' +
      ' onload="GNIconos.cargo(this)" onerror="GNIconos.siguiente(this)">' +
      spanEmoji(emojiClass, s, emoji || '🔗', true);
  }

  function crearGetFaviconHTML(D, original) {
    return function getFaviconHTML(item, size, cssClass) {
      var s = size || 32;
      var d = decidir(item, D);
      if (d.tipo === 'casa') return htmlCasa(s, cssClass);
      if (d.tipo === 'cadena') return htmlCadena(d.lista, s, cssClass, String((item && item.emoji) || '').trim());
      return original.apply(D, arguments);
    };
  }

  // ====== En el navegador: avanzar la cadena ======
  function limpiar(img) {
    if (img && img.__gnT) { T.clearTimeout(img.__gnT); img.__gnT = null; }
  }

  function siguiente(img) {
    if (!img || img.getAttribute('data-gn-fin')) return;
    limpiar(img);
    var resto = String(img.getAttribute('data-gn-cadena') || '').split(' ').filter(Boolean);
    if (resto.length) {
      img.setAttribute('data-gn-cadena', resto.slice(1).join(' '));
      if (SERVICIO.test(resto[0]) && img.classList) { img.classList.remove('fi-llena'); img.classList.add('fi-web'); }
      img.src = resto[0];
      vigilar(img);
      return;
    }
    img.setAttribute('data-gn-fin', '1');
    img.style.display = 'none';
    var e = img.nextElementSibling;
    if (e) e.style.display = 'inline-block';
  }

  function cargo(img) {
    if (!img) return;
    if (!(img.naturalWidth > 1)) { siguiente(img); return; } // cargó vacío (píxel transparente)
    limpiar(img);
    img.setAttribute('data-gn-ok', '1');
  }

  function vigilar(img) {
    limpiar(img);
    img.__gnT = T.setTimeout(function () {
      img.__gnT = null;
      if (!img.complete || !(img.naturalWidth > 1)) siguiente(img);
    }, ESPERA_MS);
  }

  function vigilarTodo(caja) {
    if (!caja || !caja.querySelectorAll) return 0;
    var n = 0;
    Array.prototype.forEach.call(caja.querySelectorAll('img[data-gn-cadena]'), function (img) {
      if (img.__gnT || img.getAttribute('data-gn-ok') || img.getAttribute('data-gn-fin')) return;
      if (img.complete && img.naturalWidth > 1) { img.setAttribute('data-gn-ok', '1'); return; }
      vigilar(img);
      n++;
    });
    return n;
  }

  // «Lo de siempre»: data.js decora cada chip con su propio getFaviconHTML (no pasa por acá).
  // Lo redibujo con el ícono de la tarjeta, una sola vez por chip.
  function itemPorNombre(D, nombre) {
    if (!D || !D.state || !nombre) return null;
    var st = D.state, i, j, cs = st.categories || [];
    for (i = 0; i < (st.favorites || []).length; i++) if (st.favorites[i].name === nombre) return st.favorites[i];
    for (i = 0; i < cs.length; i++) for (j = 0; j < (cs[i].links || []).length; j++) if (cs[i].links[j].name === nombre) return cs[i].links[j];
    return null;
  }

  function rehacerChips(D, box, fn) {
    if (!box || !box.querySelectorAll) return 0;
    var n = 0;
    Array.prototype.forEach.call(box.querySelectorAll('.gn-usual__chip[data-ico]'), function (chip) {
      if (chip.getAttribute('data-gn')) return;
      chip.setAttribute('data-gn', '1');
      var span = chip.querySelector('.gn-usual__ico');
      var it = itemPorNombre(D, chip.getAttribute('title'));
      if (!span || !it || decidir(it, D).tipo === 'original') return;
      span.innerHTML = fn(it, 18, 'gn-usual__img');
      n++;
    });
    return n;
  }

  function instalar(D, win) {
    if (!D || typeof D.getFaviconHTML !== 'function' || D.getFaviconHTML.__gnIco) return false;
    var nuevo = crearGetFaviconHTML(D, D.getFaviconHTML);
    nuevo.__gnIco = true;
    D.getFaviconHTML = nuevo;
    if (win && win.document && win.MutationObserver) {
      var doc = win.document;
      var conectar = function () {
        var cajas = ['favoritesGrid', 'categoriesGrid', 'usualChips'].map(function (id) { return doc.getElementById(id); }).filter(Boolean);
        var repasar = function () {
          var chips = doc.getElementById('usualChips');
          if (chips) rehacerChips(D, chips, nuevo);
          cajas.forEach(vigilarTodo);
        };
        cajas.forEach(function (c) { new win.MutationObserver(repasar).observe(c, { childList: true, subtree: true }); });
        repasar();
      };
      if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', conectar);
      else conectar();
    }
    return true;
  }

  root.GNIconos = {
    VERSION: VERSION,
    ESPERA_MS: ESPERA_MS,
    CASA_URI: CASA_URI,
    dominio: dominio,
    esRedLocal: esRedLocal,
    cadena: cadena,
    decidir: decidir,
    crearGetFaviconHTML: crearGetFaviconHTML,
    siguiente: siguiente,
    cargo: cargo,
    vigilar: vigilar,
    vigilarTodo: vigilarTodo,
    rehacerChips: rehacerChips,
    instalar: instalar
  };

  // En el navegador, enseguida: este archivo carga después de data.js y antes de app.js.
  if (root.document && root.Data) instalar(root.Data, root);

})(typeof window !== 'undefined' ? window : this);
