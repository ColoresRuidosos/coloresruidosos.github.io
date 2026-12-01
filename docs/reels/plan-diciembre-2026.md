# Reels de Colores Ruidosos — plan diario de diciembre 2026

Formato visual: «motion cutout» (recortes de objetos reales sobre páginas de color plano, subtítulos palabra por palabra, etiquetas, números gigantes). Vertical 1080×1920, 20–40 s.

## Reglas de la marca que mandan sobre el prompt

- **Sin fotos de las bandas ni logos.** Solo fotos de stock de objetos (boletos, vinilos, casetes, guitarras, pulseras, credenciales de festival) y **stickers propios del equipo** (`assets/stickers/`). Principio editorial 3 de `docs/spec.md`.
- **Voz de la marca** (`pipeline/prompts/redactar.md`): cercana, frases cortas, sin clickbait ni «imperdible/épico/histórico». El título puede esconder el final sin exagerar.
- **Sin canciones de las bandas dentro del render.** Voz, efectos y una base libre. La canción de la banda se agrega desde la biblioteca de música de Instagram/TikTok al subir, si la cuenta tiene acceso.
- **Cada dato con fuente.** Los marcados ⚠️ tienen versiones distintas en las fuentes: se dicen con matiz o no se dicen.

## Series fijas (una por día de la semana)

| Día | Serie | Qué es | Llamado a la acción (siempre una pregunta concreta) | Origen de los datos |
|---|---|---|---|---|
| Lunes | **Viene a México** | 3–4 conciertos anunciados, cada uno como un boleto recortado con fecha, recinto y ciudad | «¿A cuál vas? Etiqueta a quien te debe acompañar» + «guárdalo» | Notas `relevancia: mx` del pipeline de esa semana |
| Martes | **¿De dónde salió?** | Un dato curioso: el origen de un nombre o de un disco | «¿De qué banda quieres saber el próximo martes?» | Búsqueda verificada |
| Miércoles | **México vs. España** | Duelo entre dos bandas, discos o festivales. Se vota en comentarios. Los ganadores van a la final del 30 | «Comenta 🇲🇽 o 🇪🇸» | Notas del sitio + opinión (sin datos que verificar) |
| Jueves | **La historia** | El formato fuerte del prompt: gancho, giro, prueba, remate | Pregunta ligada al remate | Búsqueda verificada, 2 fuentes por dato |
| Viernes | **Estrenos de la semana** | 4 lanzamientos, mitad escena mexicana y mitad española, como vinilos que caen | «¿Cuál pones primero?» + «guárdalo» | Notas `categoria: lanzamiento` |
| Sábado | **Solo los fans** | Quiz de 3 preguntas, la respuesta se revela al día siguiente en el comentario fijado | «Responde antes de ver los comentarios» | `docs/trivia.md` y `docs/canciones.md` (ya revisados por un fan) |
| Domingo | **El curador** | Un curador del equipo recomienda su concierto del año, con su sticker como recorte | «¿Cuál fue el tuyo?» | El curador manda 3 líneas por WhatsApp |

## Calendario

| Fecha | Día | Serie | Tema | Gancho (primera línea) |
|---|---|---|---|---|
| 1 dic | mar | — | **Producción:** spec y plantilla de Remotion | — |
| 2 dic | mié | — | **Producción:** plantilla, voz y primeros 3 videos | — |
| 3 dic | jue | La historia | **Vetusta Morla: el disco que nadie quiso firmar** | «En 2008, ninguna disquera quiso sacar el primer disco de Vetusta Morla. Así que lo sacaron ellos.» |
| 4 dic | vie | Estrenos | La Casa Azul (*Fauna y Flora Subacuática*, parte 1), Ed Maverick, Los Planetas anuncian *Amores imposibles*, La Paloma (EP entre México y Madrid) | «Cuatro estrenos y uno se grabó entre dos países.» |
| 5 dic | sáb | Solo los fans | Love of Lesbian: 3 preguntas de la trivia | «Si sacas 3 de 3, ya eres Viejo lesbiano.» |
| 6 dic | dom | El curador | Pardy: su concierto del año | — |
| 7 dic | lun | Viene a México | Lo que ya está anunciado para 2027: Los Planetas (Metropólitan, febrero), Beth Gibbons, Gang of Four (Foro Indie Rocks, marzo), Julia Wolf (marzo) | «Tu 2027 ya tiene fechas.» |
| 8 dic | mar | ¿De dónde salió? | **Caifanes** y la película *Los caifanes* (1967) ⚠️ | «Antes de ser banda, «caifán» era una palabra de la calle.» |
| 9 dic | mié | México vs. España | **Vive Latino 2027 vs. Mad Cool 2027** | «Uno en la Ciudad de México, otro en Madrid. Solo puedes ir a uno.» |
| 10 dic | jue | La historia | **Trece años de estampillas: Love of Lesbian en México** | «En marzo de 2013, Love of Lesbian tocó en el Caradura. Al día siguiente, en el Vive Latino.» |
| 11 dic | vie | Especial | **Hoy Love of Lesbian toca en el Roig Arena de Valencia**, su gran concierto antes de la pausa | «Hoy Love of Lesbian se despide en grande en Valencia.» |
| 12 dic | sáb | Solo los fans | «¿De qué disco es?» con 5 canciones | «Cinco canciones, un minuto, sin buscar en Google.» |
| 13 dic | dom | El curador | Tanelly | — |
| 14 dic | lun | Viene a México | Anuncios de esa semana (pipeline) | — |
| 15 dic | mar | ¿De dónde salió? | **Los Planetas:** *Una semana en el motor de un autobús* (1998) se grabó en Nueva York | «El mejor disco del indie español se grabó en Nueva York.» |
| 16 dic | mié | México vs. España | **NSQK vs. Carolina Durante**: dos bandas que pasaron de salas a estadios y arenas | «Uno llenó un estadio, el otro cierra gira de arenas.» |
| 17 dic | jue | La historia | **Enjambre: de Fresnillo a California y de vuelta** ⚠️ | «Dos hermanos de Fresnillo se fueron a California y allá nació Enjambre.» |
| 18 dic | vie | Estrenos | Estrenos de la semana (pipeline) | — |
| 19 dic | sáb | Solo los fans | Quiz mixto México + España | — |
| 20 dic | dom | El curador | Dany | — |
| 21 dic | lun | Viene a México | Anuncios de la semana + lo que se puede regalar (boletos) | «Si vas a regalar un boleto, que sea de estos.» |
| 22 dic | mar | ¿De dónde salió? | **Austin TV: la banda que nunca enseñó la cara** | «Durante años nadie supo cómo eran.» |
| 23 dic | mié | México vs. España | **Latin Mafia vs. Rusowsky** | «¿Quién pone el ambiente en la cena de Navidad?» |
| 24 dic | jue | Especial | **Regalos para alguien que ama el indie** (vinilo, boleto, fanzine, stickers de CR) | «No le regales una bufanda.» |
| 25 dic | vie | Especial | **Los 5 discos del año que tal vez te perdiste**, elegidos por el equipo | — |
| 26 dic | sáb | Solo los fans | **Adivina la canción por emojis** | — |
| 27 dic | dom | El curador | Pratz | — |
| 28 dic | lun | Especial | **Día de los Inocentes: ¿verdad o inocentada?** 4 datos reales del mes y 1 falso; al final se revela cuál es | «Uno de estos datos es mentira.» |
| 29 dic | mar | ¿De dónde salió? | **Ed Maverick:** nació en 2001 en Delicias y a los 17 sacó *Mix pa' llorar en tu cuarto* | «Tenía 17 años cuando salió su primer disco.» |
| 30 dic | mié | México vs. España | **La gran final** con los ganadores del 9, 16 y 23 | «Ustedes votaron. Esta es la final.» |
| 31 dic | jue | La historia | **Nuestro 2026 en números** | «En tres meses publicamos 734 notas.» |

## Datos verificados por video

- **3 dic — Vetusta Morla.** *Un día en el mundo* salió en febrero de 2008, autoeditado en su propio sello, Pequeño Salto Mortal, después de no conseguir apoyo de las disqueras. Disco de oro con más de 35 000 copias. Premio UFI 2008 al mejor álbum. Fuentes: [Público](https://www.publico.es/culturas/grupo-gano-armas-guerra.html), [web de la banda](https://vetustamorla.com.es/?p=382).
  - Dato extra para el cierre: el nombre viene de Morla, la vieja tortuga de *La historia interminable* ([Wikipedia](https://en.wikipedia.com/wiki/Vetusta_Morla)).
- **8 dic — Caifanes.** ⚠️ Las fuentes dicen que el nombre «puede haber sido» inspirado por la película *Los caifanes* (1967, Juan Ibáñez, guion con Carlos Fuentes) o por la palabra del argot que la película popularizó. El guion lo dice así, con matiz. Fuentes: [México Desconocido](https://www.mexicodesconocido.com.mx/caifanes.html), [FilmAffinity](https://www.filmaffinity.com/mx/film318799.html).
- **9 dic — Vive Latino 2027.** 13 y 14 de marzo de 2027, Estadio GNP Seguros. En el cartel hay, entre otros, Latin Mafia, Zurdok, Jumbo y Placebo. Fuentes: [Milenio](https://www.milenio.com/espectaculos/musica/vive-latino-2027-fechas-cuando-sera-cartel-boletos), [La Jornada](https://www.jornada.com.mx/noticia/2026/11/06/espectaculos/vive-latino-2027-cartel-completo-fechas-y-preventa-de-boletos), [Correo](https://periodicocorreo.com.mx/ocio/2026/nov/06/vive-latino-2027-revela-cartel-31-minutos-carla-morrison-y-latin-mafia-fechas-y-preventa-de-boletos-170962.html).
  - Mad Cool 2027: The Strokes y Tame Impala, según las notas del sitio del 27 de noviembre. Las fechas de Mad Cool se verifican antes de escribir el guion.
- **10 dic — Love of Lesbian en México.** 51 conciertos registrados desde 2013 (uno, Mexicali 2023, sin registro de que se hiciera), en 14 ciudades. Fuente: `data/conciertos_mx.yaml`, investigación del equipo. Se cruza con la web antes del guion.
  - La pausa indefinida se anunció en febrero de 2026. Fuentes: [Milenio](https://www.milenio.com/espectaculos/musica/love-of-lesbian-entrara-pausa-indefinida-shows-mexico), [Ara](https://en.ara.cat/culture/love-of-lesbian-announce-an-indefinite-pause-but-deny-breakup_1_5661810.html).
- **11 dic — Roig Arena.** Love of Lesbian toca el 11 de diciembre de 2026 en el Roig Arena de Valencia, su primera vez en ese recinto. Fuente: [Roig Arena](https://www.roigarena.com/en/news/love-of-lesbian-llevara-despedida-roig-arena-11-diciembre-mayor-concierto-antes-paron-indefinido/).
  - ⚠️ No está confirmado que sea el último concierto antes de la pausa. Se dice «su gran despedida en Valencia», no «el último».
- **15 dic — Los Planetas.** *Una semana en el motor de un autobús*, tercer disco, salió el 13 de abril de 1998. Se grabó en Nueva York con Kurt Ralske como productor. Fuentes: [Wikipedia](https://en.wikipedia.org/wiki/Los_Planetas), [La Higuera](https://www.lahiguera.net/musicalia/artistas/los_planetas/disco/5463/).
  - ⚠️ «Segundo mejor disco de los 90 según Rockdelux» solo aparece en una fuente secundaria. No se usa sin confirmarlo.
  - Cierre: tocan en el Metropólitan en febrero de 2027 (nota del sitio del 12 de noviembre).
- **16 dic — NSQK y Carolina Durante.** NSQK agotó el Estadio GNP Seguros (nota del 18 de noviembre). Carolina Durante cierra su gira de arenas en Madrid en enero (nota del 27 de noviembre).
- **17 dic — Enjambre.** Los integrantes son de Fresnillo, Zacatecas, y la banda tomó forma en Santa Ana, California. Fuentes: [La Jornada](https://www.jornada.com.mx/2019/11/08/espectaculos/a07n1esp), [Last.fm](https://last.fm/music/Enjambre/+wiki).
  - ⚠️ El año de fundación varía según la fuente (1998, 2001 o 2002). El guion no dice año.
- **22 dic — Austin TV.** Banda instrumental formada en la Ciudad de México en 2001. Tocaban con máscaras y disfraces para que importara la música y no su cara. Se separó tras el Plaza Condesa en noviembre de 2013, volvió en 2022 con «De la orquídea y la avispa» y en 2025 sacó el EP *Indra*. Fuentes: [Uno TV](https://www.unotv.com/entretenimiento/austin-tv-regresa-quienes-son-por-que-se-disfrazan-y-su-importancia-en-la-escena-del-rock-mexicano/), [Sopitas](https://www.sopitas.com/musica/austin-tv-por-que-usaban-mascaras-tu-cara-no-importa-importas-tu/amp/), [LOS40](https://los40.com.mx/2025/06/16/austin-tv-regresa-con-un-nuevo-ep-que-no-se-ve-pero-se-siente-indra/).
- **28 dic — Inocentes.** Los 4 datos reales salen de este mismo documento. El falso tiene que ser claramente absurdo y se revela en el mismo video, no solo en comentarios, para no echar a andar un rumor.
- **29 dic — Ed Maverick.** Eduardo Hernández Saucedo, nacido el 19 de enero de 2001 en Delicias, Chihuahua. Su disco debut, *Mix pa' llorar en tu cuarto*, salió en 2018. «Fuentes de Ortiz» tiene disco de diamante. Fuente: [Wikipedia](https://en.wikipedia.com/wiki/Ed_Maverick).
  - ⚠️ No se encontró fuente de que la grabara en su cuarto. No se dice.
- **31 dic — Nuestro 2026.** 734 notas entre septiembre y noviembre (137, 290 y 307 por mes). Los artistas de habla hispana con más notas son Vetusta Morla y Alcalá Norte, con 4 cada uno. Fuente: `content/posts/`; se vuelve a contar el 30 de diciembre.

**Datos que quedan para enero:**
- La Casa Azul en la preselección de Eurovisión 2008: 67 706 votos contra 109 995 de Chikilicuatre. Fuente: [Wikipedia](https://en.Wikipedia.com/wiki/Spain_in_the_Eurovision_Song_Contest_2008).
- Love of Lesbian grabó tres discos en inglés antes de *Maniobras de escapismo* (2005). Fuente: [La Higuera](https://www.lahiguera.net/musicalia/artistas/love_of_lesbian/disco/3644).
- Carolina Durante se llama así por un amor de verano de Mario del Valle. «Cayetano» salió en marzo de 2018. Fuente: [Wikipedia](https://en.wikipedia.org/wiki/Carolina_Durante).

## Cómo se produce sin que el equipo se queme

1. **Una sola plantilla de Remotion** con los bloques del prompt: boleto, vinilo, estampilla, carta, etiqueta, número gigante, subtítulo y duelo. Cada serie es un archivo de datos y no un video hecho a mano. Antes de programarla va su spec, plan y tareas.
2. **Lote semanal.** Cada domingo se aprueban los 7 guiones de la semana siguiente en un solo mensaje, y se renderizan juntos.
3. **Lunes y viernes salen del pipeline.** La lista de notas de la semana ya está en `content/posts/`; el guion se arma desde ahí.
4. **Stickers.** Hoy solo hay uno en `assets/stickers/`. Para los domingos hace falta un sticker por curador. Para las historias, uno por banda vale más que cualquier foto de stock.

## Cómo medimos si funciona

Al final de cada semana, por video: vistas, porcentaje que lo ve completo, comentarios, guardados y compartidos.
- Los comentarios miden las series de pregunta (miércoles, sábado, domingo).
- Los guardados miden las series de agenda (lunes, viernes).
- A los 15 días se corta la serie con peores números y se duplica la mejor.
- La hora de publicación es una hipótesis inicial: 19:00–21:00 de CDMX, la misma hora todos los días, y se ajusta con los datos de la cuenta.
