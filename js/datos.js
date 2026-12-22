// Datos: lo que se guarda en el móvil, géneros, progreso y afinidad.

export const TIPOS = {
  serie: { ruta: 'series', titulo: 'Series', uno: 'serie', curso: 'Viendo', pendiente: 'Pendientes', hecho: 'Vistas', dejado: 'Abandonadas', fav: 'Favoritas', hechoUno: 'Vista', dejadoUno: 'Abandonada', empezar: 'Empezar a ver' },
  peli: { ruta: 'pelis', titulo: 'Películas', uno: 'película', pendiente: 'Pendientes', hecho: 'Vistas', dejado: 'Abandonadas', fav: 'Favoritas', hechoUno: 'Vista', dejadoUno: 'Abandonada' },
  libro: { ruta: 'libros', titulo: 'Libros', uno: 'libro', curso: 'Leyendo', pendiente: 'Pendientes', hecho: 'Leídos', dejado: 'Abandonados', fav: 'Favoritos', hechoUno: 'Leído', dejadoUno: 'Abandonado', empezar: 'Empezar a leer' },
};
export const estadosDe = (tipo) => (tipo === 'peli' ? ['pendiente', 'hecho', 'dejado'] : ['curso', 'pendiente', 'hecho', 'dejado']);
export const nombreEstado = (tipo, e) => {
  const t = TIPOS[tipo];
  return { curso: t.curso, pendiente: 'Pendiente', hecho: t.hechoUno, dejado: t.dejadoUno }[e];
};

export const PLATAFORMAS = ['Netflix', 'Prime Video', 'HBO Max', 'Disney+', 'Movistar Plus+', 'Apple TV+', 'Filmin', 'SkyShowtime', 'RTVE Play', 'Atresplayer', 'Crunchyroll', 'Hulu', 'Paramount+', 'Peacock', 'YouTube', 'Cines'];
const ALIAS_PLATAFORMA = [
  [/netflix/i, 'Netflix'], [/amazon|prime video/i, 'Prime Video'], [/\bhbo\b|^max$|hbo max/i, 'HBO Max'], [/disney\s?(\+|plus)/i, 'Disney+'],
  [/movistar/i, 'Movistar Plus+'], [/apple tv|apple original|apple studios/i, 'Apple TV+'], [/filmin/i, 'Filmin'], [/skyshowtime/i, 'SkyShowtime'],
  [/rtve|^la 1$|^la 2$/i, 'RTVE Play'], [/atresplayer|antena 3|atresmedia/i, 'Atresplayer'], [/crunchyroll/i, 'Crunchyroll'], [/hulu/i, 'Hulu'],
  [/paramount\s?(\+|plus)/i, 'Paramount+'], [/peacock/i, 'Peacock'], [/youtube/i, 'YouTube'],
];
export function plataforma(nombre) {
  if (!nombre) return '';
  const a = ALIAS_PLATAFORMA.find(([re]) => re.test(nombre));
  return a ? a[1] : nombre;
}
export const plataformaConocida = (nombre) => ALIAS_PLATAFORMA.find(([re]) => re.test(nombre || ''))?.[1] || '';

// Cada base de datos llama a los géneros a su manera: aquí se pasan todos a una lista común en español.
const REGLAS_GENERO = [
  ['No ficción', /non-?fiction|no ficci[oó]n/i],
  ['Ciencia ficción', /sci(ence)?[- ]?fi|science fiction|ciencia ficci[oó]n/i],
  ['Acción', /\bacci[oó]n\b|\baction\b|superh[eé]ro|martial|artes marciales/i],
  ['Aventura', /aventura|adventure/i],
  ['Animación', /animaci[oó]n|animation|animated|anime|dibujos/i],
  ['Comedia', /comedia|comedy|humor/i],
  ['Crimen', /crime|crimen|polic[ií]a|detective|noir|g[aá]ngster/i],
  ['Documental', /documental|documentary/i],
  ['Drama', /drama/i],
  ['Familia', /famil(y|ia)|children|infantil|kids/i],
  ['Fantasía', /fantas[ií]a|fantasy|magic\b|supernatural|sobrenatural/i],
  ['Historia', /histor(y|ia|ical|ico)|[eé]poca/i],
  ['Misterio', /myster|misterio|intriga/i],
  ['Música', /music|m[uú]sica/i],
  ['Romance', /romance|rom[aá]ntic|love stor|amor\b/i],
  ['Suspense', /thriller|suspens|espionage|esp[ií]as?\b/i],
  ['Terror', /terror|horror/i],
  ['Bélica', /\bwar\b|guerra|b[eé]lic/i],
  ['Western', /western|\boeste\b/i],
  ['Biografía', /biogra|biopic|memoir|memorias/i],
  ['Juvenil', /young adult|juvenil|juvenile/i],
  ['Poesía', /poe(try|s[ií]a|ms)/i],
  ['Ensayo', /ensayo|essay|philosoph|filosof/i],
  ['Cómic', /comic|c[oó]mic|graphic novel|novela gr[aá]fica|manga/i],
  ['Reality', /reality|concurso|game show/i],
  ['Deporte', /sport|deporte/i],
  ['Naturaleza', /\bnature\b|naturaleza|botan|wildlife/i],
  ['Ficción', /\bfiction\b|\bficci[oó]n\b|novela|novel\b/i],
];
export const GENEROS = REGLAS_GENERO.map(([g]) => g).sort((a, b) => a.localeCompare(b, 'es'));
export function generos(lista, max = 6) {
  const out = new Set();
  for (const texto of lista || []) for (const [g, re] of REGLAS_GENERO) if (re.test(texto)) out.add(g);
  // "Ciencia ficción" y "No ficción" no deben contar además como "Ficción" ni como "Naturaleza".
  if (out.has('No ficción')) out.delete('Ficción');
  if (out.has('Ciencia ficción') && !(lista || []).some((t) => /^(fiction|ficci[oó]n|novela)/i.test(t))) out.delete('Ficción');
  return [...out].slice(0, max);
}

// ---------- fechas ----------
export const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
export const masDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const partes = (f) => { const [a, m, d] = String(f).split('-').map(Number); return { a, m, d }; };
export function fechaTexto(f, corto) {
  if (!f) return '';
  const { a, m, d } = partes(f);
  if (!m) return String(a);
  const fecha = new Date(a, m - 1, d || 1);
  const esteAnio = a === new Date().getFullYear();
  if (!d) return fecha.toLocaleDateString('es-ES', { month: corto ? 'short' : 'long', year: 'numeric' });
  return fecha.toLocaleDateString('es-ES', corto ? { day: 'numeric', month: 'short', ...(esteAnio ? {} : { year: 'numeric' }) } : { day: 'numeric', month: 'long', year: 'numeric' });
}
// Una fecha sin día ("2027" o "2027-03") cuenta como futura si ese periodo aún no ha empezado.
export const esFutura = (f) => !!f && f > hoy().slice(0, f.length);

// ---------- guardado (IndexedDB) ----------
export const items = new Map();
let db;
const pedir = (req) => new Promise((ok, mal) => { req.onsuccess = () => ok(req.result); req.onerror = () => mal(req.error); });
const almacen = (nombre, modo) => db.transaction(nombre, modo).objectStore(nombre);

export async function abrir() {
  const req = indexedDB.open('estante', 1);
  req.onupgradeneeded = () => { req.result.createObjectStore('items', { keyPath: 'id' }); req.result.createObjectStore('cache'); };
  db = await pedir(req);
  for (const it of await pedir(almacen('items', 'readonly').getAll())) items.set(it.id, it);
  navigator.storage?.persist?.().catch(() => {});
}
export async function guardar(it) {
  it.tocado = Date.now();
  await pedir(almacen('items', 'readwrite').put(it));
  items.set(it.id, it);
  return it;
}
export async function borrar(id) { await pedir(almacen('items', 'readwrite').delete(id)); items.delete(id); }
export async function reemplazar(lista) {
  await new Promise((ok, mal) => {
    const tx = db.transaction('items', 'readwrite');
    const s = tx.objectStore('items');
    s.clear();
    lista.forEach((it) => s.put(it));
    tx.oncomplete = ok; tx.onerror = tx.onabort = () => mal(tx.error);
  });
  items.clear();
  lista.forEach((it) => items.set(it.id, it));
}
export const leerCache = (k) => pedir(almacen('cache', 'readonly').get(k));
export const ponerCache = (k, v) => pedir(almacen('cache', 'readwrite').put(v, k));

export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const llana = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export const anioDe = (it) => (it.fecha || '').slice(0, 4);
export function buscarGuardado(x) {
  for (const it of items.values()) {
    if (it.tipo !== x.tipo) continue;
    if (x.ref && it.ref && x.ref.src === it.ref.src && String(x.ref.id) === String(it.ref.id)) return it;
    if (anioDe(it) === anioDe(x) && anioDe(x) && [it.titulo, it.original].filter(Boolean).some((t) => [x.titulo, x.original].filter(Boolean).some((u) => llana(t) === llana(u)))) return it;
  }
  return null;
}
export const lista = (tipo, filtro) => [...items.values()].filter((it) => it.tipo === tipo && (filtro === 'todo' || (filtro === 'fav' ? it.fav : it.estado === filtro)));

// ---------- progreso ----------
export const claveEp = (e) => `${e.s}x${e.n}`;
export const emitido = (e) => !e.d || e.d <= hoy();
export function siguienteEp(it) { return (it.eps || []).find((e) => !it.vistos?.[claveEp(e)]) || null; }
export function progreso(it) {
  if (it.tipo === 'serie') {
    if (it.eps?.length) {
      const vistos = it.eps.filter((e) => it.vistos?.[claveEp(e)]).length;
      return { hecho: vistos, total: it.eps.length, texto: `${vistos} de ${it.eps.length} capítulos` };
    }
    const v = it.visto || 0;
    return { hecho: v, total: +it.capitulos || 0, texto: it.capitulos ? `${v} de ${it.capitulos} capítulos` : `${v} ${v === 1 ? 'capítulo' : 'capítulos'}` };
  }
  if (it.tipo === 'libro') {
    const p = it.pagina || 0;
    return { hecho: p, total: +it.paginas || 0, texto: it.paginas ? `Página ${p} de ${it.paginas}` : `Página ${p}` };
  }
  return { hecho: it.estado === 'hecho' ? 1 : 0, total: 1, texto: '' };
}
export function ponerEstado(it, estado) {
  const antes = it.estado;
  it.estado = estado;
  if (estado === 'curso' && !it.inicio) it.inicio = hoy();
  if (estado === 'hecho' && antes !== 'hecho') {
    it.fin = hoy();
    if (it.tipo === 'libro' && it.paginas) it.pagina = +it.paginas;
    if (it.tipo === 'serie') {
      if (it.eps?.length) { it.vistos ||= {}; it.eps.filter(emitido).forEach((e) => { it.vistos[claveEp(e)] ||= hoy(); }); } else if (it.capitulos) it.visto = +it.capitulos;
    }
  }
  if (estado !== 'hecho') it.fin = '';
}
// Tras marcar un capítulo: pasa sola a "Viendo" y, si la serie terminó y no queda nada, a "Vista".
export function revisarSerie(it) {
  const { hecho, total } = progreso(it);
  const acabada = total > 0 && hecho >= total && it.emision !== 'En emisión';
  if (acabada && it.estado !== 'hecho') { ponerEstado(it, 'hecho'); return 'hecho'; }
  if (!acabada && hecho > 0 && it.estado !== 'curso') ponerEstado(it, 'curso');
  return it.estado;
}

// ---------- afinidad ----------
export function perfil() {
  const g = {}, p = {}, pl = {};
  let n = 0;
  for (const it of items.values()) {
    if (it.estado === 'pendiente' && !it.fav) continue;
    let w = it.estado === 'dejado' ? -1 : 1;
    if (it.fav) w += 1.5;
    if (it.nota) w += (it.nota - 3) * 0.6;
    n++;
    for (const x of it.generos || []) g[x] = (g[x] || 0) + w;
    for (const x of personas(it)) p[x] = (p[x] || 0) + w;
    if (it.plataforma) pl[it.plataforma] = (pl[it.plataforma] || 0) + w;
  }
  const max = (o) => Math.max(0, ...Object.values(o));
  // Los géneros que lleva casi todo (Drama, Comedia, Ficción) dicen poco del gusto y pesan la mitad.
  for (const x of ['Drama', 'Comedia', 'Ficción']) if (g[x]) g[x] /= 2;
  const mejores = Object.values(g).filter((v) => v > 0).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
  return { n, g, p, pl, mejores, mpl: max(pl) };
}
const personas = (it) => [...(it.reparto || []).map((r) => llana(r.n)), ...(it.autores || []).map(llana), ...(it.direccion ? it.direccion.split(',').map(llana) : [])].filter(Boolean);
export function afinidad(it, pf) {
  if (!pf.n) return null;
  const gs = it.generos || [];
  const conocida = personas(it).find((x) => pf.p[x] > 0);
  if (!gs.length && !conocida) return null;
  // Cuánto de mis tres géneros favoritos tiene (los que he abandonado restan).
  const gen = pf.mejores ? Math.max(0, Math.min(1, gs.reduce((a, x) => a + (pf.g[x] || 0), 0) / pf.mejores)) : 0;
  const plat = it.plataforma && pf.mpl > 0 ? Math.max(0, (pf.pl[it.plataforma] || 0) / pf.mpl) : 0;
  return Math.round(100 * Math.min(1, 0.82 * gen + 0.18 * plat + (conocida ? 0.35 : 0)));
}
