# Valentia Epigraphica

PWA estática en castellano para visitar ocho inscripciones romanas de Valencia. Las cuatro zonas se muestran en un callejero local. El número de zona marca el orden de la visita. Dentro de la plaza, las fichas IV–VIII comparten una referencia geográfica orientativa.

La web guarda en el navegador las respuestas elegidas, las últimas respuestas comprobadas y el tema. La ubicación se activa voluntariamente, se usa en memoria y el seguimiento termina al ocultar la página o acceder a Resultados. La puntuación sobre 26 se basa en las últimas respuestas comprobadas. El progreso previo conserva las respuestas a preguntas no modificadas. La antigua pregunta IV.1 se invalida si solo se guardó su índice, para no atribuir una respuesta a una pregunta diferente; las dos preguntas nuevas quedan pendientes. La ficha se completa al comprobar todas sus preguntas, incluida la de clasificación.

## Pruebas y GitHub Pages

Desde la carpeta que contiene el repositorio, ejecuta `python3 -m http.server 8765 --bind 127.0.0.1` y abre `http://localhost:8765/ValentiaEpigraphica/`. La prueba usa Node y Playwright disponible en el entorno de desarrollo. Ejecuta `node tests/browser.cjs`. Las variables opcionales `VE_URL`, `PLAYWRIGHT_MODULE` y `BROWSER_EXECUTABLE` permiten configurar el servidor, el módulo y el navegador.

La raíz del repositorio contiene todos los recursos necesarios para Pages. Una vez autorizada la publicación, usa la carpeta raíz de la rama aprobada como origen. La aplicación utiliza URLs relativas y funciona bajo el prefijo del proyecto. Sube todos los recursos de cada versión juntos, añade cada archivo nuevo a `sw.js` e incrementa su versión de caché. Cerrar todas las pestañas y ventanas de la aplicación permite activar un worker actualizado que esté en espera. La clave de progreso se conserva entre versiones.

La prueba automatizada ejecutada en Brave incluye la recarga con la red deshabilitada, con comprobación de mapa, fotografía y puntuación, además de las ocho fichas, las 26 preguntas, navegación, reinicio y temas. El GPS y los tamaños de pantalla son simulaciones. Quedan pendientes la instalación desde el menú del navegador, la comprobación en iPhone, Android e iPad físicos, la comprobación de la URL definitiva en GitHub Pages.

## Edición y procedencia

La transcripción didáctica usa mayúsculas y V epigráfica, Æ para AE según el criterio tipográfico de la ficha, paréntesis para desarrollos, corchetes para restituciones y dobles corchetes para borrados. El signo (?) indica lectura dudosa. Los repertorios conservan el aparato crítico completo.

| Ficha | Cotejo y decisiones |
| --- | --- |
| I | Corell, n.º 30 y CIL II²/14, 65. Se sigue ATIMETVS en Corell. La descripción de Commons ofrece ATIMETIUS. Riccius y Riccia son el gentilicio. El origen servil es una hipótesis onomástica. |
| II | Corell, n.º 33 y CIL II²/14, 29. Eufemo recibe el homenaje y Eutiques lo dedica. Su cognomen griego no establece por sí solo un estatuto jurídico. |
| III | Corell, n.º 50 y CIL II²/14, 46. Corell registra el deterioro histórico, una limpieza posterior y edades divergentes. El ejercicio pregunta qué número expresa la lectura preferida, XXXXVI. |
| IV | Corell, n.º 2 y CIL II²/14, 2. Se conserva la distribución en seis líneas. El dativo DEO explicita la condición del destinatario. |
| V | Corell, n.º 34 y CIL II²/14, 76. Los dos textos permiten identificar esposo e hija. La filiación solo transmite el praenomen Quinto. Avitus se conserva como cognomen. |
| VI | Corell, n.º 27, Hispania Epigraphica y CIL II²/14, 43 editan LEPIDÆ frente a LAPIDÆ del dosier. La condición de liberto está explícita. |
| VII | Corell y el estudio de Alföldy discrepan en la restitución de líneas martilladas. Se sigue la disposición transmitida por Corell para la ficha. La fecha 238 se retira del relato, pues el monumento no permite fechar una revocación. |
| VIII | Corell y Pereira, CIL II 3738. Se adopta la disposición de Corell, F(elici), y el consulado IIII, con nota sobre la variante III. Corell vincula los ablativos iniciales a inlustri. Pereira y Corell discrepan sobre el posible borrado del nombre. |

- [Josep Corell, Inscripcions romanes del País Valencià V, Universitat de València](https://roderic.uv.es/bitstream/handle/10550/84089/9788411180238.pdf?sequence=1)
- [Gerardo Pereira Menaut, Inscripciones romanas de Valentia](https://mupreva.org/web_mupreva_dedalo/publicaciones/95/fr)
- [Hispania Epigraphica Online, Antonia Lépida y Aquilino](https://hepol.uah.es/pub/list.php?page=479)
- [Estudio de Géza Alföldy sobre inscripciones tarraconenses](https://recercat.cat/bitstream/id/144128/GezaAlfoldy-EstudiosTarraconenses.pdf)

## Cartografía y fotografías

- El callejero contiene vías de un extracto API de OpenStreetMap para el rectángulo `-0.3761,39.4725,-0.3719,39.4770`. El archivo `map.js` contiene las geometrías proyectadas de dicho extracto bajo ODbL. Las cuatro referencias de proximidad corresponden a las posiciones de cámara de las panorámicas aportadas por el docente. Son puntos de aproximación a las fachadas. [OpenStreetMap y ODbL](https://www.openstreetmap.org/copyright)
- La ruta de Elia.S.D. sirvió para identificar lugares. El GPX bruto y la licencia de redistribución del trazado heredado siguen pendientes de comprobación. El callejero usa las zonas numeradas para mostrar la secuencia. [Wikiloc](https://es.wikiloc.com/rutas-a-pie/ruta-por-la-inscripciones-romanas-de-valencia-36562169)
### Créditos de las fotografías

| Fichas | Fuente y autoría | Licencia |
| --- | --- | --- |
| I | [Calle Vidal, Joanbanjo](https://commons.wikimedia.org/wiki/File:Inscripció_romana_al_carrer_de_Vidal_de_València.JPG) | CC BY-SA 3.0 |
| II | [Eufemo, Joanbanjo](https://commons.wikimedia.org/wiki/File:Làpida_romana_al_carrer_del_Trinquet_de_Cavallers,_València.JPG) | CC BY-SA 3.0 |
| III | [Aquilino, Jerónimo Roure Pérez (Dorieo)](https://commons.wikimedia.org/wiki/File:Inscripción_homosexual_romana_en_la_calle_de_la_Barchilla,_Valencia.jpg) | CC BY-SA 4.0 |
| IV–V | [Asclepio y Sertoria, Ripoll531](https://commons.wikimedia.org/wiki/File:Lápidas_romanas_encastradas_en_la_Catedral_de_Valencia.jpg) | CC BY-SA 4.0 |
| VI | [Antonia, Ripoll531](https://commons.wikimedia.org/wiki/File:Lápidas_romanas_en_la_Catedral_de_Valencia.jpg) | CC BY-SA 4.0 |
| VII–VIII | [Julia Mamea y Probo, César Guardeño Gil y Círculo por la Defensa y Difusión del Patrimonio Cultural](https://conocevalenciapaseando.blogspot.com/2009/11/inscripciones-romanas-basilica-de-la_30.html) | CC BY-NC-SA 3.0 |
| IV–VIII | [Vista de conjunto, César Guardeño Gil y Círculo por la Defensa y Difusión del Patrimonio Cultural](https://conocevalenciapaseando.blogspot.com/2009/11/inscripciones-romanas-basilica-de-la.html) | CC BY-NC-SA 3.0 |

Los marcos de las transcripciones son recreaciones esquemáticas de los soportes visibles en las fotos. La vista de conjunto permite dar referencias de izquierda a derecha para los seis campos de la Basílica. Las cinco fichas conservan la referencia GPS común. Las copias se optimizaron para el uso sin conexión. Las fichas IV–VI muestran recortes. Las imágenes mantienen su licencia respectiva. Las de César Guardeño Gil y el Círculo se usan en esta aplicación educativa no comercial. El registro de Wikiloc sirvió para cotejar las piezas. Sus fotografías quedan en el sitio original.

Para incorporar otra fotografía, guarda su archivo en `photos/`, añade autoría, licencia, fuente y dimensiones a `photos` dentro de la ficha en `data.js` e incluye el archivo en la lista del service worker.

### Cotejo remoto de las ubicaciones

| Zona | Referencia |
| --- | --- |
| I | [Panorámica de la esquina en calle Vidal](https://maps.app.goo.gl/mZMrWqVapPmpvKMf8). La etiqueta de Oxfam corresponde a un comercio cercano. La referencia didáctica es la fachada de Vidal en la esquina del edificio de Banca March. Corell sitúa la pieza en esta calle. |
| II | [Panorámica de Trinquete de los Caballeros](https://maps.app.goo.gl/MBCYQ3S4md1jqhLQ9). Corell sitúa el pedestal en la fachada del número 1. |
| III | [Panorámica de Barchilla](https://maps.app.goo.gl/RP1HGwqWSwQJXjio6). Corell sitúa la pieza en el muro del Palacio Arzobispal, a unos dos metros del suelo. |
| IV–VIII | [Panorámica de la fachada de la Basílica](https://maps.app.goo.gl/G4nmFzRCp6Y8oDdEA). Pereira Menaut sitúa también en el muro occidental de la Basílica el pedestal de Probo, ficha VIII. |

La [panorámica del pavimento](https://maps.app.goo.gl/rDugBBjJE9LA7HLS9) apunta hacia la lápida conmemorativa de la fundación de Valentia, una pieza distinta de Probo. Se conserva como referencia documental. [Guía turística institucional de València](https://multimedia.comunitatvalenciana.com/971D84CDBDC64EEEBB47EB975D684C0F/doc/5D4F9004F45D45ED9DB6BBDE86DD330E/guia_completa_valencia_castellano.pdf)

Los enlaces externos son opcionales y no reciben la posición medida por la aplicación. El callejero y las indicaciones textuales siguen disponibles sin conexión.

## Tipografía

Cinzel, de Natanael Gama, se sirve localmente en los títulos de marca y los numerales del listado. Consulta la [licencia SIL Open Font License 1.1](fonts/OFL-Cinzel.txt).

### Identidad tipográfica pompeyana

- Marcellus, del [repositorio Google Fonts](https://github.com/google/fonts/tree/main/ofl/marcellus), bajo SIL Open Font License 1.1; licencia local en `fonts/OFL-Marcellus.txt`.
- Source Serif 4, de Adobe, variantes Regular, Italic y Semibold de la [rama release oficial](https://github.com/adobe-fonts/source-serif/tree/release/WOFF2/OTF), bajo SIL Open Font License 1.1; licencia local en `fonts/OFL-SourceSerif4.txt`.
- Fuentes originales sin modificaciones y servidas localmente. Los caracteres no cubiertos usan familias de reserva. Cinzel se mantiene en la marca y numerales.

### Revisión de actividades

La pregunta IV.1 se refiere a la función de todo el sintagma dativo *Asclepio deo*, no a la relación interna entre sus dos constituyentes. Se incorporan dos preguntas de selección múltiple adaptadas de `ACTIVIDAD INSCRIPCIONES.pdf` (prueba 1, pregunta 2; prueba 4, pregunta 2). En la primera se distingue *nomen* de *praenomen* y se evita presentar el origen servil como un hecho probado. Hay 26 preguntas en ocho fichas (cuatro en I y IV; tres en las restantes).

### Recapitulación final

Al comprobar todas las preguntas de las ocho inscripciones se desbloquean cinco preguntas de recapitulación filológica. Se guardan con la misma persistencia y autocorrección que las fichas, pero su puntuación (sobre 5) se muestra separada de la del recorrido (sobre 26). El reinicio borra ambas. No se requiere acertar todas las preguntas del recorrido para acceder.

La recapitulación definitiva combina los casos de dedicante y destinatario en una sola pregunta y utiliza ejemplos distintos para el desarrollo de *M.* y *F.*. Las otras dos preguntas tratan la grafía V/U y la distinción entre desarrollo de abreviaturas y restitución editorial. No se reproduce el antiguo cuestionario de recapitulación.

## Estilo Cristal en el recorrido
En Preparar dispositivo → Estilo de la interfaz, elige Clásico, Cristal o Automático. Clásico es el valor predeterminado. La preferencia tiene una clave local independiente del progreso. Se mantiene la paleta terracota/bronce y los tres temas. Se usan copias locales de ScholaGlass DOM 0.1.0-rc.1 (3242df4fdb3f154838b1fc568f009c1f947d1104) y el renderer MIT original (`bd3f6213581817b8f376e4183882c1b5e5683b1c`). Única adaptación del componente: la lente de navegación inferior usa el aria-current nativo. También reciben óptica los botones Tema y Cómo funciona. Las capturas se limitan a esos contenedores, sin acceder a mapas, textos, fotos, respuestas, nombres, QR ni área docente. No se toca `app.js`, datos, cifrado, geolocalización, clasificación, permisos o persistencia del concurso; no se añade Sweep. El área docente mantiene el aspecto clásico. El motor y todos los recursos se incluyen en el precaché local; el SW conserva su ámbito y protocolo. La publicación continúa siendo desde la raíz de la rama aprobada. Para reproducir los módulos JS se usa Node 22.23.5 y `node scripts/build-valentia-glass.mjs --write`; sin --write verifica byte a byte la distribución versionada. Los módulos compilados están incluidos en el repositorio y se han recuperado exactamente del job de compilación 149458001537 (CI 48631968482), comprobando sus hashes Git: engine.js 2264b57509846cdc82ba6c4d0f65719466601191; dom-snapshot.js 66098f11fb84c312dd5a5f28932e86f99a261713. El trabajo provisional de exportación se ha retirado. La CI final verifica los bytes sin escribirlos. Se añade una prueba real de recarga y activación offline en Chromium/WebKit, navegación fija, cuatro tamaños, conservación exacta del QR y del progreso, accesibilidad y ausencia de óptica en área docente.


### Segunda fase de Cristal

La estética terracota, piedra y bronce se extiende a las tarjetas de las ocho inscripciones, guía, botones de consulta y navegación y selector de estilo. Las tarjetas y los textos de explicación públicos aparecen con muestras del muelle original; los controles tienen relieve y reflejo táctil. La navegación inferior conserva su posición fija, los estados aria-current, los colores y el área segura, con un contorno animado en una capa inerte de recorte propio. Se limita la óptica a cinco controles visibles del shell. El shader local genera su material con tema y geometría, sin leer el DOM; se conservan los fondos y tintas nativos y se limita la opacidad según contraste objetivo de 4,5:1. No se pinta en el contenido principal ni se capturan datos, nombres, preguntas, fotos, mapa o códigos QR. Los diálogos abiertos y campos de escritura suspenden las lentes; la reducción de movimiento elimina las animaciones.

Se mantienen el motor de competición, el contenido académico, GPS, QR, cifrado, área docente y datos locales. La versión rc37 del SW conserva ámbito, recursos y protocolo; la prueba de actualización deja de depender del marcador histórico rc34. Se añade verificación de contorno/foco/contraste, tamaños 320/820, los tres temas, explicación nativa y guía, además de todas las pruebas existentes de QR, respuestas, estabilidad, seguridad y carga sin red. Las capturas son de consulta sin registro y se guardan como artefactos de CI. Pendiente revisión en dispositivos físicos antes de ampliar otros componentes.


### Cristal: tercera fase, GlassCard del catálogo público

El material radial original de GlassCard (refracción .065, blur 3, saturación 1.5, borde y frost propios del perfil) se aplica únicamente a un máximo de dos fichas visibles de Inscripciones en modo consulta, nunca a fichas con progreso registrado. Se mantiene la textura procedural de bronce, que no lee texto ni DOM, y el límite global de cinco superficies. La tarjeta conserva su botón nativo, sus cuatro radios y tinta/contraste; se usa el doble sombreado del original y un acabado OLED más sobrio. No se monta cristal durante su animación de entrada, ni en detalles, mapas, QR o diálogos. Las paletas de claro, oscuro y OLED ocultan inmediatamente los lienzos anteriores al cambio y el lector de CSSOM acepta sRGB/porcentajes con el mismo contraste mínimo. Se reconstruye el contorno si el DOM de navegación cambia. Caché rc38; pruebas de catálogo, óptica offline, tema, registro/QR intacto y privacidad. Pendiente nueva CI. No se toca app.js ni el área docente.


### Cristal: cuarta fase de desplegables nativos

Se utiliza la física medida de GlassAccordion Tiles original (masa 1, rigidez 300, amortiguación 20, 650 ms), fijada en el upstream MIT bd3f621. La curva se muestrea con el integrador original; el rebote de tamaño queda acotado al 11%. Traducción y Contexto histórico aprovecha `::details-content` e interpolación de tamaño cuando el navegador los admite. Solo una apertura/cierre nativa marcada por interacción real, sin sustituir el DOM ni retrasar el estado open. Los paneles con controles conservan su geometría y utilizan únicamente la entrada de opacidad con el mismo resorte; WebKit sin interpolación usa ese respaldo. Sin captura de texto, campos, imágenes, QR o documentos. Limpieza tras 720 ms, cambio de estilo, movimiento reducido, resize, foco interior o eliminación. La guía pública nativa adopta la curva original de llegada de GlassDialog, adaptada a relieve y opacidad para no deformar controles ni foco. Caché rc39. Pruebas numéricas y de apertura/cierre real mediante teclado, apoyo a los dos navegadores y limpieza. Sin modificar el código de negocio, modelo, exportación, datos o áreas privadas. Pendiente nueva CI.


### Reposo óptico de las pulsaciones nativas

Se comparte bindNativePress con la candidata Studio e0658f1, adaptación de la política ya validada en Syntaxis bcc5067. Las liberaciones inactivas o ajenas, pulsaciones duplicadas y botones secundarios no solicitan render. Solo cambia la lente asociada a un puntero primario activo; el clic, toque, foco y navegación se conservan. Pruebas deterministas y descriptor real en Chromium/WebKit, con servidor desconectado y QR de registro intacto. Caché rc40; sin cambios en app.js, corpus, registros, mapa ni docente. Nueva CI pendiente; no se ha medido consumo físico.

### Cristal: sexta fase, eco óptico táctil

Adaptación optativa de PULSE=.16 s de GlassLayer (MIT, bd3f621) y del candidato táctil probado en Syntaxis 602919d. Solo se habilita en botones de cabecera/comandos públicos que ya montan una lente. Los controles nativos, sus áreas táctiles y acciones permanecen intactos; no hay clic sintético, captura de puntero ni bloqueo del desplazamiento. Un toque completo dentro del botón produce un eco óptico breve aun si ambos eventos ocurren entre fotogramas. Movimiento superior a 10 px, cancelación, pérdida de foco, scroll, resize, invisibilidad, deshabilitación y movimiento reducido impiden o cancelan el eco. No se añade PULL ni se modifican fuentes MIT o lógica funcional. Se amplían las pruebas de la máquina de estados y del descriptor real en Chromium/WebKit. Pendiente CI completa y comprobación en dispositivo físico.

### Cristal: séptima fase, GlassDialog de la guía pública

La guía Cómo funciona conserva su diálogo, foco, scroll y cierre nativos. Se sustituye la antigua entrada de opacidad del contenido por el perfil original GlassDialog bd3f621 (21 muestras, escala .92→1, 600 ms) aplicado a un contorno de cristal recortado e inerte, sin escalar ni difuminar texto. WebGL continúa suspendido. No se animan visores de fotos, mapas, recuperación, códigos QR, formularios de equipos o interfaces docentes. Limpieza al cerrar, interactuar, redimensionar, desplazar, cambiar de tema/estilo o reducir movimiento. Pruebas numéricas y de geometría, foco, apertura real, reducción de movimiento y datos originales en Chromium y WebKit. Caché rc42. Motor MIT y controladores intactos. Pendiente CI completa y revisión visual.

### Cristal: octava fase, GlassInput y onda de bronce

El selector de estilo nativo recibe el reflejo direccional de Schola #213, perfil GlassInput upstream bd3f621 (.85px/.13, luz de cara .25 y de borde .75; atenuado en oscuro y OLED con tonalidad de bronce). Solo cambia la sombra interior del selector de apariencia, no su texto, valor, foco, flecha ni tamaño; se excluye cualquier campo de registro, respuesta o recuperación. Además, una banda de luz de 720 ms inspirada en el fallback GlassSweep cruza exclusivamente el sello fijo de la cabecera al alternar claro/oscuro/OLED. No se captura ni se transforma la página, fotos, mapa, QR o contenido docente; no es el shader GlassSweep de pantalla completa. Cancelación en scroll, resize, cambio de estilo, invisibilidad, diálogo o movimiento reducido. Pruebas numéricas y reales de reflejo, cancelación, cambio de los tres temas, preservación de QR/datos ficticios y offline en Chromium y WebKit. Caché rc43. Sin modificar app.js, teacher.html, fuentes, contenidos o motor MIT. Pendiente CI completa y revisión visual.


### Cristal: novena fase, GlassPopover de Preparar dispositivo

Se utiliza la misma función MORPH integrada en AppNotas #104, con los dos ejes de expansión y la calma del motor MIT bd3f621 durante 650 ms. Se aplica exclusivamente al contorno de bronce recortado e inerte del desplegable fijo Preparar dispositivo, sustituyendo la antigua entrada de opacidad de sus párrafos. Se mantienen summary, selector, botón, informes, foco, geometría y acciones nativas. La decoración se cancela al cerrar, interactuar, cambiar tema/estilo, desplazar, redimensionar, perder visibilidad o activar movimiento reducido. No se lee ni captura información de informes, inscripciones, alumnos, QR, registros, mapa, fotos, recuperación o docente. Caché rc44. Pruebas numéricas y de apertura real por teclado sin conexión en Chromium y WebKit. Pendiente CI completa y revisión visual.


### Cristal: décima fase, continuidad elástica de la navegación inferior

Se conserva el resorte slide del motor MIT fijado, con 440 ms y origen en el rectángulo efectivamente pintado al interrumpir una selección. Solo se transforma el contorno decorativo de la barra fija, inerte y recortado; los botones, sus etiquetas, el mapa, el catálogo y los registros permanecen nativos. Se ajusta instantáneamente si cambian las dimensiones o la paleta, y se cancela durante diálogos, entrada de texto, pérdida de foco, invisibilidad o movimiento reducido. Pruebas numéricas y reales sin conexión en Chromium y WebKit: itinerario y catálogo, resorte interrumpido a 110 ms, umbral de continuidad 1,5 px, ocho inscripciones, alineación final en cuatro anchos y registro local íntegro. Caché rc45; sin modificar contenido, app.js, mapa, docente ni motor MIT. Pendiente CI completa y revisión visual.


### Cristal: undécima fase, reflexión direccional de bronce

El reflejo interior se limita a los comandos de inscripción del catálogo público sin registro, usando exactamente la frontera existente de publicCards. No se consultan identificadores, marcas de progreso, respuestas, imágenes ni datos de inscripción. El único puntero compartido desplaza una sombra CSS de borde ±5 px en horizontal y ±4 px en vertical, con 210 ms y curva de resorte; se conserva el material radial original, sin otro canvas ni captura. El nuevo seguimiento no se aplica a fichas con progreso, mapas, detalle ni formularios; se retira al cambiar de vista o estilo. Los comandos públicos conservan su geometría durante hover/press, sin cambiar la animación previa de llegada. Se suspende durante llegada, diálogo, escritura, desplazamiento, cambio de tema, resize, invisibilidad, pérdida de foco y movimiento reducido. Pruebas numéricas de límites y frontera, interacción real con las dos esquinas, sombra calculada, geometría, cancelación táctil emulada, estado local íntegro, captura y retirada del efecto. Caché rc46. Pendiente CI completa y revisión visual.


### Cristal: duodécima fase, llegada escalonada de bronce

En el catálogo público sin registro se sustituye la animación de entrada de la tarjeta completa por el contorno inerte de GlassCard de ScholaClassica (520 ms, separación de 55 ms, hasta tres tarjetas visibles y presupuesto conjunto de cinco movimientos). Se mantiene el botón nativo, el texto, su geometría, fondo, foco y destino. No se lee el contenido de las inscripciones ni se amplía la frontera de consulta pública. El catálogo con progreso conserva su comportamiento anterior. Se pausa la óptica y el reflejo direccional de la tarjeta mientras llega el contorno, y se restablecen al finalizar. Cancelación en interacción, scroll, resize, cambio de tema o estilo, diálogo, escritura, invisibilidad y accesibilidad. Pruebas numéricas y reales sin red en Chromium y WebKit: geometría e inercia, duración, escalonamiento, ausencia de canvas, opacidad del texto, retirada y conservación del progreso. Caché rc47. Sin modificar app.js, datos, mapa, docente ni motor MIT. Pendiente CI completa y revisión visual.


### Cristal: decimotercera fase, reflejo de navegación y cabecera sin WebGL

Los tres mandos fijos de navegación inferior y los botones Tema y Cómo funciona reciben un reflejo interior direccional de bronce cuando no hay óptica WebGL lista en el control o un ancestro. Se conserva el fondo y los dos componentes de sombra nativos, incluido el borde de la selección activa. El reflejo interpola una tercera sombra inicialmente transparente durante 210 ms y se limita a ±5/4 px. Se suspende durante el desplazamiento del contorno de selección, la expansión de Preparar dispositivo, diálogo, escritura, interacción, scroll, resize, cambio de tema/estilo, ocultación o reducción de movimiento. No se asigna a formularios, recuperación, fotos, mapa, fichas registradas, respuestas ni datos. Se reutiliza el seguidor de puntero existente y no se cambia la clasificación de las lentes. Prueba numérica de allowlist/exclusiones y prueba de las dos esquinas de una pestaña real en un contexto separado sin WebGL, geometría, rótulo, foco, toque cancelado, exclusión durante el resorte de selección y datos intactos. Se conserva el ensayo original de primer arranque óptico offline de ambos navegadores. Caché rc48. Sin modificar app.js, contenido, área docente ni motor MIT. Pendiente CI completa y revisión visual.

#### Auditoría de la fase 13

La ejecución 49013792713 detectó en ambos navegadores que el reflejo de la pestaña no estaba presente en la primera medida. La selección nativa puede cambiar antes de que el adaptador marque el resorte como activo. Se exige en la prueba el rectángulo real del contorno ya alineado con Itinerario y sin animación WAAPI; la ausencia de la marca por sí sola no acredita reposo. El adaptador también excluye el intervalo entre la selección nativa y la actualización de su contorno. Se conserva la prueba de las dos esquinas, la sombra calculada, la geometría, los datos y la exclusión durante el resorte. Se amplía el diagnóstico si vuelve a fallar. Pendiente nueva CI.

La segunda ejecución (49015163940) confirmó el diagnóstico del estado: marca activa, desplazamientos 4,00/3,20 px, sin bloqueos, pero sombra transparente. La regla base contenía :is con identificadores y superaba en especificidad las reglas de activación. Se iguala el selector compuesto de destino y se añade la marca de activación; se hace lo mismo para preservar el borde de la selección activa. La prueba comprueba ese borde calculado además de las dos sombras direccionales. Nueva CI pendiente.


### Cristal: decimocuarta fase, eco táctil de bronce sin WebGL

Se adapta la alternativa CSS validada en AppNotas #113 y Syntaxis #15, usando createTouchTap y la duración PULSE=.16 s del motor MIT fijado. Se limita estrictamente a los tres mandos nativos de navegación inferior y los botones Tema y Cómo funciona, sin lente montada en el control ni su ancestro y con estado fallback. Un toque breve completo entre fotogramas genera una sola luz de bronce recortada e inerte (160 ms), adaptada a claro, oscuro y OLED, sin cambiar fondo, texto, foco, tamaño, acción ni zona pulsable. No se sintetiza ni se retrasa el clic. Presupuesto compartido de cinco movimientos; no se solapa con el resorte de selección, la expansión de Preparar dispositivo o un diálogo. Se limpia al arrastrar más de 10 px, salir, cancelar, usar otro dedo, desplazar, redimensionar, escribir, cambiar tema/estilo/accesibilidad o perder foco/visibilidad. Se consultan las preferencias vivas en los límites del gesto. Pruebas numéricas y reales sin WebGL en Chromium/WebKit: geometría, rótulo, opacidad, inercia, duración, cero clics sintéticos, cancelaciones, movimiento reducido, exclusión durante resorte y datos intactos. Se conserva el ensayo de primera importación óptica offline. Caché rc49, sin modificar app.js, área docente, contenido, mapa, QR, almacenamiento o motor MIT. Pendiente CI completa, revisión visual e iPad físico.


### Cristal: decimoquinta fase, eco táctil del catálogo público

Extiende el eco de bronce CSS de 160 ms únicamente a las tarjetas de consulta pública ya autorizadas por `publicCards` e `isPublicCardLight`, con el límite de área y dimensiones de GlassCard existente (920 × 180 px, 140.000 px²). No se activa en registros de alumnos, ejercicios, mapas, fichas, formularios ni tarjetas fuera del catálogo de consulta. Se conserva la marca pública, se exige ausencia de lente montada y estado fallback y se excluyen estados ocupados, llegada de tarjetas, resorte de selección, escritura, diálogos y preferencias de accesibilidad. No se toca el motor ni los colores, geometría, rótulos, navegación o datos; se reutilizan el detector y el contorno inerte existente con presupuesto compartido de cinco movimientos. Pruebas numéricas y reales sin WebGL en Chromium y WebKit, captura, dimensiones, foco, área pulsable, cancelaciones, cero clics sintéticos, límite de consulta pública, movimiento reducido, navegación por Enter y almacenamiento intacto. Caché rc50. Sin modificar app.js, área docente, corpus ni motor MIT. Pendiente nueva CI y revisión visual.
