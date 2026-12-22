# Estante

App para el iPhone con todas mis series, películas y libros.

- Tres pestañas: Series, Películas y Libros. Ajustes, arriba a la derecha.
- Añadir buscando en internet (se rellenan portada, año, capítulos, páginas, reparto…) o a mano, con foto de la galería.
- Seguimiento: capítulos vistos de cada temporada y página por la que voy. La barra de abajo marca el siguiente capítulo sin abrir la ficha.
- Corazón en cada ficha para Favoritos, nota de 1 a 5 y notas personales.
- Próximamente: estrenos y nuevas temporadas, por plataforma, categoría y afinidad con lo que ya he visto y leído.
- Modo claro y oscuro, seis colores, copia de seguridad en un archivo y uso sin conexión.

Los datos se guardan solo en el móvil, no en este repositorio.

Uso: abrir la web de GitHub Pages en Safari → Compartir → Añadir a pantalla de inicio.

## Bases de datos

Sin clave: TVmaze (series), Wikidata y Wikipedia (películas) y Open Library (libros). Con claves gratuitas opcionales, que se ponen en Ajustes: TMDB y Google Books.

## Código

Sin compilación: `js/datos.js` (guardado, géneros, progreso, afinidad), `js/fuentes.js` (bases de datos), `js/app.js` (pantallas). Subir `VERSION` en `sw.js` en cada cambio.
