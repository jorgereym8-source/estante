import * as D from './datos.js';
import * as F from './fuentes.js';

const VERSION = '1';
const $ = (s, e = document) => e.querySelector(s);
const vista = $('#vista'), hojaEl = $('#hoja');

// ---------- plantillas: html`` escapa todo lo que no venga de otro html`` ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const valor = (v) => (v instanceof Html ? v.s : Array.isArray(v) ? v.map(valor).join('') : v === null || v === undefined || v === false ? '' : esc(v));
const html = (t, ...vs) => new Html(t.reduce((a, x, i) => a + valor(vs[i - 1]) + x));

const TRAZOS = {
  serie: '<rect x="2.5" y="6.5" width="19" height="13" rx="3"/><path d="m8 2.5 4 4 4-4"/>',
  peli: '<path d="M3.5 10h17v8a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18z"/><path d="m3.5 10-.7-3.2 16.5-3.6.7 3.2zM8 5.8l2.6 2.8M13.2 4.6l2.6 2.8"/>',
  libro: '<path d="M12 6.5C10 4.8 7 4 2.8 4v14.5c4.2 0 7.2.8 9.2 2.5 2-1.7 5-2.5 9.2-2.5V4C17 4 14 4.8 12 6.5zM12 6.5V21"/>',
  ajustes: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 14.6a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1v.2a2 2 0 0 1-4 0v-.1a1.6 1.6 0 0 0-2.8-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7h-.2a2 2 0 0 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3 1.6 1.6 0 0 0 1-1.5v-.1a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.8h.2a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.4.9z"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', atras: '<path d="m15 5-7 7 7 7"/>', der: '<path d="m9 5 7 7-7 7"/>', ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  corazon: '<path d="M12 20.5S3 15.4 3 9.1A4.9 4.9 0 0 1 12 6.4a4.9 4.9 0 0 1 9 2.7c0 6.3-9 11.4-9 11.4z"/>', puntos: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>',
  lupa: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', curso: '<path d="M8 5.5v13l10.5-6.5z"/>', pendiente: '<path d="M6.5 3.5h11v17L12 16.2l-5.5 4.3z"/>', hecho: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.7L16 9.5"/>',
  dejado: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>', todo: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 2.8V6M16 2.8V6"/>', estrella: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  lapiz: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/>', basura: '<path d="M4.5 6.5h15M9 6.5V4h6v2.5M6.5 6.5l1 14h9l1-14"/>', recarga: '<path d="M20 11.5a8 8 0 1 0-2 6M20 5v6.5h-6.5"/>', enlace: '<path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
};
const ico = (n, lleno) => new Html(`<svg viewBox="0 0 24 24" aria-hidden="true"${lleno ? ' class="ll"' : ''}>${TRAZOS[n]}</svg>`);

const urlSegura = (u) => (/^(https:\/\/|data:image\/(jpeg|png|webp|gif);)/.test(u || '') ? u : '');
const matiz = (s) => { let h = 0; for (const c of s || '') h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const cov = (it, { cls = '', mini } = {}) => {
  const u = urlSegura(mini ? it.mini || it.portada : it.portada);
  return html`<span class="cov ${cls}" style="--h:${matiz(it.titulo)}"><span>${it.titulo}</span>${u && html`<img src="${u}" alt="" loading="lazy" decoding="async">`}</span>`;
};
// Si una portada no carga se quita, y debajo queda el título sobre color.
document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);

const autorDe = (it) => (it.tipo === 'libro' ? (it.autores || []).join(', ') : it.tipo === 'serie' ? it.plataforma || it.direccion || '' : it.direccion || it.plataforma || '');
const minutos = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
const enlaceDe = (x) => { const g = x.id ? x : D.buscarGuardado(x); if (g) return `#/ficha/${g.id}`; previas.set(claveRef(x), x); return `#/ver/${x.tipo}/${x.ref.src}/${encodeURIComponent(x.ref.id)}`; };
const claveRef = (x) => `${x.tipo}/${x.ref.src}/${x.ref.id}`;
const previas = new Map();

// ---------- avisos y hojas ----------
let tAviso;
function aviso(texto, accion, fn) {
  const el = $('#aviso');
  el.innerHTML = html`<span>${texto}</span>${accion && html`<button>${accion}</button>`}`;
  if (accion) $('button', el).onclick = () => { el.classList.remove('ve'); fn(); };
  el.classList.add('ve');
  clearTimeout(tAviso);
  tAviso = setTimeout(() => el.classList.remove('ve'), accion ? 6000 : 2600);
}
function hoja(contenido, alPulsar) {
  hojaEl.innerHTML = html`<div class="hoja">${contenido}</div>`;
  hojaEl.onclick = (e) => {
    if (e.target === hojaEl) return hojaEl.close();
    const b = e.target.closest('[data-v]');
    if (b && alPulsar(b.dataset.v, hojaEl) !== false) hojaEl.close();
  };
  if (!hojaEl.open) hojaEl.showModal();
}
const opcion = (v, icono, texto, { marcada, mal } = {}) => html`<button class="op ${mal ? 'mal' : ''}" data-v="${v}">${ico(icono)}<span>${texto}</span>${marcada && html`<span class="fin">${ico('ok')}</span>`}</button>`;
const preguntar = (titulo, texto, boton, fn) => hoja(html`<h2>${titulo}</h2><p class="gris med">${texto}</p>${opcion('si', 'basura', boton, { mal: true })}${opcion('no', 'atras', 'Cancelar')}`, (v) => { if (v === 'si') fn(); });

// ---------- piezas ----------
const cabecera = (der = '', izq) => html`<div class="top"><div>${izq || html`<button class="ico" data-a="atras" aria-label="Atrás">${ico('atras')}</button>`}</div><div>${der}</div></div>`;
const vacio = (icono, titulo, texto, boton) => html`<div class="vacio">${ico(icono)}<h2>${titulo}</h2><p>${texto}</p>${boton || ''}</div>`;
const corazoncito = (it) => (it.fav ? ico('corazon', true) : '');
function tarjeta(it, pie) {
  return html`<a class="tarj" href="${enlaceDe(it)}">${cov(it)}<div class="t">${it.titulo}</div><div class="s">${corazoncito(it)}${pie ?? ([autorDe(it), D.anioDe(it)].filter(Boolean)[0] || '')}</div></a>`;
}
function tarjetaCurso(it) {
  const p = D.progreso(it), s = D.siguienteEp(it);
  const pie = it.tipo === 'libro' ? p.texto : s ? (D.emitido(s) ? `T${s.s} · C${s.n}` : `Al día · ${D.fechaTexto(s.d, true)}`) : p.texto;
  return html`<a class="tarj" href="#/ficha/${it.id}">${cov(it)}<div class="barrita"><i style="width:${p.total ? Math.min(100, (100 * p.hecho) / p.total) : 0}%"></i></div><div class="t">${it.titulo}</div><div class="s">${pie}</div></a>`;
}
const subtitulo = (x) => [D.anioDe(x), autorDe(x) || (x.reparto || []).slice(0, 2).map((r) => r.n).join(', ')].filter(Boolean).join(' · ');
function filaItem(it, sub, der = '') {
  return html`<div class="fila"><a class="cubre" href="${enlaceDe(it)}">${cov(it, { cls: 'xs', mini: true })}<span class="c"><span class="t">${it.titulo}</span>${[].concat(sub).filter(Boolean).map((s) => html`<span class="s">${s}</span>`)}</span></a>${der}</div>`;
}
const GIRA = html`<div class="gira" role="status" aria-label="Cargando"></div>`;

// ---------- pantallas ----------
const porRuta = Object.fromEntries(Object.entries(D.TIPOS).map(([k, t]) => [t.ruta, k]));
const recientes = (l) => l.sort((a, b) => (b.creado || 0) - (a.creado || 0));
const ultimas = (l) => l.sort((a, b) => (b.tocado || 0) - (a.tocado || 0));

function pInicio(tipo) {
  const T = D.TIPOS[tipo];
  const todos = D.lista(tipo, 'todo');
  const curso = ultimas(D.lista(tipo, tipo === 'peli' ? 'pendiente' : 'curso'));
  const fila = (f, icono, texto) => html`<a href="#/${T.ruta}/${f}">${ico(icono)}${texto}<span class="n">${D.lista(tipo, f).length || ''}</span>${flecha}</a>`;
  return html`${cabecera(html`<a class="ico" href="#/buscar/${tipo}" aria-label="Añadir ${T.uno}">${ico('mas')}</a><a class="ico" href="#/ajustes" aria-label="Ajustes">${ico('ajustes')}</a>`, ' ')}
  <h1>${T.titulo}</h1>
  <div class="filas">
    ${T.curso && fila('curso', 'curso', T.curso)}${fila('pendiente', 'pendiente', T.pendiente)}${fila('hecho', 'hecho', T.hecho)}${fila('fav', 'corazon', T.fav)}
    <a href="#/proximamente/${tipo}">${ico('cal')}Próximamente<span class="n"></span>${flecha}</a>
    ${fila('todo', 'todo', 'Todo')}
  </div>
  ${curso.length > 0 && html`<div class="cab"><h2>${T.curso || 'Por ver'}</h2></div><div class="estante">${curso.slice(0, 20).map((it) => (T.curso ? tarjetaCurso(it) : tarjeta(it, D.esFutura(it.fecha) ? `Estreno: ${D.fechaTexto(it.fecha, true)}` : undefined)))}</div>`}
  ${todos.length ? html`<div class="cab"><h2>Añadido recientemente</h2></div><div class="reja">${recientes(todos).slice(0, 12).map((it) => tarjeta(it))}</div>`
    : vacio(tipo, 'Todavía no hay nada', `Busca tu primer${tipo === 'libro' ? '' : 'a'} ${T.uno} o apúntal${tipo === 'libro' ? 'o' : 'a'} a mano.`, html`<a class="bot lleno" href="#/buscar/${tipo}">${ico('mas')}Añadir ${T.uno}</a>`)}`;
}
const flecha = new Html(ico('der').s.replace('<svg ', '<svg class="fl" '));

const orden = { recientes: ['Recientes', (a, b) => b.creado - a.creado], titulo: ['Título', (a, b) => a.titulo.localeCompare(b.titulo, 'es')], anio: ['Año', (a, b) => (b.fecha || '').localeCompare(a.fecha || '')], nota: ['Mi nota', (a, b) => (b.nota || 0) - (a.nota || 0)] };
const L = { q: '', orden: 'recientes', genero: '', plat: '' };
const pildora = (id, texto, opciones, v) => html`<label class="pil ${v ? 'on' : ''}">${(v && opciones.find((o) => o[0] === v)?.[1]) || texto}<select data-f="${id}" aria-label="${texto}">${opciones.map(([k, t]) => html`<option value="${k}" ${k === v ? new Html('selected') : ''}>${t}</option>`)}</select></label>`;
const cuenta = (l, fn) => [...new Set(l.flatMap(fn).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es')).map((x) => [x, x]);
function pLista(tipo, f) {
  const T = D.TIPOS[tipo];
  const nombre = f === 'todo' ? T.titulo : T[f];
  const base = D.lista(tipo, f);
  if (L.genero && !base.some((x) => x.generos?.includes(L.genero))) L.genero = '';
  if (L.plat && !base.some((x) => x.plataforma === L.plat)) L.plat = '';
  return html`${cabecera(html`<a class="ico" href="#/buscar/${tipo}" aria-label="Añadir ${T.uno}">${ico('mas')}</a>`)}<h1>${nombre}</h1>
  ${base.length > 0 && html`<div class="busca">${ico('lupa')}<input type="search" id="ql" placeholder="Buscar en ${nombre.toLowerCase()}" value="${L.q}" autocomplete="off"></div>
  <div class="filtros" style="margin-top:12px">${pildora('l.orden', 'Ordenar', Object.entries(orden).map(([k, v]) => [k, v[0]]), L.orden === 'recientes' ? '' : L.orden)}
  ${pildora('l.genero', 'Categoría', [['', 'Todas'], ...cuenta(base, (x) => x.generos || [])], L.genero)}${tipo !== 'libro' && pildora('l.plat', 'Plataforma', [['', 'Todas'], ...cuenta(base, (x) => [x.plataforma])], L.plat)}</div>`}
  <div id="res">${resLista(tipo, f)}</div>`;
}
function resLista(tipo, f) {
  const base = D.lista(tipo, f);
  if (!base.length) return vacio(f === 'fav' ? 'corazon' : f === 'todo' ? tipo : f, 'Nada por aquí', f === 'fav' ? 'Toca el corazón de una ficha y aparecerá aquí.' : 'Lo que pongas en este estado aparecerá aquí.');
  const t = D.llana(L.q);
  const l = base.filter((x) => (!t || D.llana([x.titulo, x.original, x.direccion, ...(x.autores || []), ...(x.reparto || []).map((r) => r.n)].join(' ')).includes(t)) && (!L.genero || x.generos?.includes(L.genero)) && (!L.plat || x.plataforma === L.plat)).sort(orden[L.orden][1]);
  if (!l.length) return html`<p class="vacio">Sin resultados con esos filtros.</p>`;
  return html`${l.map((it) => filaItem(it, [subtitulo(it), it.estado === 'curso' ? D.progreso(it).texto : it.nota ? '★'.repeat(it.nota) : f === 'todo' || f === 'fav' ? D.nombreEstado(tipo, it.estado) : D.esFutura(it.fecha) ? `Estreno: ${D.fechaTexto(it.fecha)}` : ''], it.fav && f !== 'fav' ? html`<span class="ico" aria-label="Favorita">${corazoncito(it)}</span>` : ''))}`;
}

// Buscar para añadir
const B = { q: '', tipo: '', res: null, error: '', n: 0 };
function pBuscar(tipo) {
  if (B.tipo !== tipo) { B.tipo = tipo; B.res = null; B.error = ''; if (B.q) lanzarBusqueda(); }
  return html`${cabecera(html`<a class="ico txt" href="#/nuevo/${tipo}">A mano</a>`)}<h1>Añadir</h1>
  <form class="busca" data-a="nada">${ico('lupa')}<input type="search" id="qb" placeholder="${tipo === 'libro' ? 'Título, autor o ISBN' : 'Título'}" value="${B.q}" autocomplete="off" enterkeyhint="search"></form>
  <div class="seg">${Object.entries(D.TIPOS).map(([k, t]) => html`<button data-a="ir" data-v="#/buscar/${k}" aria-pressed="${k === tipo}">${t.titulo}</button>`)}</div><div id="res">${resBuscar()}</div>`;
}
function resBuscar() {
  const mano = html`<a class="bot" href="#/nuevo/${B.tipo}">${ico('lapiz')}Añadir a mano</a>`;
  if (B.error) return vacio('lupa', 'No se pudo buscar', B.error, mano);
  if (B.cargando) return GIRA;
  if (!B.res) return vacio('lupa', `Busca ${B.tipo === 'libro' ? 'un libro' : `una ${D.TIPOS[B.tipo].uno}`}`, 'Los datos y la portada se rellenan solos.', mano);
  if (!B.res.length) return vacio('lupa', 'Sin resultados', 'Prueba con el título original o apúntalo tú.', mano);
  return html`${B.res.map((x) => { const g = D.buscarGuardado(x); return filaItem(x, [subtitulo(x), (x.generos || []).slice(0, 3).join(', ')], g ? html`<span class="ico" aria-label="Ya está">${ico('ok')}</span>` : html`<button class="ico" data-a="anadir" data-v="${claveRef(x)}" aria-label="Añadir ${x.titulo} a pendientes">${ico('mas')}</button>`); })}<div style="margin-top:20px">${mano}</div>`;
}
let tBusca;
async function lanzarBusqueda() {
  const n = ++B.n, tipo = B.tipo, texto = B.q.trim();
  B.error = '';
  if (texto.length < 2) { B.res = null; B.cargando = false; return pintarRes(); }
  B.cargando = true; pintarRes();
  try { const r = await F.buscar(tipo, texto); if (n !== B.n) return; B.res = r; } catch (e) { if (n !== B.n) return; B.error = motivo(e); }
  B.cargando = false; pintarRes();
}
const pintarRes = () => { if (ruta()[0] === 'buscar' && $('#res')) $('#res').innerHTML = resBuscar(); };
const motivo = (e) => (!navigator.onLine ? 'No hay conexión a internet.' : e.status === 401 ? 'La clave de TMDB no es válida. Revísala en Ajustes.' : e.status === 429 ? 'La base de datos ha recibido demasiadas peticiones. Prueba en un rato.' : 'La base de datos no responde. Prueba otra vez en un momento.');

// Próximamente
const P = { tipo: 'todo', genero: '', plat: '', orden: 'fecha', datos: {}, cargando: {}, tope: 60 };
function cargarProximos(tipo, forzar) {
  for (const t of tipo === 'todo' ? Object.keys(D.TIPOS) : [tipo]) {
    if (P.cargando[t] || (P.datos[t]?.dia === D.hoy() && !forzar)) continue;
    P.cargando[t] = true;
    F.proximos(t, forzar).then((r) => { P.datos[t] = { ...r, dia: r.error ? '' : D.hoy() }; }).finally(() => { P.cargando[t] = false; if (ruta()[0] === 'proximamente') pintar(true); });
  }
}
// Lo que ya sigo: siguiente capítulo por emitir o estreno de algo pendiente.
function proximosMios(tipo) {
  const out = [];
  for (const it of D.items.values()) {
    if ((tipo !== 'todo' && it.tipo !== tipo) || it.estado === 'dejado') continue;
    const e = (it.eps || []).find((x) => x.d > D.hoy());
    if (e) out.push({ it, sale: e.d, que: `T${e.s} · C${e.n}` }); else if (D.esFutura(it.fecha)) out.push({ it, sale: it.fecha, que: 'Estreno' });
  }
  return out.sort((a, b) => a.sale.localeCompare(b.sale));
}
function pProximamente(tipo) {
  P.tipo = tipo;
  const tipos = tipo === 'todo' ? Object.keys(D.TIPOS) : [tipo];
  if (tipos.some((t) => !P.datos[t] && !P.cargando[t])) cargarProximos(tipo);
  const pf = D.perfil();
  const base = tipos.flatMap((t) => P.datos[t]?.lista || []).map((x) => ({ ...x, af: D.afinidad(x, pf) }));
  if (P.genero && !base.some((x) => x.generos?.includes(P.genero))) P.genero = '';
  if (P.plat && !base.some((x) => x.plataforma === P.plat)) P.plat = '';
  let l = base.filter((x) => (!P.genero || x.generos?.includes(P.genero)) && (!P.plat || x.plataforma === P.plat));
  if (P.orden === 'afin') l = l.filter((x) => x.af > 0).sort((a, b) => b.af - a.af || a.sale.localeCompare(b.sale));
  else l.sort((a, b) => (a.sale.length < 10) - (b.sale.length < 10) || a.sale.localeCompare(b.sale) || (b.popularidad || 0) - (a.popularidad || 0));
  const mios = proximosMios(tipo).slice(0, 15);
  const cargando = tipos.some((t) => P.cargando[t]);
  const fallos = tipos.filter((t) => P.datos[t]?.error);
  let mes = '';
  const filas = l.slice(0, P.tope).map((x) => {
    const m = D.fechaTexto(x.sale.slice(0, 7));
    const tit = P.orden === 'fecha' && m !== mes ? html`<div class="cab"><h2>${m[0].toUpperCase() + m.slice(1)}</h2></div>` : '';
    mes = m;
    const g = D.buscarGuardado(x);
    return html`${tit}${filaItem(x, [[x.extra || (tipo === 'todo' ? D.TIPOS[x.tipo].titulo.slice(0, x.tipo === 'libro' ? -1 : undefined).replace(/s$/, '') : ''), x.plataforma || autorDe(x)].filter(Boolean).join(' · '), html`${D.fechaTexto(x.sale, true)}${x.af > 0 && html` · <span class="afin">${x.af} % afín</span>`}${(x.generos || []).length > 0 && html` · ${x.generos.slice(0, 2).join(', ')}`}`], g ? html`<span class="ico" aria-label="Ya está en tu lista">${ico('ok')}</span>` : html`<button class="ico" data-a="anadir" data-v="${claveRef(x)}" aria-label="Añadir ${x.titulo} a pendientes">${ico('mas')}</button>`)}`;
  });
  const generosTop = Object.entries(pf.g).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g);
  return html`${cabecera(html`<button class="ico" data-a="recargar" aria-label="Actualizar">${ico('recarga')}</button>`)}<h1>Próximamente</h1>
  <div class="seg">${[['todo', 'Todo'], ...Object.entries(D.TIPOS).map(([k, t]) => [k, t.titulo])].map(([k, t]) => html`<button data-a="cambiar" data-v="#/proximamente/${k}" aria-pressed="${k === tipo}">${t}</button>`)}</div>
  <div class="filtros"><button class="pil ${P.orden === 'afin' ? 'on' : ''}" data-a="afin" aria-pressed="${P.orden === 'afin'}">Afines a mí</button>${pildora('p.genero', 'Categoría', [['', 'Todas'], ...cuenta(base, (x) => x.generos || [])], P.genero)}${tipo !== 'libro' && pildora('p.plat', 'Plataforma', [['', 'Todas'], ...cuenta(base, (x) => [x.plataforma])], P.plat)}</div>
  ${P.orden === 'afin' && html`<p class="gris med" style="margin:12px 0 4px">${pf.n ? `Según lo que has visto, leído y marcado con corazón${generosTop.length ? `: ${generosTop.join(', ')}.` : '.'}` : 'Marca algo como visto, leído o favorito y aquí saldrá lo que más se le parece.'}</p>`}
  ${P.orden === 'fecha' && !P.genero && !P.plat && mios.length > 0 && html`<div class="cab"><h2>De lo que sigues</h2></div><div class="estante">${mios.map((m) => tarjeta(m.it, `${m.que} · ${D.fechaTexto(m.sale, true)}`))}</div>`}
  ${filas}${l.length > P.tope && html`<button class="bot ancho" data-a="mas-prox" style="margin-top:20px">Ver más</button>`}
  ${cargando && GIRA}
  ${fallos.length > 0 && !cargando && html`<p class="vacio" style="padding:24px 0">No se pudo actualizar: ${fallos.map((t) => D.TIPOS[t].titulo.toLowerCase()).join(', ')}. ${motivo(P.datos[fallos[0]].error)}</p>`}
  ${!l.length && !cargando && !fallos.length && vacio('cal', 'Nada por ahora', P.genero || P.plat ? 'No hay estrenos con esos filtros.' : 'No hay estrenos que enseñar.')}`;
}

// Ficha
const abiertas = new Map(); // id → temporadas desplegadas
let entera = '';
function pFicha(it, guardado, cargando) {
  const T = D.TIPOS[it.tipo];
  const pr = D.progreso(it), sig = D.siguienteEp(it);
  const linea = [D.fechaTexto(it.fecha, true).length > 4 && D.esFutura(it.fecha) ? `Estreno: ${D.fechaTexto(it.fecha)}` : D.anioDe(it), (it.generos || []).slice(0, 3).join(', '), it.tipo === 'serie' ? it.temporadas && `${it.temporadas} ${it.temporadas == 1 ? 'temporada' : 'temporadas'}` : it.tipo === 'peli' ? it.duracion && minutos(+it.duracion) : it.paginas && `${it.paginas} páginas`].filter(Boolean).join(' · ');
  let botones;
  if (!guardado) botones = html`<button class="bot" data-a="guardar" data-v="pendiente">${ico('pendiente')}Pendiente</button><button class="bot lleno" data-a="guardar" data-v="${T.curso ? 'curso' : 'hecho'}">${ico(T.curso ? 'curso' : 'ok', !!T.curso)}${T.curso || T.hechoUno}</button>`;
  else {
    const est = html`<button class="bot" data-a="estado">${ico(it.estado)}${D.nombreEstado(it.tipo, it.estado)}</button>`;
    let uno;
    if (it.tipo === 'peli') uno = it.estado === 'hecho' ? html`<button class="bot" data-a="otra">${ico('recarga')}Vista ${it.veces > 1 ? `${it.veces} veces` : 'una vez'}</button>` : html`<button class="bot lleno" data-a="poner" data-v="hecho">${ico('ok')}Marcar vista</button>`;
    else if (it.estado === 'hecho') uno = html`<button class="bot" data-a="otra">${ico('recarga')}${it.veces > 1 ? `${it.veces} veces` : 'Una vez'}</button>`;
    else if (it.estado !== 'curso') uno = html`<button class="bot lleno" data-a="poner" data-v="curso">${ico('curso', true)}Empezar</button>`;
    else if (it.tipo === 'libro') uno = html`<button class="bot lleno" data-a="pagina">${ico('pendiente')}Página ${it.pagina || 0}</button>`;
    else if (it.eps?.length) uno = sig && D.emitido(sig) ? html`<button class="bot lleno" data-a="sigue" aria-label="Marcar visto T${sig.s} C${sig.n}">${ico('ok')}T${sig.s} · C${sig.n}</button>` : html`<button class="bot" disabled>${ico('ok')}Al día</button>`;
    else uno = html`<button class="bot lleno" data-a="sigue">${ico('mas')}Capítulo ${pr.hecho + 1}</button>`;
    botones = html`${uno}${est}`;
  }
  const img = urlSegura(it.portada);
  const datos = [['Título original', it.original && D.llana(it.original) !== D.llana(it.titulo) && it.original], [it.tipo === 'libro' ? 'Publicación' : 'Estreno', D.fechaTexto(it.fecha)], ['Plataforma', it.tipo !== 'libro' && it.plataforma], [it.tipo === 'serie' ? 'Creación' : 'Dirección', it.tipo !== 'libro' && it.direccion], ['Temporadas', it.temporadas], ['Capítulos', it.capitulos], [it.tipo === 'serie' ? 'Duración por capítulo' : 'Duración', it.duracion && minutos(+it.duracion)], ['Emisión', it.emision], ['Páginas', it.paginas], ['Editorial', it.editorial], ['ISBN', it.isbn], ['Saga', it.saga], ['Formato', it.formato], ['Idioma', it.idioma], ['País', it.pais], ['Categorías', (it.generos || []).join(', ')], ['Recomendado por', it.recomienda], ['Empezado', D.fechaTexto(it.inicio)], ['Terminado', D.fechaTexto(it.fin)]].filter(([, v]) => v);
  return html`${img && html`<div class="fondo"><img src="${img}" alt=""></div>`}<div class="ficha">
  ${cabecera(html`<button class="ico" data-a="fav" aria-pressed="${!!it.fav}" aria-label="Favorito">${ico('corazon', it.fav)}</button>${guardado && html`<button class="ico" data-a="menu" aria-label="Más opciones">${ico('puntos')}</button>`}`)}
  ${cov(it)}<div class="tit"><h1>${it.titulo}</h1><div class="autor">${autorDe(it)}</div><div class="linea">${linea}</div></div>
  <div class="dos">${botones}</div>
  ${cargando && GIRA}
  ${guardado && it.estado === 'curso' && pr.total > 0 && html`<div class="barrita"><i style="width:${Math.min(100, (100 * pr.hecho) / pr.total)}%"></i></div><p class="peq gris" style="margin:6px 0 14px">${pr.texto}${sig && !D.emitido(sig) ? ` · siguiente el ${D.fechaTexto(sig.d)}` : ''}</p>`}
  ${guardado && (it.estado === 'hecho' || it.estado === 'curso' || it.nota) && html`<div class="estrellas" role="group" aria-label="Mi nota">${[1, 2, 3, 4, 5].map((n) => html`<button data-a="nota" data-v="${n}" class="${n <= (it.nota || 0) ? 'on' : ''}" aria-label="${n} de 5" aria-pressed="${n === it.nota}">${ico('estrella', n <= (it.nota || 0))}</button>`)}</div>`}
  ${it.sinopsis && html`<button class="sin ${entera === location.hash ? '' : 'corta'}" data-a="sinopsis">${it.sinopsis}</button>`}
  ${it.notas && html`<div class="cab"><h2>Mis notas</h2></div><p class="sin">${it.notas}</p>`}
  ${it.eps?.length > 0 && temporadas(it, guardado)}
  ${(it.reparto || []).length > 0 && html`<div class="cab"><h2>Reparto</h2></div><div class="estante gente">${it.reparto.map((r) => html`<div><div class="foto">${(r.n || '?')[0]}${urlSegura(r.f) && html`<img src="${r.f}" alt="" loading="lazy">`}</div><div>${r.n}</div><div class="gris">${r.p}</div></div>`)}</div>`}
  <div class="cab"><h2>Información</h2></div><dl>${datos.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></div>`;
}
function temporadas(it, guardado) {
  const por = new Map();
  for (const e of it.eps) { if (!por.has(e.s)) por.set(e.s, []); por.get(e.s).push(e); }
  const k = it.id || 'previa';
  if (!abiertas.has(k)) abiertas.set(k, new Set(guardado && it.estado === 'curso' ? [D.siguienteEp(it)?.s] : []));
  const ab = abiertas.get(k);
  return html`<div class="cab" style="margin-bottom:4px"><h2>Capítulos</h2></div>${[...por].map(([s, eps]) => {
    const v = eps.filter((e) => it.vistos?.[D.claveEp(e)]).length, abre = ab.has(s);
    return html`<div class="temp ${abre ? 'ab' : ''}"><button data-a="temp" data-v="${s}" aria-expanded="${abre}">${ico('der')}Temporada ${s}<span class="n">${guardado ? `${v}/${eps.length}` : eps.length}</span></button>
    ${abre && html`${guardado && eps.some(D.emitido) && html`<button class="todo" data-a="temp-todo" data-v="${s}">${eps.filter(D.emitido).every((e) => it.vistos?.[D.claveEp(e)]) ? 'Desmarcar temporada' : 'Marcar temporada entera'}</button>`}${eps.map((e) => { const visto = !!it.vistos?.[D.claveEp(e)]; return html`<button class="ep ${visto ? 'v' : ''}" data-a="ep" data-v="${D.claveEp(e)}" aria-pressed="${visto}" ${!guardado || !D.emitido(e) ? new Html('disabled') : ''}><span class="num">${e.n}</span><span class="c"><span>${e.t || `Capítulo ${e.n}`}</span><span class="peq gris">${[D.fechaTexto(e.d, true), e.m && `${e.m} min`].filter(Boolean).join(' · ')}</span></span>${guardado && html`<span class="ok">${ico('ok')}</span>`}</button>`; })}`}</div>`;
  })}`;
}
const fichaPrevia = { clave: '', it: null, cargando: false };
function pVer(tipo, src, id) {
  const clave = `${tipo}/${src}/${id}`;
  const g = D.buscarGuardado({ tipo, ref: { src, id } });
  if (g) { history.replaceState(null, '', `#/ficha/${g.id}`); return pFicha(g, true); }
  if (fichaPrevia.clave !== clave) {
    abiertas.delete('previa');
    Object.assign(fichaPrevia, { clave, it: previas.get(clave) || null, cargando: true, error: null });
    F.detalle({ src, id }, tipo).then((d) => { if (fichaPrevia.clave === clave) fichaPrevia.it = completar(d, fichaPrevia.it); }, (e) => { if (fichaPrevia.clave === clave) fichaPrevia.error = e; }).finally(() => { if (fichaPrevia.clave === clave) { fichaPrevia.cargando = false; if (location.hash === `#/ver/${tipo}/${src}/${encodeURIComponent(id)}`) pintar(true); } });
  }
  if (fichaPrevia.it) return pFicha(fichaPrevia.it, false, fichaPrevia.cargando);
  return html`${cabecera()}${fichaPrevia.cargando ? GIRA : vacio('lupa', 'No se pudo abrir la ficha', motivo(fichaPrevia.error || {}))}`;
}
// La ficha completa manda, pero no borra lo que ya se sabía por la búsqueda.
function completar(d, base) {
  const out = { ...(base || {}) };
  for (const [k, v] of Object.entries(d)) if ((v !== '' && v !== undefined && !(Array.isArray(v) && !v.length)) || !(k in out)) out[k] = v;
  return out;
}
const limpiar = ({ sale, extra, af, popularidad, incompleta, ...it }) => it;
async function anadir(x, estado, fav) {
  let it = { ...limpiar(x), id: D.nuevoId(), creado: Date.now(), estado: 'pendiente', veces: 1, fav: !!fav, actualizado: 0 };
  D.ponerEstado(it, estado);
  await D.guardar(it);
  return it;
}
// Rellena o refresca una ficha guardada con los datos de internet, sin tocar lo que el usuario cambió a mano.
const refrescando = new Set(), intentadas = new Set(); // como mucho un intento automático por sesión
async function refrescar(it) {
  if (!it.ref || refrescando.has(it.id)) return false;
  refrescando.add(it.id); intentadas.add(it.id);
  try {
    const bruto = await F.detalle(it.ref, it.tipo), d = limpiar(bruto);
    const ahora = D.items.get(it.id);
    if (!ahora) return false;
    const propios = new Set([...(ahora.amano || []), 'ref', 'tipo']);
    const tocado = ahora.tocado;
    for (const [k, v] of Object.entries(d)) if (!propios.has(k) && v !== '' && v !== undefined && !(Array.isArray(v) && !v.length)) ahora[k] = v;
    ahora.actualizado = bruto.incompleta ? 0 : Date.now();
    if (ahora.estado === 'hecho' && ahora.tipo === 'serie' && ahora.eps?.length) {
      ahora.vistos ||= {};
      // Añadida como vista antes de conocer los capítulos: se marcan los emitidos hasta ese día.
      if (!Object.keys(ahora.vistos).length) ahora.eps.filter((e) => D.emitido(e) && (!e.d || e.d <= (ahora.fin || D.hoy()))).forEach((e) => { ahora.vistos[D.claveEp(e)] = ahora.fin || D.hoy(); });
    }
    // Capítulos contados antes de tener la lista: pasan a los primeros.
    if (ahora.visto && ahora.eps?.length && !Object.keys(ahora.vistos || {}).length) { ahora.vistos = {}; ahora.eps.slice(0, ahora.visto).forEach((e) => { ahora.vistos[D.claveEp(e)] = D.hoy(); }); ahora.visto = 0; }
    await D.guardar(ahora);
    ahora.tocado = tocado;
    if (location.hash === `#/ficha/${it.id}`) pintar(true);
    return true;
  } catch { return false; } finally { refrescando.delete(it.id); }
}

// Formulario
const CAMPOS = {
  titulo: ['Título', 'text', 'Obligatorio'], original: ['Título original'], fecha: ['Estreno', 'text', '2024 o 15/03/2024'],
  plataforma: ['Plataforma', 'text', 'Netflix, Filmin…', 'plats'], temporadas: ['Temporadas', 'number'], capitulos: ['Capítulos', 'number'], duracion: ['Minutos', 'number'],
  direccion: ['Dirección'], reparto: ['Actores', 'text', 'Separados por comas'], autores: ['Autor', 'text', 'Separados por comas'], paginas: ['Páginas', 'number'],
  editorial: ['Editorial'], isbn: ['ISBN'], saga: ['Saga o colección'], idioma: ['Idioma'], pais: ['País'], recomienda: ['Recomendado por'], inicio: ['Empezado', 'date'], fin: ['Terminado', 'date'],
};
const FORM = {
  serie: [['titulo', 'original', 'fecha', 'plataforma'], ['temporadas', 'capitulos', 'duracion', 'emision'], ['direccion', 'reparto', 'pais', 'idioma', 'saga']],
  peli: [['titulo', 'original', 'fecha', 'plataforma'], ['duracion', 'saga'], ['direccion', 'reparto', 'pais', 'idioma']],
  libro: [['titulo', 'autores', 'original', 'fecha'], ['paginas', 'editorial', 'isbn', 'saga', 'formato'], ['idioma', 'pais']],
};
let E = null; // borrador del formulario
function pEditar(tipo, it) {
  const clave = it ? it.id : `nuevo-${tipo}`;
  if (E?.clave !== clave) E = { clave, tipo, it, generos: new Set(it?.generos || []), portada: it?.portada || '', v: {} };
  const val = (k) => E.v[k] ?? (k === 'reparto' ? (it?.reparto || []).map((r) => r.n).join(', ') : k === 'autores' ? (it?.autores || []).join(', ') : k === 'fecha' ? (it?.fecha || '').split('-').reverse().join('/') : it?.[k] ?? (k === 'titulo' && !it ? B.q : ''));
  const elegir = (k, nombre, ops) => html`<label><span>${nombre}</span><select name="${k}">${ops.map((o) => html`<option ${val(k) === o ? new Html('selected') : ''}>${o}</option>`)}</select></label>`;
  const campo = (k) => {
    if (k === 'emision') return elegir(k, 'Emisión', ['Terminada', 'En emisión']);
    if (k === 'formato') return elegir(k, 'Formato', ['', 'Papel', 'Digital', 'Audiolibro']);
    const [n, t = 'text', ph = '', lista] = CAMPOS[k];
    const nombre = k === 'direccion' && tipo === 'serie' ? 'Creación' : k === 'fecha' && tipo === 'libro' ? 'Publicación' : k === 'duracion' && tipo === 'serie' ? 'Minutos por capítulo' : n;
    return html`<label><span>${nombre}</span><input name="${k}" type="${t}" ${t === 'number' ? new Html('inputmode="numeric" min="0"') : ''} value="${val(k)}" placeholder="${ph}" ${lista ? new Html(`list="${lista}"`) : ''} autocomplete="off"></label>`;
  };
  return html`<form id="form">${cabecera(html`<button class="ico txt">Guardar</button>`)}<h1>${it ? 'Editar' : tipo === 'libro' ? 'Nuevo libro' : `Nueva ${D.TIPOS[tipo].uno}`}</h1>
  <div class="portada-ed">${cov({ titulo: it?.titulo || '', portada: E.portada })}<label>${E.portada ? 'Cambiar portada' : 'Elegir portada'}<input type="file" accept="image/*" id="foto"></label></div>
  ${FORM[tipo].map((g, i) => html`${i > 0 && html`<div style="height:16px"></div>`}<div class="grupo">${g.map(campo)}</div>`)}
  <p class="rot">Categorías</p><div class="grupo"><div class="chips">${D.GENEROS.map((g) => html`<button type="button" data-a="chip" data-v="${g}" aria-pressed="${E.generos.has(g)}">${g}</button>`)}</div></div>
  ${!it && html`<p class="rot">Estado</p><div class="grupo">${elegir('estado', 'Lo tengo como', D.estadosDe(tipo).map((e) => D.nombreEstado(tipo, e)))}</div>`}
  <p class="rot">Sinopsis</p><div class="grupo"><label><textarea name="sinopsis" aria-label="Sinopsis">${val('sinopsis')}</textarea></label></div>
  <p class="rot">Mis notas</p><div class="grupo"><label><textarea name="notas" aria-label="Mis notas">${val('notas')}</textarea></label></div>
  <div style="height:16px"></div><div class="grupo">${campo('recomienda')}${it && html`${campo('inicio')}${campo('fin')}`}</div>
  <datalist id="plats">${D.PLATAFORMAS.map((p) => html`<option value="${p}"></option>`)}</datalist></form>`;
}
function leerFecha(s) {
  s = s.trim();
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (m) [s] = [`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`];
  else if ((m = /^(\d{1,2})[/.-](\d{4})$/.exec(s))) s = `${m[2]}-${m[1].padStart(2, '0')}`;
  if (!/^\d{4}(-\d\d(-\d\d)?)?$/.test(s)) return null;
  const [a, me = 1, d = 1] = s.split('-').map(Number), f = new Date(a, me - 1, d);
  return f.getMonth() === me - 1 && f.getDate() === d ? s : null;
}
async function enviarForm(form) {
  const v = Object.fromEntries(new FormData(form));
  if (!v.titulo.trim()) { aviso('Falta el título'); return form.titulo.focus(); }
  const fecha = v.fecha.trim() ? leerFecha(v.fecha) : '';
  if (fecha === null) { aviso('Escribe la fecha como 2024 o 15/03/2024'); return form.fecha.focus(); }
  const trozos = (s) => (s || '').split(',').map((x) => x.trim()).filter(Boolean);
  const previo = E.it || {};
  const nuevo = { ...v, fecha, generos: [...E.generos], portada: E.portada };
  for (const k of ['temporadas', 'capitulos', 'duracion', 'paginas']) if (k in v) nuevo[k] = v[k] === '' ? '' : Math.max(0, Math.round(+v[k])) || '';
  if ('reparto' in v) nuevo.reparto = trozos(v.reparto).map((n) => (previo.reparto || []).find((r) => r.n === n) || { n, p: '', f: '' });
  if ('autores' in v) nuevo.autores = trozos(v.autores);
  if (v.plataforma) nuevo.plataforma = D.plataforma(v.plataforma.trim());
  delete nuevo.estado; delete nuevo.foto;
  let it;
  if (E.it) {
    it = D.items.get(E.it.id);
    const cambio = (k) => JSON.stringify(nuevo[k] ?? '') !== JSON.stringify(it[k] ?? (Array.isArray(nuevo[k]) ? [] : ''));
    it.amano = [...new Set([...(it.amano || []), ...Object.keys(nuevo).filter(cambio)])];
    if (it.amano.includes('portada')) delete it.mini;
    Object.assign(it, nuevo);
    await D.guardar(it);
  } else {
    it = { tipo: E.tipo, ...nuevo, id: D.nuevoId(), creado: Date.now(), estado: 'pendiente', veces: 1, fav: false };
    D.ponerEstado(it, D.estadosDe(E.tipo).find((e) => D.nombreEstado(E.tipo, e) === v.estado));
    await D.guardar(it);
  }
  const editaba = !!E.it;
  E = null;
  if (editaba) history.back(); else location.replace(`#/ficha/${it.id}`);
  aviso('Guardado');
}
async function reducir(file) {
  const u = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = u; });
    const k = Math.min(1, 600 / img.naturalWidth, 900 / img.naturalHeight), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(u); }
}

// Ajustes
const COLORES = { rojo: '#fa2d48', rosa: '#ff5c9a', morado: '#a550d6', azul: '#1a84ff', verde: '#2eb350', naranja: '#f08a00' };
function pAjustes() {
  const est = (k, d) => localStorage.getItem(`estante-${k}`) || d;
  const anio = D.hoy().slice(0, 4);
  let min = 0, pag = 0, fin = 0;
  for (const it of D.items.values()) {
    if (it.tipo === 'peli' && it.estado === 'hecho') min += (+it.duracion || 0) * (it.veces || 1);
    if (it.tipo === 'serie') min += it.eps?.length ? it.eps.filter((e) => it.vistos?.[D.claveEp(e)]).reduce((a, e) => a + (e.m || +it.duracion || 0), 0) : (it.visto || 0) * (+it.duracion || 0);
    if (it.tipo === 'libro') pag += it.pagina || 0;
    if (it.estado === 'hecho' && it.fin?.startsWith(anio)) fin++;
  }
  return html`${cabecera()}<h1>Ajustes</h1>
  <div class="grupo"><div class="cifras"><div><b>${Math.round(min / 60).toLocaleString('es-ES')}</b><span>horas vistas</span></div><div><b>${pag.toLocaleString('es-ES')}</b><span>páginas leídas</span></div><div><b>${fin}</b><span>terminados en ${anio}</span></div></div></div>
  <p class="rot">Aspecto</p><div class="grupo"><div><div class="seg" style="margin:0;width:100%">${[['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([k, t]) => html`<button data-a="tema" data-v="${k}" aria-pressed="${est('tema', 'auto') === k}">${t}</button>`)}</div></div>
  <div class="colores">${Object.entries(COLORES).map(([k, c]) => html`<button data-a="color" data-v="${k}" style="--c:${c}" aria-label="${k}" aria-pressed="${est('color', 'rojo') === k}"></button>`)}</div></div>
  <p class="rot">Bases de datos</p><form class="grupo" id="claves"><label><span>Clave TMDB</span><input name="tmdb" value="${F.claves.tmdb}" placeholder="Opcional" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label><span>Clave Google Books</span><input name="google" value="${F.claves.google}" placeholder="Opcional" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="ac">Guardar y comprobar</button></form>
  <p class="pie">Sin claves funciona con TVmaze, Wikidata y Open Library. Con la de TMDB, gratis, series y películas salen en español, con mejores carteles y la plataforma en España: crea una cuenta en <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noopener">themoviedb.org</a> y copia aquí la «clave de la API». Las claves se quedan en este móvil.</p>
  <p class="rot">Copia de seguridad</p><div class="grupo"><button class="ac" data-a="exportar">Guardar copia</button><label style="color:var(--ac)">Cargar copia<input type="file" id="copia" accept=".json,application/json" style="position:absolute;inset:0;opacity:0"></label></div>
  <p class="pie">Todo se guarda solo en este móvil. Haz una copia de vez en cuando.</p>
  <p class="pie" style="margin-top:28px">Datos de <a href="https://www.tvmaze.com" target="_blank" rel="noopener">TVmaze</a> (CC BY-SA), <a href="https://www.wikidata.org" target="_blank" rel="noopener">Wikidata</a>, <a href="https://es.wikipedia.org" target="_blank" rel="noopener">Wikipedia</a> (CC BY-SA), <a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a>, <a href="https://www.themoviedb.org" target="_blank" rel="noopener">TMDB</a> y Google Books. This product uses the TMDB API but is not endorsed or certified by TMDB.</p><p class="pie">Estante, versión ${VERSION}</p>`;
}
async function exportar() {
  const datos = JSON.stringify({ app: 'estante', version: 1, fecha: D.hoy(), items: [...D.items.values()] });
  const f = new File([datos], `estante-${D.hoy()}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [f] })) { try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
async function importar(file) {
  let l;
  try { const d = JSON.parse(await file.text()); if (d.app !== 'estante' || !Array.isArray(d.items)) throw 0; l = d.items.filter((x) => x && typeof x.id === 'string' && /^[\w-]+$/.test(x.id) && D.TIPOS[x.tipo] && x.titulo && D.estadosDe(x.tipo).includes(x.estado)); } catch { return aviso('Ese archivo no es una copia de Estante'); }
  const cargar = async () => { await D.reemplazar(l); aviso(`Copia cargada: ${l.length} fichas`); pintar(); };
  if (!D.items.size) return cargar();
  preguntar('¿Cargar esta copia?', `Tiene ${l.length} fichas y sustituye a las ${D.items.size} que hay ahora en el móvil.`, 'Sustituir', cargar);
}

// ---------- barra y minirreproductor ----------
let pestana = 'serie';
function pintarAbajo() {
  $('#barra').innerHTML = html`${Object.entries(D.TIPOS).map(([k, t]) => html`<a href="#/${t.ruta}" ${k === pestana ? new Html('aria-current="page"') : ''}>${ico(k)}${t.titulo}</a>`)}`;
  const r = ruta()[0];
  const it = ['ficha', 'ver', 'editar', 'nuevo', 'buscar', 'ajustes'].includes(r) ? null : ultimas([...D.lista('serie', 'curso').filter((x) => { const s = D.siguienteEp(x); return !x.eps?.length || (s && D.emitido(s)); }), ...D.lista('libro', 'curso')].filter((x) => r === 'proximamente' || x.tipo === pestana))[0];
  $('#mini').hidden = !it;
  if (!it) return;
  const s = D.siguienteEp(it);
  $('#mini').innerHTML = html`<a href="#/ficha/${it.id}">${cov(it, { cls: 'xs', mini: true })}<span class="c"><span>${it.titulo}</span><span class="peq gris">${s ? `T${s.s} · C${s.n}${s.t ? ` · ${s.t}` : ''}` : D.progreso(it).texto}</span></span></a><button class="ico" data-a="mini" data-v="${it.id}" aria-label="${it.tipo === 'libro' ? 'Apuntar página' : 'Marcar capítulo visto'}">${ico(it.tipo === 'libro' ? 'lapiz' : 'ok')}</button>`;
}

// ---------- rutas ----------
const ruta = () => location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
let actual = null; // ficha abierta
function pantalla() {
  const [a, b, c, d] = ruta();
  actual = null;
  if (porRuta[a]) { pestana = porRuta[a]; return b && (b === 'todo' || b === 'fav' || D.estadosDe(pestana).includes(b)) ? pLista(pestana, b) : pInicio(pestana); }
  if (a === 'proximamente') { if (D.TIPOS[b]) pestana = b; return pProximamente(D.TIPOS[b] ? b : 'todo'); }
  if (a === 'buscar' && D.TIPOS[b]) { pestana = b; return pBuscar(b); }
  if (a === 'nuevo' && D.TIPOS[b]) return pEditar(b);
  if (a === 'ajustes') return pAjustes();
  if (a === 'ver' && D.TIPOS[b] && c && d) { pestana = b; const h = pVer(b, c, d); actual = D.buscarGuardado({ tipo: b, ref: { src: c, id: d } }); return h; }
  const it = D.items.get(b);
  if (it && (a === 'ficha' || a === 'editar')) {
    actual = it; pestana = it.tipo;
    if (a === 'editar') return pEditar(it.tipo, it);
    // Se completa al añadirla, y las series en emisión se repasan cada dos días.
    if (it.ref && navigator.onLine && !intentadas.has(it.id) && (!it.actualizado || (it.emision === 'En emisión' && Date.now() - it.actualizado > 1728e5) || (D.esFutura(it.fecha) && Date.now() - it.actualizado > 6048e5))) refrescar(it);
    return pFicha(it, true);
  }
  pestana = 'serie';
  return pInicio('serie');
}
const subidas = new Map();
let previa = '';
function pintar(quieta) {
  const y = quieta ? scrollY : subidas.get(location.hash) || 0;
  const estantes = quieta ? [...document.querySelectorAll('.estante, .filtros')].map((e) => e.scrollLeft) : [];
  vista.innerHTML = pantalla();
  const r = ruta()[0];
  document.documentElement.style.background = r === 'ajustes' || r === 'editar' || r === 'nuevo' ? 'var(--bg2)' : '';
  document.body.classList.toggle('gris-pag', ['ajustes', 'editar', 'nuevo'].includes(r));
  $('#abajo').hidden = r === 'editar' || r === 'nuevo';
  pintarAbajo();
  if (quieta) document.querySelectorAll('.estante, .filtros').forEach((e, i) => { if (estantes[i]) e.scrollLeft = estantes[i]; });
  scrollTo(0, y);
}
addEventListener('hashchange', () => {
  if (hojaEl.open) hojaEl.close();
  pintar(false);
  if (!previa.startsWith('#/buscar') && ruta()[0] === 'buscar') $('#qb')?.focus();
  previa = location.hash;
});
let tScroll;
addEventListener('scroll', () => { const h = location.hash, y = scrollY; clearTimeout(tScroll); tScroll = setTimeout(() => { if (h === location.hash) subidas.set(h, y); }, 80); }, { passive: true });
history.scrollRestoration = 'manual';

// ---------- acciones ----------
async function marcarEp(it, clave) {
  it.vistos ||= {};
  if (it.vistos[clave]) delete it.vistos[clave]; else it.vistos[clave] = D.hoy();
  await cerrarCambioSerie(it);
  if (it.vistos[clave]) {
    const i = it.eps.findIndex((e) => D.claveEp(e) === clave);
    const faltan = it.eps.slice(0, i).filter((e) => !it.vistos[D.claveEp(e)] && D.emitido(e));
    if (faltan.length && it.estado !== 'hecho') aviso(faltan.length === 1 ? 'Hay uno anterior sin marcar' : `Hay ${faltan.length} anteriores sin marcar`, 'Marcar', async () => { faltan.forEach((e) => { it.vistos[D.claveEp(e)] = D.hoy(); }); await cerrarCambioSerie(it); });
  }
}
async function cerrarCambioSerie(it) {
  const antes = it.estado;
  const e = D.revisarSerie(it);
  await D.guardar(it);
  if (e === 'hecho' && antes !== 'hecho') aviso('Serie terminada');
  pintar(true);
}
async function siguiente(it) {
  if (it.eps?.length) {
    const s = D.siguienteEp(it);
    if (!s || !D.emitido(s)) return;
    const k = D.claveEp(s);
    (it.vistos ||= {})[k] = D.hoy();
    await cerrarCambioSerie(it);
    if (it.estado !== 'hecho') aviso(`Visto: T${s.s} · C${s.n}`, 'Deshacer', async () => { delete it.vistos[k]; await cerrarCambioSerie(it); });
  } else { it.visto = (it.visto || 0) + 1; await cerrarCambioSerie(it); if (it.estado !== 'hecho') aviso(`Visto: capítulo ${it.visto}`, 'Deshacer', async () => { it.visto--; await cerrarCambioSerie(it); }); }
}
function hojaPagina(it) {
  hoja(html`<h2>${it.titulo}</h2><div class="pag"><input id="npag" type="number" inputmode="numeric" min="0" value="${it.pagina || 0}" aria-label="Página">${it.paginas && html`<span>de ${it.paginas}</span>`}</div><div class="tres">${[5, 10, 25].map((n) => html`<button class="bot" data-v="+${n}">+${n}</button>`)}</div><button class="bot lleno ancho" data-v="ok">Guardar</button><button class="bot ancho" style="margin-top:10px" data-v="fin">Lo he terminado</button>`, (v, el) => {
    const inp = $('#npag', el);
    if (v[0] === '+') { inp.value = Math.min(+it.paginas || Infinity, (+inp.value || 0) + +v.slice(1)); return false; }
    if (v === 'ok') it.pagina = Math.max(0, Math.min(+it.paginas || Infinity, Math.round(+inp.value) || 0));
    const fin = v === 'fin' || (it.paginas && it.pagina >= +it.paginas);
    if (fin) D.ponerEstado(it, 'hecho');
    D.guardar(it).then(() => { pintar(true); if (fin) aviso('Libro terminado'); });
  });
}
const acciones = {
  atras() { if (history.state !== 'raiz' && history.length > 1 && previa !== primera) history.back(); else location.hash = `#/${D.TIPOS[pestana].ruta}`; },
  ir: (v) => location.replace(v),
  cambiar: (v) => { P.tope = 60; location.replace(v); },
  async anadir(v) {
    const x = [...(B.res || []), ...Object.values(P.datos).flatMap((d) => d.lista || [])].find((y) => claveRef(y) === v);
    if (!x) return;
    const it = await anadir(x, 'pendiente');
    pintar(true);
    aviso('Añadido a pendientes', 'Ver', () => { location.hash = `#/ficha/${it.id}`; });
    refrescar(it);
  },
  async guardar(v, _b, fav) {
    if (!fichaPrevia.it) return;
    const it = await anadir(fichaPrevia.it, v, fav);
    if (!fichaPrevia.cargando && !fichaPrevia.error && !fichaPrevia.it.incompleta) { it.actualizado = Date.now(); await D.guardar(it); }
    aviso(fav ? 'Añadido a favoritos' : `Guardado en ${D.TIPOS[it.tipo][v].toLowerCase()}`);
    location.replace(`#/ficha/${it.id}`);
  },
  async fav() {
    if (!actual) return acciones.guardar('pendiente', null, true);
    actual.fav = !actual.fav; await D.guardar(actual); pintar(true);
    aviso(actual.fav ? 'Añadido a favoritos' : 'Quitado de favoritos');
  },
  estado() {
    const it = actual;
    hoja(html`<h2>${it.titulo}</h2>${D.estadosDe(it.tipo).map((e) => opcion(e, e, D.nombreEstado(it.tipo, e), { marcada: it.estado === e }))}`, (v) => acciones.poner(v));
  },
  async poner(v) { D.ponerEstado(actual, v); await D.guardar(actual); abiertas.delete(actual.id); pintar(true); },
  otra() {
    const it = actual;
    hoja(html`<h2>${it.titulo}</h2>${opcion('mas', 'mas', it.tipo === 'libro' ? 'Leído otra vez' : 'Vista otra vez')}${it.veces > 1 && opcion('menos', 'recarga', 'Quitar una vez')}${it.tipo !== 'peli' && opcion('cero', 'curso', 'Empezar de nuevo')}`, async (v) => {
      if (v === 'mas') { it.veces = (it.veces || 1) + 1; it.fin = D.hoy(); }
      if (v === 'menos') it.veces--;
      if (v === 'cero') { it.veces = (it.veces || 1) + 1; it.vistos = {}; it.visto = 0; it.pagina = 0; it.inicio = D.hoy(); D.ponerEstado(it, 'curso'); abiertas.delete(it.id); }
      await D.guardar(it); pintar(true);
    });
  },
  menu() {
    const it = actual;
    hoja(html`<h2>${it.titulo}</h2>${opcion('editar', 'lapiz', 'Editar')}${it.ref && opcion('refrescar', 'recarga', 'Actualizar datos')}${urlSegura(it.enlace) && opcion('web', 'enlace', 'Ver en la web de origen')}${opcion('borrar', 'basura', 'Eliminar', { mal: true })}`, (v) => {
      if (v === 'editar') { E = null; location.hash = `#/editar/${it.id}`; }
      if (v === 'web') window.open(it.enlace, '_blank', 'noopener');
      if (v === 'refrescar') { aviso('Actualizando…'); refrescar(it).then((ok) => aviso(ok ? 'Datos actualizados' : 'No se pudo actualizar')); }
      if (v === 'borrar') { setTimeout(() => preguntar(`¿Eliminar «${it.titulo}»?`, 'Se borran también tu progreso, tu nota y tus notas.', 'Eliminar', async () => { await D.borrar(it.id); aviso('Eliminado'); acciones.atras(); }), 0); }
    });
  },
  async nota(v) { actual.nota = actual.nota === +v ? 0 : +v; await D.guardar(actual); pintar(true); },
  sinopsis() { entera = entera === location.hash ? '' : location.hash; pintar(true); },
  temp(v) { const s = abiertas.get(actual?.id || 'previa'); if (!s.delete(+v)) s.add(+v); pintar(true); },
  async 'temp-todo'(v) {
    const eps = actual.eps.filter((e) => e.s === +v && D.emitido(e)), todos = eps.every((e) => actual.vistos?.[D.claveEp(e)]);
    actual.vistos ||= {};
    eps.forEach((e) => { if (todos) delete actual.vistos[D.claveEp(e)]; else actual.vistos[D.claveEp(e)] ||= D.hoy(); });
    await cerrarCambioSerie(actual);
  },
  ep: (v) => marcarEp(actual, v),
  sigue: () => siguiente(actual),
  pagina: () => hojaPagina(actual),
  mini(v) { const it = D.items.get(v); if (it.tipo === 'libro') hojaPagina(it); else siguiente(it); },
  afin() { P.orden = P.orden === 'afin' ? 'fecha' : 'afin'; P.tope = 60; pintar(true); },
  'mas-prox'() { P.tope += 60; pintar(true); },
  recargar() { cargarProximos(P.tipo, true); pintar(true); },
  chip(v, b) { if (!E.generos.delete(v)) E.generos.add(v); b.setAttribute('aria-pressed', E.generos.has(v)); },
  tema(v) { localStorage.setItem('estante-tema', v); document.documentElement.dataset.tema = v; colorBarra(); pintar(true); },
  color(v) { localStorage.setItem('estante-color', v); document.documentElement.dataset.color = v; pintar(true); },
  exportar,
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-a]');
  if (b && !hojaEl.contains(b)) acciones[b.dataset.a]?.(b.dataset.v, b);
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'qb') { B.q = t.value; clearTimeout(tBusca); tBusca = setTimeout(lanzarBusqueda, 450); }
  if (t.id === 'ql') { L.q = t.value; $('#res').innerHTML = resLista(pestana, ruta()[1]); }
  if (t.form?.id === 'form' && t.name) E.v[t.name] = t.value;
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.f) { const [o, k] = t.dataset.f.split('.'); (o === 'l' ? L : P)[k] = t.value; P.tope = 60; pintar(true); }
  if (t.id === 'foto' && t.files[0]) { try { E.portada = await reducir(t.files[0]); pintar(true); } catch { aviso('No se pudo abrir esa imagen'); } }
  if (t.id === 'copia' && t.files[0]) { await importar(t.files[0]); t.value = ''; }
});
document.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.id === 'form') return enviarForm(e.target);
  if (e.target.id === 'claves') {
    F.claves.tmdb = e.target.tmdb.value; F.claves.google = e.target.google.value;
    P.datos = {}; B.res = null; B.tipo = '';
    const mal = [];
    if (F.claves.tmdb) await F.probarTmdb().catch(() => mal.push('TMDB'));
    if (F.claves.google) await F.probarGoogle().catch(() => mal.push('Google Books'));
    return aviso(mal.length ? `No funciona la clave de ${mal.join(' ni la de ')}` : F.claves.tmdb || F.claves.google ? 'Las claves funcionan' : 'Sin claves: se usan las bases abiertas');
  }
  clearTimeout(tBusca); lanzarBusqueda(); document.activeElement.blur();
});
const oscuro = matchMedia('(prefers-color-scheme: dark)');
function colorBarra() { const t = document.documentElement.dataset.tema; $('meta[name=theme-color]').content = t === 'oscuro' || (t === 'auto' && oscuro.matches) ? '#000000' : '#ffffff'; }
oscuro.addEventListener('change', colorBarra);

// ---------- arranque ----------
let primera = '';
colorBarra();
try {
  await D.abrir();
  previa = primera = location.hash;
  pintar();
} catch (e) {
  vista.innerHTML = vacio('dejado', 'No se pueden abrir tus datos', 'Safari no deja guardar en este modo. Prueba fuera de la navegación privada.');
  console.error(e);
}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
