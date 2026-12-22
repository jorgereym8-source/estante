// Fuentes de internet.
// Sin clave: TVmaze (series), Wikidata + Wikipedia (películas) y Open Library (libros).
// Con claves gratuitas opcionales: TMDB (series y películas en español) y Google Books (libros).
import { generos, plataforma, plataformaConocida, hoy, masDias, esFutura, llana, leerCache, ponerCache, items } from './datos.js';

export const claves = {
  get tmdb() { return localStorage.getItem('estante-tmdb') || ''; },
  set tmdb(v) { localStorage.setItem('estante-tmdb', v.trim()); },
  get google() { return localStorage.getItem('estante-google') || ''; },
  set google(v) { localStorage.setItem('estante-google', v.trim()); },
};

const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
// Si una base pide ir más despacio (429), se espera lo que diga y se reintenta un par de veces.
async function json(url, opciones = {}, intento = 0) {
  try { return await jsonUna(url, opciones); } catch (e) {
    // Los fallos pasajeros llegan a veces sin permiso de lectura y el navegador los da como "Failed to fetch".
    const pasajero = e.status === 429 || (e instanceof TypeError && navigator.onLine);
    if (!pasajero || intento >= (opciones.reintentos ?? 2) || /googleapis/.test(url)) throw e;
    await pausa(Math.min(10, e.retraso || 2 * (intento + 1)) * 1000);
    return json(url, opciones, intento + 1);
  }
}
async function jsonUna(url, opciones) {
  const corte = new AbortController();
  const t = setTimeout(() => corte.abort(), opciones.espera || 15000);
  try {
    const r = await fetch(url, { headers: opciones.headers, signal: corte.signal });
    if (!r.ok) { const e = new Error(`HTTP ${r.status}`); e.status = r.status; e.retraso = +r.headers.get('retry-after') || 0; throw e; }
    return await r.json();
  } finally { clearTimeout(t); }
}
const q = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')).toString();
const sinHtml = (s) => { if (!s) return ''; const d = new DOMParser().parseFromString(s, 'text/html'); return d.body.textContent.trim(); };
const https = (u) => (u || '').replace(/^http:/, 'https:');
async function porTandas(lista, n, fn) {
  const out = [];
  for (let i = 0; i < lista.length; i += n) out.push(...await Promise.all(lista.slice(i, i + n).map((x) => fn(x).catch(() => null))));
  return out;
}
const idiomaTexto = (c) => { try { return c && c !== 'xx' ? new Intl.DisplayNames('es', { type: 'language' }).of(c) : ''; } catch { return c || ''; } };
const paisTexto = (c) => { try { return c ? new Intl.DisplayNames('es', { type: 'region' }).of(c) : ''; } catch { return c || ''; } };

// ================= TMDB =================
const IMG = 'https://image.tmdb.org/t/p/';
function tmdb(ruta, params = {}) {
  const k = claves.tmdb;
  const token = k.length > 60;
  return json(`https://api.themoviedb.org/3/${ruta}?${q({ language: 'es-ES', ...params, ...(token ? {} : { api_key: k }) })}`, { headers: token ? { Authorization: `Bearer ${k}` } : undefined });
}
export const probarTmdb = () => tmdb('configuration');
const GEN_TMDB = { 28: 'Acción', 12: 'Aventura', 16: 'Animación', 35: 'Comedia', 80: 'Crimen', 99: 'Documental', 18: 'Drama', 10751: 'Familia', 14: 'Fantasía', 36: 'Historia', 27: 'Terror', 10402: 'Música', 9648: 'Misterio', 10749: 'Romance', 878: 'Ciencia ficción', 53: 'Suspense', 10752: 'Bélica', 37: 'Western', 10759: ['Acción', 'Aventura'], 10762: 'Familia', 10764: 'Reality', 10765: ['Ciencia ficción', 'Fantasía'], 10768: 'Bélica' };
const genTmdb = (ids) => [...new Set((ids || []).flatMap((i) => GEN_TMDB[i] || []))];
const deTmdb = (r, tipo) => ({
  tipo, ref: { src: 'tmdb', id: r.id },
  titulo: r.title || r.name, original: r.original_title || r.original_name,
  fecha: r.release_date || r.first_air_date || '',
  generos: genTmdb(r.genre_ids || r.genres?.map((g) => g.id)),
  sinopsis: r.overview || '', portada: r.poster_path ? `${IMG}w500${r.poster_path}` : '',
  idioma: idiomaTexto(r.original_language), popularidad: r.popularity || 0,
});
async function detalleTmdb(id, tipo) {
  if (tipo === 'peli') {
    const r = await tmdb(`movie/${id}`, { append_to_response: 'credits,watch/providers,release_dates' });
    const it = deTmdb(r, tipo);
    const es = r.release_dates?.results?.find((x) => x.iso_3166_1 === 'ES')?.release_dates || [];
    const enCines = es.filter((x) => x.type === 2 || x.type === 3).map((x) => x.release_date.slice(0, 10)).sort()[0];
    if (enCines) it.fecha = enCines;
    const ver = r['watch/providers']?.results?.ES?.flatrate?.[0]?.provider_name;
    it.plataforma = plataforma(ver) || (r.production_companies || []).map((c) => plataformaConocida(c.name)).find(Boolean) || (enCines && esFutura(it.fecha) ? 'Cines' : '');
    it.duracion = r.runtime || '';
    it.pais = (r.production_countries || []).map((p) => paisTexto(p.iso_3166_1)).slice(0, 2).join(', ');
    it.direccion = (r.credits?.crew || []).filter((c) => c.job === 'Director').map((c) => c.name).join(', ');
    it.reparto = repartoTmdb(r.credits?.cast);
    it.saga = r.belongs_to_collection?.name || '';
    it.enlace = `https://www.themoviedb.org/movie/${id}`;
    return it;
  }
  const r = await tmdb(`tv/${id}`, { append_to_response: 'aggregate_credits,watch/providers' });
  const it = deTmdb(r, tipo);
  const nums = (r.seasons || []).map((s) => s.season_number).filter((n) => n > 0);
  it.temporadas = r.number_of_seasons || nums.length || '';
  it.capitulos = r.number_of_episodes || '';
  it.plataforma = plataforma(r['watch/providers']?.results?.ES?.flatrate?.[0]?.provider_name || r.networks?.[0]?.name);
  it.emision = /Ended|Canceled/.test(r.status) ? 'Terminada' : 'En emisión';
  it.pais = (r.origin_country || []).map(paisTexto).join(', ');
  it.direccion = (r.created_by || []).map((c) => c.name).join(', ');
  it.reparto = repartoTmdb(r.aggregate_credits?.cast);
  it.enlace = `https://www.themoviedb.org/tv/${id}`;
  it.eps = [];
  for (let i = 0; i < nums.length; i += 20) { // TMDB admite 20 temporadas por petición
    const t = nums.slice(i, i + 20);
    const s = await tmdb(`tv/${id}`, { append_to_response: t.map((n) => `season/${n}`).join(',') });
    for (const n of t) for (const e of s[`season/${n}`]?.episodes || []) it.eps.push({ s: n, n: e.episode_number, t: e.name, d: e.air_date || '', m: e.runtime || 0 });
  }
  it.duracion = r.episode_run_time?.[0] || media(it.eps);
  return it;
}
const repartoTmdb = (c) => (c || []).slice(0, 14).map((x) => ({ n: x.name, p: x.character || x.roles?.[0]?.character || '', f: x.profile_path ? `${IMG}w185${x.profile_path}` : '' }));
const media = (eps) => { const m = eps.map((e) => e.m).filter(Boolean); return m.length ? Math.round(m.reduce((a, b) => a + b, 0) / m.length) : ''; };

// ================= TVmaze =================
const TVM = 'https://api.tvmaze.com/';
const GEN_TIPO = { Documentary: ['Documentary'], Animation: ['Animation'], Reality: ['Reality'], 'Game Show': ['Reality'], Sports: ['Sports'] };
const IDIOMAS = { English: 'inglés', Spanish: 'español', Japanese: 'japonés', Korean: 'coreano', French: 'francés', German: 'alemán', Italian: 'italiano', Portuguese: 'portugués', Danish: 'danés', Swedish: 'sueco', Norwegian: 'noruego', Turkish: 'turco', Chinese: 'chino', Polish: 'polaco', Dutch: 'neerlandés', Catalan: 'catalán', Hindi: 'hindi' };
const deTvmaze = (r) => ({
  tipo: 'serie', ref: { src: 'tvmaze', id: r.id },
  titulo: r.name, original: r.name, fecha: r.premiered || '',
  generos: generos([...(r.genres || []), ...(GEN_TIPO[r.type] || [])]),
  plataforma: plataforma(r.webChannel?.name || r.network?.name),
  pais: paisTexto(r.network?.country?.code || r.webChannel?.country?.code),
  idioma: IDIOMAS[r.language] || r.language || '',
  duracion: r.averageRuntime || r.runtime || '',
  emision: r.status === 'Ended' ? 'Terminada' : 'En emisión',
  sinopsis: sinHtml(r.summary), portada: https(r.image?.original || r.image?.medium), mini: https(r.image?.medium),
  popularidad: r.weight || 0, imdb: r.externals?.imdb || '', enlace: r.url,
});
async function detalleTvmaze(id) {
  const r = await json(`${TVM}shows/${id}?embed[]=episodes&embed[]=cast&embed[]=crew`);
  const it = deTvmaze(r);
  const x = r._embedded || {};
  it.eps = (x.episodes || []).filter((e) => e.number).map((e) => ({ s: e.season, n: e.number, t: e.name, d: e.airdate || '', m: e.runtime || 0 }));
  it.temporadas = new Set(it.eps.map((e) => e.s)).size || '';
  it.capitulos = it.eps.length || '';
  const vistos = new Set();
  it.reparto = (x.cast || []).filter((c) => !vistos.has(c.person.id) && vistos.add(c.person.id)).slice(0, 14).map((c) => ({ n: c.person.name, p: c.character?.name || '', f: https(c.person.image?.medium) }));
  it.direccion = [...new Set((x.crew || []).filter((c) => c.type === 'Creator').map((c) => c.person.name))].join(', ');
  // TVmaze está en inglés: el título y la sinopsis en español se buscan en Wikipedia.
  if (it.imdb) {
    const enEspanol = (async () => {
      const [wd] = await entidades((await buscarWd(`haswbstatement:P345=${it.imdb}`, 1)));
      if (wd) {
        const sinopsis = await resumenEs(wd).catch(() => '');
        return { titulo: wd.labels?.es?.value || it.titulo, sinopsis: sinopsis || it.sinopsis };
      }
      return {};
    })();
    // Si Wikipedia tarda, la ficha sale en inglés y se vuelve a intentar otro día.
    Object.assign(it, await Promise.race([enEspanol, pausa(7000).then(() => ({ incompleta: true }))]).catch(() => ({ incompleta: true })));
  }
  return it;
}

// ================= Wikidata y Wikipedia =================
const WD = 'https://www.wikidata.org/w/api.php?';
const PELI = 'haswbstatement:P31=Q11424|P31=Q24862|P31=Q202866|P31=Q506240|P31=Q29168811';
async function buscarWd(texto, n = 15) {
  const r = await json(WD + q({ action: 'query', list: 'search', srsearch: texto, srlimit: n, format: 'json', origin: '*' }));
  return (r.query?.search || []).map((x) => x.title);
}
async function entidades(ids, props = 'labels|claims|sitelinks') {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const r = await json(WD + q({ action: 'wbgetentities', ids: ids.slice(i, i + 50).join('|'), props, languages: 'es|en|mul', sitefilter: 'eswiki|enwiki', format: 'json', origin: '*' }), { reintentos: 1 });
    for (const id of ids.slice(i, i + 50)) if (r.entities?.[id] && !('missing' in r.entities[id])) out.push(r.entities[id]);
  }
  return out;
}
const vals = (e, p) => (e.claims?.[p] || []).filter((c) => c.rank !== 'deprecated').map((c) => c.mainsnak?.datavalue?.value).filter(Boolean);
const etiqueta = (e) => e?.labels?.es?.value || e?.labels?.mul?.value || e?.labels?.en?.value || '';
const fechasWd = (e) => vals(e, 'P577').map((v) => {
  const m = /^\+(\d{4})-(\d\d)-(\d\d)/.exec(v.time);
  return m && (v.precision >= 11 ? `${m[1]}-${m[2]}-${m[3]}` : v.precision === 10 ? `${m[1]}-${m[2]}` : m[1]);
}).filter(Boolean).sort();
const paginaWiki = (idioma, titulo) => json(`https://${idioma}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titulo.replace(/ /g, '_'))}`);
const resumenEs = async (e) => (e.sitelinks?.eswiki ? (await paginaWiki('es', e.sitelinks.eswiki.title)).extract || '' : '');
const cartelDe = async (titulo) => (await paginaWiki('en', titulo)).thumbnail?.source || '';
async function carteles(titulos) {
  const por = {};
  const tandas = [];
  for (let i = 0; i < titulos.length; i += 50) tandas.push(titulos.slice(i, i + 50));
  for (const t of tandas) {
    const r = await json('https://en.wikipedia.org/w/api.php?' + q({ action: 'query', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: 500, pilimit: 50, pilicense: 'any', titles: t.join('|'), format: 'json', formatversion: 2, origin: '*' }), { reintentos: 1 }).catch(() => null);
    // Si la consulta conjunta falla, al menos los primeros se piden de uno en uno.
    if (!r) await porTandas(t.slice(0, 10), 5, async (x) => { por[x] = await cartelDe(x); });
    for (const p of r?.query?.pages || []) if (p.thumbnail) por[p.title] = p.thumbnail.source;
  }
  return por;
}
const sparql = async (consulta, espera = 30000) => (await json(`https://query.wikidata.org/sparql?${q({ query: consulta, format: 'json' })}`, { espera })).results.bindings;
// Primero se eligen las películas (`cuales` define ?f y ?s) y luego se piden sus datos, una fila por dato.
async function sparqlPelis(cuales, esperaCarteles = 6000) {
  const elegidas = new Map((await sparql(cuales)).map((b) => [b.f.value.split('/').pop(), +b.s.value]));
  if (!elegidas.size) return [];
  const dato = (prop, k) => `UNION { ?f wdt:${prop} ?x . BIND("${k}" AS ?k) }`;
  const consulta = `SELECT ?f ?k ?v ?pr ?xLabel WHERE { VALUES ?f { ${[...elegidas.keys()].map((id) => `wd:${id}`).join(' ')} }
    { ?f rdfs:label ?v . FILTER(LANG(?v) IN ("es", "en", "mul")) BIND(CONCAT("t-", LANG(?v)) AS ?k) }
    UNION { ?f wdt:P1476 ?v . BIND("original" AS ?k) } UNION { ?f wdt:P2047 ?v . BIND("min" AS ?k) }
    UNION { ?f p:P577/psv:P577 [ wikibase:timeValue ?v ; wikibase:timePrecision ?pr ] . BIND("fecha" AS ?k) }
    UNION { ?v schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> . BIND("wen" AS ?k) } UNION { ?v schema:about ?f ; schema:isPartOf <https://es.wikipedia.org/> . BIND("wes" AS ?k) }
    ${dato('P136', 'gen')} ${dato('P57', 'dir')} ${dato('P161', 'act')} ${dato('P750', 'dis')} ${dato('P272', 'pro')}
    SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". } }`;
  const por = new Map([...elegidas].map(([id, s]) => [id, { id, s }]));
  for (const b of await sparql(consulta, 45000)) {
    const id = b.f.value.split('/').pop();
    const o = por.get(id), k = b.k.value;
    let v = b.xLabel && !b.v ? b.xLabel.value : b.v?.value;
    if (!v || (b.xLabel && !b.v && /^Q\d+$/.test(v))) continue;
    if (k === 'fecha') v = v.slice(0, +b.pr.value >= 11 ? 10 : +b.pr.value === 10 ? 7 : 4);
    (o[k] ||= new Set()).add(v);
  }
  const uno = (o, k) => (o[k] ? [...o[k]][0] : '');
  const titulo = (u) => (u ? decodeURIComponent(u.split('/wiki/')[1]).replace(/_/g, ' ') : '');
  const pelis = [...por.values()];
  // Los carteles no deben retrasar los resultados: si tardan, se verán al abrir o añadir la película.
  const img = await Promise.race([carteles(pelis.map((o) => titulo(uno(o, 'wen'))).filter(Boolean)), pausa(esperaCarteles).then(() => ({}))]);
  return pelis.map((o) => {
    const fecha = [...(o.fecha || [])].sort()[0] || '';
    return {
      tipo: 'peli', ref: { src: 'wd', id: o.id }, titulo: uno(o, 't-es') || uno(o, 't-mul') || uno(o, 't-en'), original: uno(o, 'original') || uno(o, 't-en'), fecha,
      generos: generos([...(o.gen || [])]), direccion: [...(o.dir || [])].slice(0, 3).join(', '),
      plataforma: [...(o.dis || []), ...(o.pro || [])].map(plataformaConocida).find(Boolean) || '',
      duracion: Math.round(+uno(o, 'min')) || '', reparto: [...(o.act || [])].slice(0, 14).map((n) => ({ n, p: '', f: '' })),
      portada: img[titulo(uno(o, 'wen'))] || '', popularidad: o.s, sinopsis: '', enlace: uno(o, 'wes') || `https://www.wikidata.org/wiki/${o.id}`,
    };
  }).filter((x) => x.titulo);
}
const buscarPelis = (texto) => sparqlPelis(`SELECT ?f ?s WHERE { SERVICE wikibase:mwapi { bd:serviceParam wikibase:api "Search" ; wikibase:endpoint "www.wikidata.org" ; mwapi:srsearch ${JSON.stringify(`${texto.replace(/["\\]/g, ' ')} ${PELI}`)} ; mwapi:srlimit "20" . ?f wikibase:apiOutputItem mwapi:title . } ?f wikibase:sitelinks ?s . } LIMIT 20`);

async function pelisWd(ents) {
  const n = 14;
  const ids = new Set();
  for (const e of ents) for (const [p, max] of [['P136', 6], ['P57', 3], ['P161', n], ['P750', 4], ['P272', 4], ['P495', 2], ['P364', 1]]) vals(e, p).slice(0, max).forEach((v) => v.id && ids.add(v.id));
  const [rel, img] = await Promise.all([entidades([...ids], 'labels|claims'), carteles(ents.map((e) => e.sitelinks?.enwiki?.title).filter(Boolean))]);
  const por = Object.fromEntries(rel.map((e) => [e.id, e]));
  const nombres = (e, p, max = 9) => vals(e, p).slice(0, max).map((v) => etiqueta(por[v.id])).filter(Boolean);
  return ents.map((e) => {
    const min = vals(e, 'P2047')[0];
    const fecha = fechasWd(e)[0] || '';
    return {
      tipo: 'peli', ref: { src: 'wd', id: e.id }, titulo: etiqueta(e), original: vals(e, 'P1476')[0]?.text || e.labels?.en?.value || '', fecha,
      generos: generos(nombres(e, 'P136', 6)), direccion: nombres(e, 'P57', 3).join(', '),
      plataforma: [...nombres(e, 'P750', 4), ...nombres(e, 'P272', 4)].map(plataformaConocida).find(Boolean) || '',
      duracion: min ? Math.round(+min.amount * (/Q25235$/.test(min.unit) ? 60 : 1)) : '',
      pais: nombres(e, 'P495', 2).join(', '), idioma: nombres(e, 'P364', 1).join(', ').replace(/^idioma /, ''),
      reparto: vals(e, 'P161').slice(0, n).map((v) => ({ n: etiqueta(por[v.id]), p: '', f: fotoWd(por[v.id]) })).filter((r) => r.n),
      portada: img[e.sitelinks?.enwiki?.title] || '', popularidad: Object.keys(e.sitelinks || {}).length,
      enlace: e.sitelinks?.eswiki ? `https://es.wikipedia.org/wiki/${encodeURIComponent(e.sitelinks.eswiki.title.replace(/ /g, '_'))}` : `https://www.wikidata.org/wiki/${e.id}`,
      sinopsis: '',
    };
  }).filter((x) => x.titulo);
}
const fotoWd = (e) => { const f = e && vals(e, 'P18')[0]; return f ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=200` : ''; };
async function detalleWd(id) {
  try {
    const ents = await entidades([id]);
    const [it] = await pelisWd(ents);
    if (it) return { ...it, sinopsis: await resumenEs(ents[0]).catch(() => '') };
  } catch { /* se prueba con la otra consulta */ }
  const [it] = await sparqlPelis(`SELECT ?f ?s WHERE { VALUES ?f { wd:${id} } ?f wikibase:sitelinks ?s . }`);
  if (!it) throw new Error('No encontrada');
  const wiki = /es\.wikipedia\.org\/wiki\/(.+)$/.exec(it.enlace);
  if (wiki) it.sinopsis = await paginaWiki('es', decodeURIComponent(wiki[1])).then((r) => r.extract || '', () => '');
  return it;
}

// ================= Open Library y Google Books =================
const OL = 'https://openlibrary.org/';
const CAMPOS_OL = 'key,title,publish_date,author_name,first_publish_year,cover_i,number_of_pages_median,subject,publisher,isbn,editions,editions.title,editions.language,editions.cover_i,editions.publish_date,editions.publisher,editions.isbn';
function deOl(d) {
  const ed = d.editions?.docs?.[0];
  const es = ed?.language?.includes('spa') ? ed : null;
  const cov = es?.cover_i > 0 ? es.cover_i : d.cover_i;
  return {
    tipo: 'libro', ref: { src: 'ol', id: d.key.replace('/works/', '') }, titulo: es?.title || d.title, original: d.title,
    autores: d.author_name || [], fecha: d.first_publish_year ? String(d.first_publish_year) : '', paginas: d.number_of_pages_median || '',
    generos: generos((d.subject || []).slice(0, 40), 5), editorial: (es?.publisher || d.publisher || [])[0] || '', isbn: (es?.isbn || d.isbn || [])[0] || '',
    portada: cov ? `https://covers.openlibrary.org/b/id/${cov}-L.jpg` : '', mini: cov ? `https://covers.openlibrary.org/b/id/${cov}-M.jpg` : '',
    sinopsis: '', enlace: OL + d.key.slice(1),
  };
}
// Open Library escribe las fechas de muchas formas. Lo dudoso (02/03/2027) se queda en el año.
const MESES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export function fechaOl(s) {
  s = String(s).replace(/[^\x20-\x7e]/g, '').trim();
  const anio = /\b(19|20)\d\d\b/.exec(s)?.[0];
  if (!anio) return '';
  if (/^\d{4}-\d\d(-\d\d)?$/.test(s)) return s;
  const mes = MESES.indexOf((/[a-z]{3,}/i.exec(s)?.[0] || '').slice(0, 3).toLowerCase()) + 1;
  const dos = (n) => String(n).padStart(2, '0');
  if (mes) { const d = /\b(\d{1,2})\b/.exec(s)?.[1]; return `${anio}-${dos(mes)}${d ? `-${dos(d)}` : ''}`; }
  const m = /^(\d{1,2})[/.](\d{1,2})[/.]\d{4}$/.exec(s);
  if (m && +m[1] > 12 && +m[2] <= 12) return `${anio}-${dos(m[2])}-${dos(m[1])}`;
  if (m && +m[2] > 12 && +m[1] <= 12) return `${anio}-${dos(m[1])}-${dos(m[2])}`;
  return anio;
}
const buscarOl = async (texto, n = 20, extra = {}) => ((await json(`${OL}search.json?${q({ q: texto, fields: CAMPOS_OL, lang: 'es', limit: n, ...extra })}`, { espera: 25000 })).docs || []).map(deOl);
async function detalleOl(id) {
  const [lista, obra] = await Promise.all([buscarOl(`key:/works/${id}`, 1), json(`${OL}works/${id}.json`).catch(() => ({}))]);
  if (!lista[0]) throw new Error('No encontrado');
  const d = obra.description;
  return { ...lista[0], sinopsis: (typeof d === 'string' ? d : d?.value || '').split(/\n-{3,}|\(\[source/)[0].trim() };
}
const google = (ruta, p = {}) => json(`https://www.googleapis.com/books/v1/${ruta}?${q({ ...p, key: claves.google })}`);
export const probarGoogle = () => google('volumes', { q: 'quijote', maxResults: 1 });
function deGoogle(v) {
  const i = v.volumeInfo || {};
  const img = https(i.imageLinks?.thumbnail).replace('&edge=curl', '');
  return {
    tipo: 'libro', ref: { src: 'gb', id: v.id }, titulo: i.title + (i.subtitle && i.subtitle.length < 40 ? `: ${i.subtitle}` : ''), original: '', autores: i.authors || [],
    fecha: i.publishedDate || '', paginas: i.pageCount || '', generos: generos(i.categories), editorial: i.publisher || '',
    isbn: (i.industryIdentifiers || []).find((x) => x.type === 'ISBN_13')?.identifier || '', idioma: idiomaTexto(i.language),
    portada: img, sinopsis: sinHtml(i.description), enlace: https(i.infoLink),
  };
}
const buscarGoogle = async (texto, p = {}) => ((await google('volumes', { q: texto, maxResults: 20, printType: 'books', ...p })).items || []).map(deGoogle);

// ================= Lo que usa la app =================
export async function buscar(tipo, texto) {
  if (tipo === 'libro') {
    if (claves.google) { try { const r = await buscarGoogle(texto); if (r.length) return r; } catch { /* sigue con Open Library */ } }
    return buscarOl(texto);
  }
  if (claves.tmdb) return ((await tmdb(`search/${tipo === 'peli' ? 'movie' : 'tv'}`, { query: texto })).results || []).map((r) => deTmdb(r, tipo));
  if (tipo === 'peli') {
    const t = llana(texto);
    const puntos = (x) => { const ts = [llana(x.titulo), llana(x.original)]; return (ts.includes(t) ? 100 : ts.some((y) => y.startsWith(t)) ? 50 : 0) + x.popularidad; };
    return (await buscarPelis(texto)).sort((a, b) => puntos(b) - puntos(a));
  }
  // Series: TVmaze y, para encontrar títulos en español, Wikidata (P8600 es el número de la serie en TVmaze).
  const [a, b] = await Promise.allSettled([
    json(`${TVM}search/shows?${q({ q: texto })}`).then((r) => r.map((x) => deTvmaze(x.show))),
    Promise.race([pausa(4000).then(() => []), buscarWd(`${texto} haswbstatement:P8600`, 4).then(entidades).then((es) => porTandas(es, 4, async (e) => ({ ...deTvmaze(await json(`${TVM}shows/${vals(e, 'P8600')[0]}`)), titulo: etiqueta(e) })))]),
  ]);
  if (a.status === 'rejected' && b.status === 'rejected') throw a.reason;
  const out = new Map();
  const t = llana(texto);
  const wd = (b.value || []).filter(Boolean);
  for (const x of [...wd.filter((x) => llana(x.titulo).startsWith(t)), ...(a.value || []), ...wd]) if (!out.has(x.ref.id)) out.set(x.ref.id, x);
  return [...out.values()];
}
export function detalle({ src, id }, tipo) {
  if (src === 'tmdb') return claves.tmdb ? detalleTmdb(id, tipo) : Promise.reject(new Error('Falta la clave de TMDB'));
  if (src === 'tvmaze') return detalleTvmaze(id);
  if (src === 'wd') return detalleWd(id);
  if (src === 'ol') return detalleOl(id);
  if (src === 'gb') return google(`volumes/${id}`).then(deGoogle);
  return Promise.reject(new Error('Fuente desconocida'));
}

// ---------- Próximamente ----------
async function proxTvmaze() {
  // Todos los capítulos futuros que conoce TVmaze (varios MB): se queda solo con los estrenos de temporada.
  const eps = await json(`${TVM}schedule/full`, { espera: 60000 });
  const por = new Map();
  for (const e of eps) {
    const s = e._embedded?.show;
    if (!s || e.number !== 1 || !e.airdate || e.airdate <= hoy() || /News|Talk Show|Sports|Variety/.test(s.type)) continue;
    const ya = por.get(s.id);
    if (!ya || e.airdate < ya.sale) por.set(s.id, { ...deTvmaze(s), sale: e.airdate, extra: e.season > 1 && e.season < 1900 ? `Temporada ${e.season}` : e.season === 1 ? 'Serie nueva' : 'Nueva temporada' });
  }
  return [...por.values()].sort((a, b) => b.popularidad - a.popularidad).slice(0, 180);
}
async function proxTmdb(tipo) {
  const peli = tipo === 'peli';
  const p = peli
    ? { region: 'ES', 'release_date.gte': masDias(1), 'release_date.lte': masDias(300), with_release_type: '3|2|4|6', sort_by: 'popularity.desc' }
    : { 'first_air_date.gte': masDias(1), 'first_air_date.lte': masDias(300), sort_by: 'popularity.desc' };
  const pags = await Promise.all([1, 2, 3, 4].map((page) => tmdb(`discover/${peli ? 'movie' : 'tv'}`, { ...p, page })));
  const base = pags.flatMap((r) => r.results || []);
  // La plataforma y el reparto solo vienen en la ficha de cada una.
  const fichas = await porTandas(base, 10, (r) => (peli ? detalleTmdb(r.id, tipo) : tmdb(`tv/${r.id}`, { append_to_response: 'aggregate_credits' }).then((d) => ({ ...deTmdb(d, tipo), plataforma: plataforma(d.networks?.[0]?.name), reparto: repartoTmdb(d.aggregate_credits?.cast), direccion: (d.created_by || []).map((c) => c.name).join(', ') }))));
  return base.map((r, i) => fichas[i] || deTmdb(r, tipo)).map((x) => ({ ...x, sale: x.fecha, extra: peli ? '' : 'Serie nueva' })).filter((x) => esFutura(x.sale));
}
async function proxWd() {
  const pelis = await sparqlPelis(`SELECT DISTINCT ?f ?s WHERE { ?f wdt:P577 ?d . hint:Prior hint:rangeSafe true . FILTER(?d > "${hoy()}T00:00:00Z"^^xsd:dateTime && ?d < "${masDias(365)}T00:00:00Z"^^xsd:dateTime) ?f wdt:P31 wd:Q11424 ; wikibase:sitelinks ?s . } ORDER BY DESC(?s) LIMIT 150`, 40000);
  // Fuera los reestrenos: la primera fecha conocida también tiene que ser futura.
  return pelis.filter((x) => esFutura(x.fecha)).map((x) => ({ ...x, sale: x.fecha, extra: '' }));
}
async function proxLibros() {
  const anio = +hoy().slice(0, 4);
  const autores = {};
  for (const it of items.values()) if (it.tipo === 'libro' && it.estado !== 'dejado') for (const a of it.autores || []) autores[a] = (autores[a] || 0) + 1 + (it.fav ? 2 : 0);
  const mios = Object.entries(autores).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([a]) => a.replace(/"/g, ''));
  // En Open Library la fecha buena está en las ediciones; sin portada o autor suele ser una ficha a medias.
  const ol = async (consulta, n) => ((await json(`${OL}search.json?${q({ q: consulta, fields: CAMPOS_OL, lang: 'es', sort: 'new', limit: n })}`, { espera: 30000 })).docs || [])
    .filter((d) => d.cover_i && d.author_name && /[a-z]/i.test(d.title))
    .map((d) => ({ ...deOl(d), fecha: (d.publish_date || []).map(fechaOl).filter(Boolean).sort()[0] || String(d.first_publish_year || '') }));
  const pet = [
    ...mios.map((a) => () => ol(`author:"${a}" first_publish_year:[${anio} TO ${anio + 2}]`, 10)),
    () => ol(`first_publish_year:[${anio + 1} TO ${anio + 2}]`, 300),
    () => ol(`first_publish_year:${anio} language:spa`, 200),
  ];
  if (claves.google) {
    pet.push(...mios.map((a) => () => buscarGoogle(`inauthor:"${a}"`, { orderBy: 'newest' })));
    pet.push(...['fiction', 'fantasy', 'thriller', 'history', 'romance', 'biography', 'comics'].map((s) => () => buscarGoogle(`subject:${s}`, { orderBy: 'newest', langRestrict: 'es', maxResults: 40 })));
  }
  const res = await porTandas(pet, 4, (f) => f());
  if (res.every((r) => r === null)) throw new Error('Sin respuesta');
  return res.filter(Boolean).flat().filter((x) => esFutura(x.fecha)).map((x) => ({ ...x, sale: x.fecha, extra: '' }));
}
const unir = (...listas) => {
  const m = new Map();
  for (const x of listas.flat()) { const k = `${x.tipo}|${llana(x.original || x.titulo)}|${llana(x.autores?.[0])}`; if (!m.has(k)) m.set(k, x); }
  return [...m.values()];
};
const juntar = async (...ps) => {
  const r = await Promise.allSettled(ps);
  const bien = r.filter((x) => x.status === 'fulfilled');
  if (!bien.length) throw r[0].reason;
  return unir(...bien.map((x) => x.value));
};
const PROX = {
  serie: () => (claves.tmdb ? juntar(proxTmdb('serie'), proxTvmaze()) : proxTvmaze()),
  peli: () => (claves.tmdb ? proxTmdb('peli') : proxWd()),
  libro: proxLibros,
};
const enMarcha = {};
// Devuelve la lista guardada si es de hoy; si no, la pide. Sin conexión, usa la última que haya.
export function proximos(tipo, forzar) {
  return (enMarcha[tipo] ||= (async () => {
    const k = `prox-${tipo}`;
    const previa = await leerCache(k).catch(() => null);
    const firma = `${hoy()}|${!!claves.tmdb}|${!!claves.google}`;
    const vigente = (l) => l.filter((x) => esFutura(x.sale));
    if (previa && previa.firma === firma && !forzar) return { lista: vigente(previa.lista) };
    try {
      const nueva = await PROX[tipo]();
      await ponerCache(k, { firma, lista: nueva }).catch(() => {});
      return { lista: nueva };
    } catch (e) {
      return { lista: previa ? vigente(previa.lista) : [], error: e };
    }
  })().finally(() => { delete enMarcha[tipo]; }));
}
