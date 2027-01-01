// Spanish (es-ES): translations for the HandSight interface.
//
// Same shape as the other locale files: `text` is keyed by the English string
// itself (the DOM text nodes and the aria-label / title / placeholder values
// the engine walks), `msg` is keyed by short id with {placeholders} for what JS
// writes at runtime. Brand names (HandSight, SegNeXt, ADE20K, Cityscapes,
// Pascal VOC), keyboard keys and the A / B panel letters are left as they are.

export default {
  code: "es",
  label: "Español",
  short: "ES",
  htmlLang: "es-ES",
  speechLang: "es-ES",
  numberLocale: "es-ES",

  text: {
    "Theme": "Tema",
    "Press Training on the controls, or in More.": "Pulsa Entrenamiento en los controles, o en Más.",
    "Press Reading on the controls, or in More.": "Pulsa Lectura en los controles, o en Más.",
    "The arrow pad and the middle button no longer navigate panels: use touch, Tab and Enter, and the X or Escape to go back.": "El pad de flechas y el botón central ya no navegan los paneles: usa el toque, Tab e Intro, y la X o Escape para volver.",
    "Touching a button opens its full-screen panel and puts the focus inside it. The X or Escape closes it and returns the focus to the opener; in Settings and Help, the X on a section returns to the list.": "Tocar un botón abre su panel a pantalla completa y pone el foco dentro. La X o Escape lo cierra y devuelve el foco al botón que lo abrió; en Ajustes y Ayuda, la X en una sección vuelve a la lista.",
    "Open and close panels.": "Abre y cierra los paneles.",
    "More lists only the functions that did not fit, plus the language and theme when they do not fit. Each button there does the same as its button on the controls; on a wide screen everything fits and More disappears.": "Más lista solo las funciones que no cupieron, y también el idioma y el tema cuando no caben. Cada botón hace lo mismo que su botón en los controles; en una pantalla ancha todo cabe y Más desaparece.",
    "Open More for the missing functions.": "Abre Más para las funciones que faltan.",
    "The arrows move blocks in Quadrants mode and stay off outside it; the middle button turns Quadrants on and off. With the camera open, the left arrow starts and stops live processing.": "Las flechas mueven bloques en modo Cuadrantes y quedan desactivadas fuera de él; el botón central enciende y apaga Cuadrantes. Con la cámara abierta, la flecha izquierda inicia y detiene el procesamiento en vivo.",
    "Use the arrow pad.": "Usa el pad de flechas.",
    "All controls live in one place: the arrow pad and a grid of buttons. Functions that do not fit move to More. Voice, Segmentation, Quantization and External AI live in Settings, each with its own switch.": "Todos los controles viven en un solo lugar: el pad de flechas y una rejilla de botones. Las funciones que no caben pasan a Más. Voz, Segmentación, Cuantización e IA Externa están en Configuración, cada una con su interruptor.",
    "The controls and More": "Los controles y Más",
    "The Help button opens a quick guide with a list of all the functions.": "El botón de Ayuda abre una guía rápida con una lista de todas las funciones.",
    "Press Camera: the live camera opens and processes what it sees. Press Camera again to close it and keep the picture. The camera is optional — with no camera or permission, HandSight tells you and the photo options keep working.": "Pulsa Cámara: la cámara en vivo se abre y procesa lo que ve. Pulsa Cámara otra vez para cerrarla y quedarte con la imagen. La cámara es opcional — sin cámara o permiso, HandSight te avisa y las opciones de foto siguen funcionando.",
    "The simulated sensor output: the reference image reduced to the chosen brightness levels and smoothed by the median filter, updated whenever the settings or the image change. With Quantization off, this panel shows the untouched photograph instead. With Colourise on, every level carries the real colour of that part of the photograph; with Colourise off, the panel is gray levels only. Press and hold on the image to hear the brightness level under the pointer as a musical note: level 1, the darkest, plays C (do), then D (re), E (mi) and so on up the scale. Drag to glide between notes; release to stop. With this panel focused, the arrow keys move between blocks while Quadrants is on. With Spatial audio on, the note also moves to the side that matches the position of the probe on this panel. The Automatic reading switch plays the same notes by itself, on the selected block or on the whole picture: in line mode the probe sweeps the area row by row, one kernel high per line with a short pause between lines, at the speed set in the settings; in column mode a centred strip is split into equally spaced columns and all the probes descend together.": "La salida simulada del sensor: la imagen de referencia reducida a los niveles de brillo elegidos y suavizada por el filtro de la mediana, actualizada siempre que cambien los ajustes o la imagen. Con la Cuantización desactivada, este panel muestra la fotografía sin tocar. Con el Color activado, cada nivel lleva el color real de esa parte de la fotografía; con el Color desactivado, el panel muestra solo los niveles de gris. Mantén pulsado en la imagen para oír el nivel de brillo bajo el puntero como una nota musical: el nivel 1, el más oscuro, toca do, luego re, mi, y así por la escala. Arrastra para pasar de nota en nota; suelta para parar. Con este panel enfocado, las flechas cambian de bloque con Cuadrantes activado. Con el Audio espacial activado, la nota también va hacia el lado que corresponde a la posición de la sonda en este panel. El interruptor de la Lectura automática toca las mismas notas solo, en el bloque seleccionado o en la imagen entera: en modo por filas la sonda barre el área fila a fila, con una fila del alto del kernel y una pausa corta entre filas, a la velocidad marcada en los ajustes; en modo por columnas una franja vertical centrada se divide en columnas igualmente espaciadas y todas las sondas bajan a la vez.",
    "Choose a subject by touch. The X on a subject returns to this list; the X on this list, or Escape, closes Help.": "Elige un tema tocándolo. La X en un tema vuelve a esta lista; la X en esta lista, o Escape, cierra la Ayuda.",
    "Choose a section by touch. The X on a section returns to this list; the X on this list, or Escape, closes Settings.": "Elige una sección tocándola. La X en una sección vuelve a esta lista; la X en esta lista, o Escape, cierra Ajustes.",
    "Choose a language by touch: the choice is applied at once and this panel closes. The X or Escape closes it without changing anything.": "Elige un idioma tocándolo: la elección se aplica al momento y este panel se cierra. La X o Escape lo cierra sin cambiar nada.",
    "Functions that did not fit on the controls. The X or Escape closes this panel.": "Funciones que no cupieron en los controles. La X o Escape cierra este panel.",
    "More controls": "Más controles",
    "More": "Más",
    "Close": "Cerrar",
    "Review": "Revisión",
    "Voice": "Voz",
    "Reading": "Lectura",
    "Block": "Bloque",
    "Image": "Imagen",
    // Las acciones de los botones: lo que hace el toque (el lector de
    // pantalla dice el nombre del botón, la app dice lo que hace).
    "Add image": "Añadir imagen",
    "Up": "Arriba",
    "Down": "Abajo",
    "Left": "Izquierda",
    "Right": "Derecha",
    "Camera": "Cámara",
    "LIVE": "EN VIVO",
    "SIM": "SIM",
    // Language selector
    "Interface language": "Idioma de la interfaz",
    // La nota del card del idioma, cuando abre dentro del welcome.
    "Touch a language to choose it. The choice is applied right away and this card closes.":
      "Toca un idioma para elegirlo. La elección se aplica al instante y este card se cierra.",
    // ===== Bienvenida =====
    // La página 1 está escrita en el sentido de la UTILIDAD: cada línea dice
    // lo que la persona puede hacer, no lo que tiene la app. El título es
    // una invitación corta, con el mismo tono que el inglés ("Meet HandSight").
    "Meet HandSight": "Conoce HandSight",
    "HandSight turns pictures into sound — with a photo you already have, or with the camera.":
      "HandSight convierte las imágenes en sonido — con una foto que ya tienes, o con la cámara.",
    // La tarjeta de Ayuda dentro del welcome.
    "Explore by touch": "Explora con el tacto",
    "Hear what is in the picture": "Escucha lo que hay en la imagen",
    "Touch any point of the picture and hear the tone of that spot, so you can tell what is light and what is dark without seeing it.":
      "Toca cualquier punto de la imagen y escucha el tono de ese sitio: así sabes qué es claro y qué es oscuro sin necesidad de ver.",
    "Get closer to a part": "Acerca una parte",
    "Split the picture into blocks and enlarge the one you touch, so you can walk through the picture and make out the details.":
      "Divide la imagen en bloques y amplía el que toques: así recorres la imagen y distingues los detalles con más facilidad.",
    "Let the picture read itself": "Escucha la imagen entera",
    "The sweep reads the whole picture by itself, line by line, so you can listen with your hands free.":
      "El barrido lee la imagen entera por sí solo, línea a línea, para que escuches con las manos libres.",
    "Shoot what is in front of you": "Fotografía lo que tienes delante",
    "Open the live camera and hear what it sees as you move; when you close it, the picture stays on the screen.":
      "Abre la cámara en vivo y escucha lo que ve mientras te mueves; cuando la cierres, la imagen se queda en la pantalla.",
    "Help when you need it": "Ayuda cuando la necesites",

    // ===== Términos de uso =====
    "Terms of use": "Términos de uso",
    "Safety and privacy": "Seguridad y privacidad",
    "Read before you start. This notice stays available in Help.":
      "Lee antes de empezar. Este aviso queda disponible en la Ayuda.",
    "Safety": "Seguridad",
    "HandSight is in testing, and it is a perception simulation: it turns pictures into sound so that you can hear what a picture holds. What it tells you is a reading of that picture — it can be wrong, and it does not see the world around you. Do not use it in emergencies or for medical decisions.":
      "HandSight está en prueba y es una simulación de percepción: convierte las imágenes en sonido para que escuches lo que contiene una imagen. Lo que te dice es una lectura de esa imagen — puede estar equivocada, y no ve el mundo a tu alrededor. No lo uses en emergencias ni para decisiones médicas.",
    "HandSight is not a mobility aid. Keep using your cane, your guide dog or any other resource you rely on, and keep your own judgement: the sweep, the tone and the voice never tell you to move, and they never replace what you use to get around safely. Never use HandSight to cross streets, to orient yourself, or to detect obstacles.":
      "HandSight no es una ayuda a la movilidad. Sigue usando tu bastón, tu perro guía o cualquier otro recurso del que dependas, y conserva tu propio criterio: el barrido, el tono y la voz nunca te dicen que te muevas, y nunca sustituyen lo que usas para moverte con seguridad. Nunca uses HandSight para cruzar calles, orientarte o detectar obstáculos.",
    "The live camera processes what the camera sees on this device, and the picture is taken when you close it. It is not an obstacle detector: it tells you what it sees, not where the ground is or what is in your way.":
      "La cámara en vivo procesa lo que ve la cámara en este aparato, y la foto se toma cuando la cierras. No detecta obstáculos: te dice lo que ve, no dónde está el suelo ni qué tienes en el camino.",
    "AI can be wrong. Keep the sounds around you audible — do not use headphones that block them — and do not rely on HandSight for anything that really matters.":
      "La IA puede equivocarse. Mantén audibles los sonidos del ambiente — no uses auriculares que los bloqueen — y no bases en HandSight las decisiones que de verdad importan.",
    "Privacy": "Privacidad",
    "The picture and the processing stay in this browser, and the camera video is processed here too: nothing is sent away.":
      "La imagen y el procesamiento quedan en este navegador, y el vídeo de la cámara también se procesa aquí: no se envía nada.",
    "The only exception is AI Review: when you tap Analyse image, a reduced copy goes to the AI service you configured, with the endpoint and the key you gave. HandSight has no account, stores no photo on a server and ships no key of its own.":
      "La única excepción es Revisión IA: cuando pulsas Analizar imagen, una copia reducida va al servicio de IA que configuraste, con el endpoint y la clave que diste. HandSight no tiene cuenta, no guarda tus fotos en un servidor y no incluye ninguna clave propia.",
    "I have read the notice and agree to the terms.":
      "He leído el aviso y acepto los términos.",

    // ===== Las descripciones largas de los paneles =====
    // Son las frases que explican un panel entero. Se quedaban en inglés (la
    // pasada de traducción solo cambia las frases que conoce), y quien no ve
    // la pantalla es quien más las necesita.
    "Turns the function on or off. The settings of each function are in the Settings panel.":
      "Activa o desactiva la función. Los ajustes de cada función están en el panel de Ajustes.",
    "Choose the backbone that runs the 150 ADE20K classes. MSCAN-S is the default and the lightest that is still as precise as the SegFormer-B3; MSCAN-L is the most precise; MSCAN-T is the fastest and the smallest. Every option is 17, 53, 106 or 187 MB and loads as soon as the app opens, staying cached for offline use; changing it analyses the photograph again.":
      "Elige el backbone que ejecuta las 150 clases de ADE20K. MSCAN-S es el predeterminado, y el más ligero que sigue siendo tan preciso como SegFormer-B3; MSCAN-L es el más preciso; MSCAN-T es el más rápido y el más pequeño. Cada opción pesa 17, 53, 106 o 187 MB y se carga en cuanto se abre la app, quedando guardada para el uso sin conexión; al cambiarla se analiza la foto otra vez.",
    "When on, the probe reads by itself: the selected block if there is one, the whole picture otherwise. In the line sweep it crosses the area line by line, playing the gray level under it; the Vertical step slider sets the distance between scan lines as a percentage of the block height, and the first line is always read at the top. In column mode — the default — a centred vertical strip is split into equally spaced columns, and every column has a probe that descends at the same time as the others: each one plays its own note, comes from its own side, and sounds as loud as the brightness of the point; only the central column says the class it recognizes. The Probes slider sets how many columns the strip has, and it is always an odd number, so one probe sits exactly on the centre; the Strip width slider sets how wide the strip is, in quadrants of the picture — one quadrant is one block of the grid, so with a block selected it fills that whole block, and without a selection it goes from the middle third of the grid to the whole area. It reads the area once; if Auto-advance blocks is on, it then moves to the next block, and if Loop is on the cycle starts again: with a block selected and Auto-advance on, the whole picture is one cycle, so the loop waits for the last block and then starts again from the first. In column mode, Class notes replaces the continuous brightness reading: each probe plays its own note only when the class under it changes, and the Note length slider sets how long that note lasts; it needs the segmentation mask on. Pressing Esc stops it. The panel below shows the estimated reading time. With the live camera open, the reading works in column mode: the probes descend the live frame, and only the strip of the probes is quantized, so the camera keeps its rate; in line mode the reading waits for the picture, because the line sweep needs the whole image.":
      "Cuando está activado, la sonda lee sola: el bloque seleccionado, si hay uno, y la imagen entera en caso contrario. En el barrido por filas recorre el área fila a fila, tocando el nivel de gris que hay debajo; el control Paso vertical fija la distancia entre las líneas de barrido como porcentaje de la altura del bloque, y la primera línea se lee siempre arriba. En modo por columnas — el predeterminado — una franja vertical centrada se divide en columnas igualmente espaciadas, y cada columna tiene una sonda que baja al mismo tiempo que las demás: cada una toca su nota, viene de su lado, y suena con el volumen del brillo de ese punto; solo la columna central dice la clase que reconoce. El control Sondas fija cuántas columnas tiene la franja, y siempre es un número impar, para que una sonda quede exactamente en el centro; el control Ancho de la franja fija lo ancha que es, en cuadrantes de la imagen — un cuadrante es un bloque de la rejilla, así que, con un bloque seleccionado, llena ese bloque entero, y sin selección va del tercio central de la rejilla hasta el área entera. Lee el área una vez; si Avance automático de bloques está activado, pasa después al bloque siguiente, y si Repetir está activado el ciclo vuelve a empezar: con un bloque seleccionado y el avance automático activado, la imagen entera es un ciclo, así que el ciclo espera al último bloque y vuelve a empezar por el primero. En modo por columnas, las Notas de clase sustituyen a la lectura continua del brillo: cada sonda toca su nota solo cuando cambia la clase que hay debajo, y el control Duración de la nota fija cuánto dura esa nota; necesita la máscara de segmentación activada. Pulsar Esc la detiene. El panel de abajo muestra el tiempo estimado de lectura. Con la cámara en vivo abierta, la lectura funciona en modo Columna: las sondas bajan por el fotograma en vivo, y solo la franja de las sondas se cuantiza, para que la cámara mantenga su cadencia; en modo por filas la lectura espera a la imagen, porque el barrido por filas necesita la imagen entera.",
    "The manual is here. Tap the ? in the top corner to open Help and read the tutorial.":
      "El manual está aquí. Pulsa el ? de la esquina superior para abrir la Ayuda y leer el tutorial.",
    "First steps": "Primeros pasos",
    "Start": "Empezar",
    "Back": "Volver",
    "Continue": "Continuar",
    "Enter HandSight": "Entrar en HandSight",
    "Close": "Cerrar",
    // El card del idioma: el título y la nota del panel.
    "Language": "Idioma",
    // Kept as-is in every language
    "Ctrl + V": "Ctrl + V",
    "https://example.com/image.jpg": "https://example.com/image.jpg",

    // Header
    "Switch to light theme": "Cambiar al tema claro",

    // Intro paragraph

    // ===== 06 AI review =====
    "AI review": "Revisión IA",
    "Help: External AI": "Ayuda: IA externa",

    // ===== AI review panel (built by JS) =====

    "API key": "Clave de la API",
    "Endpoint": "Endpoint",
    "Full OpenAI-compatible address, for chat completions.":
      "Dirección completa, compatible con OpenAI, para chat completions.",
    "Optional. Leave it empty for a local server without a key.":
      "Opcional. Déjala vacía para un servidor local sin clave.",
    "Clear key": "Borrar clave",
    "Model": "Modelo",
    "Free text. It must be a model that reads images.":
      "Texto libre. Debe ser un modelo que lea imágenes.",
    "Advanced": "Avanzado",
    "Optional JSON object, merged into the request body.":
      "Objeto JSON opcional, fusionado en el cuerpo de la petición.",
    "model-name": "nombre-del-modelo",
    "Optional": "Opcional",
    "Classes": "Clases",
    "Analyse image": "Analizar imagen",
    "Show mask": "Mostrar máscara",
    "Show AI mask": "Mostrar la máscara de la IA",
    "Regions found": "Regiones encontradas",
    "The photo goes to the service you set, at the endpoint you wrote, with the key you give. Nothing else leaves this browser, and the local segmentation keeps working on its own with no key and no network.":
      "La foto va al servicio que configures, en el endpoint que escribas, con la clave que tú dés. Nada más sale de este navegador, y la segmentación local sigue funcionando sola, sin clave y sin red.",
    "sends a reduced copy of the photo to the OpenAI-compatible service you set — the endpoint, the optional key and the model are yours — and gets back a spoken description plus the outlines of the regions of the image. The answer is drawn as its own mask, kept apart from the local SegNeXt one, so the two can be compared and each can be turned on or off. The endpoint and the key stay in this browser and no key ships with the app. The app has no backend: if the service does not allow calls from the browser (CORS), the panel says so and nothing is sent anywhere else. The local segmentation keeps working with no key and no network. The outline quality varies with the model and with the picture: this section is where that is judged.":
      "envía una copia reducida de la foto al servicio compatible con OpenAI que configures — el endpoint, la clave opcional y el modelo son tuyos — y recibe una descripción hablada y los contornos de las regiones de la imagen. La respuesta se dibuja como su propia máscara, separada de la máscara local con SegNeXt, para que ambas puedan compararse y encenderse o apagarse cada una. El endpoint y la clave se quedan en este navegador y ninguna clave viene con la app. La app no tiene backend: si el servicio no permite llamadas desde el navegador (CORS), el panel lo dice y nada se envía a otro lugar. La segmentación local sigue funcionando sin clave y sin red. La calidad del contorno varía con el modelo y con la foto: esta sección es donde se juzga.",

    // ===== Pantalla: llenar el escenario =====
    "Display": "Pantalla",
    "Help: display": "Ayuda: pantalla",
    "Display.": "Pantalla.",
    "Screen fill makes the picture and the live camera cover the whole canvas, cropping the excess at the edges instead of leaving bands around them. It is on by default. The grid, the probe and the automatic reading keep working on exactly the same parts of the picture. Off shows the whole picture fitted inside the canvas. The choice is saved for the next visit.":
      "El relleno de pantalla hace que la imagen y la cámara en vivo cubran todo el lienzo, recortando lo que sobra en los bordes en lugar de dejar franjas alrededor. Viene activado por defecto. La cuadrícula, la sonda y la lectura automática siguen trabajando exactamente sobre las mismas partes de la imagen. Desactivado muestra la imagen entera encajada en el lienzo. La elección se guarda para la próxima visita.",
    "Screen fill": "Relleno de pantalla",
    "When on, the picture and the live camera cover the whole canvas: they are enlarged until both sides fill the stage, and the excess is cropped at the edges. When off, the whole picture is fitted inside the canvas with bands around it. It is on by default, applies to the still image and to the camera, and the choice is saved for the next visit.":
      "Cuando está activado, la imagen y la cámara en vivo cubren todo el lienzo: se amplían hasta que ambos lados llenan el escenario, y lo que sobra se recorta en los bordes. Cuando está desactivado, la imagen entera se encaja en el lienzo con franjas alrededor. Viene activado por defecto, se aplica a la imagen fija y a la cámara, y la elección se guarda para la próxima visita.",
    "On by default. Applies to the picture and to the live camera. The choice stays saved for the next visit.":
      "Activado por defecto. Se aplica a la imagen y a la cámara en vivo. La elección se guarda para la próxima visita.",

    // 01 Source image
    "Source image": "Imagen de origen",
    "Help: source image": "Ayuda: imagen de origen",
    "Source image.": "Imagen de origen.",
    "Choose the photo to analyse: drag a file here, click to browse, or paste a direct image URL. Dropping the file anywhere on the window works too, and so does":
      "Elige la foto que quieres analizar: arrastra un archivo aquí, haz clic para examinar o pega una URL directa de imagen. Soltar el archivo en cualquier punto de la ventana también funciona, igual que",
    "with an image copied to the clipboard — handy for screenshots, and neither opens the system file dialog. It keeps its own resolution and is fitted into the canvas without being stretched or cropped. In Settings, Display, Screen fill (on by default) makes the picture and the live camera cover the whole canvas, cropping the excess at the edges; turn it off to fit the whole picture.":
      "con una imagen copiada en el portapapeles — muy práctico para capturas de pantalla, y ninguno de los dos abre el diálogo de archivos del sistema. Conserva su propia resolución y se encaja en el lienzo sin estirarse ni recortarse. En Ajustes, Pantalla, Relleno de pantalla (activado por defecto) hace que la imagen y la cámara en vivo cubran todo el lienzo, recortando lo que sobra en los bordes; desactívalo para encajar la imagen entera.",
    "Drag your image here, or click to browse. You can also drop a file anywhere on the window or paste with Control V.":
      "Arrastra tu imagen aquí o haz clic para examinar. También puedes soltar un archivo en cualquier punto de la ventana o pegarlo con Control + V.",
    "Drag your image here": "Arrastra tu imagen aquí",
    "or click to browse": "o haz clic para examinar",
    "Load from URL": "Cargar desde URL",
    "Paste a direct link to an image file. The server serving the image must allow cross-origin access.":
      "Pega un enlace directo a un archivo de imagen. El servidor que sirve la imagen debe permitir el acceso de origen cruzado.",
    "Load Image URL": "Cargar imagen desde URL",

    // 02 Quantization
    "Quantization": "Cuantización",
    "Quantization filter": "Filtro de cuantización",
    "Help: quantization": "Ayuda: cuantización",
    "applies the tone levels and smoothing to":
      "aplica los niveles de tono y el suavizado a",
    "; switch it off to compare with the original photograph.":
      "; desactívalo para comparar con la fotografía original.",
    "Colourise": "Color",
    "decides what the tone levels carry: on, each dot keeps the real colour of the photograph, so however many Levels you pick the hue stays true and only the brightness steps get coarser; off,":
      "decide lo que transportan los niveles de tono: activado, cada punto conserva el color real de la fotografía, así que elijas los Niveles que elijas el tono se mantiene fiel y solo los escalones de brillo se vuelven más bastos; desactivado,",
    "is plain gray levels.": "es solo niveles de gris.",
    "White balance": "Balance de blancos",
    "measures the colour cast of the lighting once per image and removes most of it, so clouds and white surfaces stop looking yellow or blue.":
      "mide el sesgo de color de la iluminación una vez por imagen y elimina la mayor parte, así las nubes y las superficies blancas dejan de verse amarillas o azules.",
    "Levels": "Niveles",
    "(2–12) sets how many luminance levels the image is reduced to: fewer levels look more abstract.":
      "(2–12) establece a cuántos niveles de luminancia se reduce la imagen: con menos niveles el aspecto es más abstracto.",
    "Kernel": "Kernel",
    "(1–15) is the size of the median filter window: bigger values remove more noise and soften edges.":
      "(1–15) es el tamaño de la ventana del filtro de mediana: los valores más altos eliminan más ruido y suavizan los bordes.",
    "Quadrants": "Cuadrantes",
    "(1, 4, 9, 16 or 25) overlays a selectable square grid on the reference image: 1 means no grid, and the others split it into 2×2, 3×3, 4×4 or 5×5 blocks. Every block keeps the same proportion as the whole picture.":
      "(1, 4, 9, 16 o 25) superpone una cuadrícula cuadrada seleccionable sobre la imagen de referencia: 1 significa sin cuadrícula, y las demás opciones la dividen en bloques de 2×2, 3×3, 4×4 o 5×5. Cada bloque mantiene la misma proporción que la imagen completa.",
    "When off, panel B is shown in gray levels only. When on, the tone levels carry the real colour of every pixel, so however many Levels you choose the hue stays true and only the brightness steps get coarser. The colour name and swatch are only shown while this switch is on. The tone reading is never affected: it always uses the brightness of each point.":
      "Desactivado, el panel B se muestra solo en niveles de gris. Activado, los niveles de tono llevan el color real de cada píxel, así que elijas los Niveles que elijas el tono se mantiene fiel y solo los escalones de brillo se vuelven más bastos. El nombre y la muestra del color solo se muestran mientras este interruptor está activado. La lectura del tono nunca se ve afectada: siempre usa el brillo de cada punto.",
    "When on, the colour cast of the lighting is measured once per image and most of it is removed, so white surfaces and gray clouds stop looking yellow or blue and the spoken colour names match what the eye expects. Part of the correction is kept back so a scene that is genuinely blue or green keeps its own balance. Switch it off to keep the photograph exactly as it was captured. The tone reading is never affected: it always uses the brightness of each point.":
      "Activado, el sesgo de color de la iluminación se mide una vez por imagen y se elimina la mayor parte, así las superficies blancas y las nubes grises dejan de verse amarillas o azules y los nombres de color pronunciados coinciden con lo que espera el ojo. Se reserva parte de la corrección para que una escena realmente azul o verde mantenga su propio equilibrio. Desactívalo para conservar la fotografía exactamente como se capturó. La lectura del tono nunca se ve afectada: siempre usa el brillo de cada punto.",
    "How many brightness levels the image is reduced to, from 2 to 12. Fewer levels make the image more abstract; more levels keep more detail. With Colourise on the real colours survive at any setting; with it off the image is gray levels only.":
      "A cuántos niveles de brillo se reduce la imagen, de 2 a 12. Con menos niveles la imagen es más abstracta; con más niveles se conserva más detalle. Con Color activado los colores reales se mantienen en cualquier ajuste; desactivado, la imagen es solo niveles de gris.",
    "Larger kernel values remove more noise and soften the edges.":
      "Los valores de kernel más altos eliminan más ruido y suavizan los bordes.",
    "Divides the reference image into selectable blocks. Choose 1 for no grid, or 4, 9, 16 or 25 blocks arranged as 2 by 2, 3 by 3, 4 by 4 or 5 by 5 so every block keeps the image proportion. Select a block to enlarge that area in HandSight Perception; select it again to restore the full image.":
      "Divide la imagen de referencia en bloques seleccionables. Elige 1 para no tener cuadrícula, o 4, 9, 16 o 25 bloques dispuestos de 2 por 2, 3 por 3, 4 por 4 o 5 por 5, de modo que cada bloque conserva la proporción de la imagen. Selecciona un bloque para ampliar esa zona en Percepción HandSight; selecciónalo de nuevo para recuperar la imagen completa.",
    // El volumen del tono
    "Tone volume": "Volumen del tono",
    "(0–100%) sets how loud the tone is: it changes the tone of the probe, the voices of the column mode and the class notes, and the automatic reading uses the same volume.":
      "(0–100%) establece cómo de fuerte es el tono: cambia el tono de la sonda, las voces del modo por columnas y las notas de clase, y la lectura automática usa el mismo volumen.",
    "How loud the tone is, from 0 to 100 per cent. It changes the tone of the probe, the voices of the column mode and the class notes; the automatic reading uses the same volume.":
      "Cómo de fuerte es el tono, de 0 a 100 por ciento. Cambia el tono de la sonda, las voces del modo por columnas y las notas de clase; la lectura automática usa el mismo volumen.",

    // 04 Automatic reading
    "Automatic reading": "Lectura automática",
    "Read automatically": "Leer automáticamente",
    "Help: automatic reading": "Ayuda: lectura automática",
    "Automatic reading.": "Lectura automática.",
    in: "en",
    "Auto-advance blocks": "Avance automático de bloques",
    "Vertical step": "Paso vertical",
    "Speed": "Velocidad",
    "Column mode": "Modo columna",
    "When on, a centred vertical strip of the area is split into equally spaced columns and every column has a probe. All the probes descend at the same time, aligned: each one plays its own note (the first is C, the second D, and so on), comes from its own side, and sounds as loud as the brightness of the point. Only the central column says the class it recognizes. The Vertical step slider does not apply to this mode.":
      "Activado, una franja vertical centrada del área se divide en columnas equiespaciadas y cada columna tiene una sonda. Todas las sondas bajan al mismo tiempo, alineadas: cada una toca su propia nota (la primera es Do, la segunda Re, y así sucesivamente), viene de su propio lado, y suena con el volumen del brillo del punto. Solo la columna central dice la clase que reconoce. El deslizador Paso vertical no se aplica a este modo.",
    "Probes": "Sondas",
    "How many columns the strip is split into, and so how many probes descend together. The number is always odd, so one probe sits exactly on the centre of the strip: that one is the reference, and it is the one that says the class, the colour and the level. More probes give a finer map of the strip.":
      "En cuántas columnas se divide la franja, y por tanto cuántas sondas bajan juntas. El número siempre es impar, así que una sonda queda exactamente en el centro de la franja: esa es la referencia, y es la que dice la clase, el color y el nivel. Más sondas dan un mapa más fino de la franja.",
    "Strip width": "Ancho de la franja",
    "How wide the centred strip is, measured in quadrants of the picture. A quadrant is one block of the grid, so with a block selected one quadrant fills that whole block, and the strip is the block itself; without a selection it is the grid's own share of the width, from the middle third of a 3 by 3 grid to the whole area. The widest value follows the quadrant count: with 9 quadrants it is 3, with 1 quadrant it is 1. The strip never leaves the area being read.":
      "Cuán ancha es la franja centrada, medida en cuadrantes de la imagen. Un cuadrante es un bloque de la cuadrícula, así que con un bloque seleccionado un cuadrante llena ese bloque entero, y la franja es el propio bloque; sin selección, es la parte del ancho que le corresponde a la cuadrícula, desde el tercio central de una cuadrícula de 3 por 3 hasta el área completa. El valor más ancho sigue la cantidad de cuadrantes: con 9 cuadrantes es 3, con 1 cuadrante es 1. La franja nunca sale del área que se está leyendo.",
    "Class notes": "Notas de clase",
    "When on, the probes stop reading the brightness continuously: each probe plays its own note only when the class under it changes, as a short note. It needs the segmentation mask on, because the class comes from the mask.":
      "Activado, las sondas dejan de leer el brillo de forma continua: cada sonda toca su propia nota solo cuando cambia la clase que tiene debajo, como una nota corta. Necesita la máscara de segmentación activada, porque la clase viene de la máscara.",
    "Note length": "Duración de la nota",
    "How long the note of each probe lasts when the class under it changes, from 100 to 2000 milliseconds.":
      "Cuánto dura la nota de cada sonda cuando cambia la clase que tiene debajo, de 100 a 2000 milisegundos.",
    "The class notes need the segmentation mask on.":
      "Las notas de clase necesitan la máscara de segmentación activada.",
    "Loop": "Repetir",
    "When on, the cycle starts again after a pause of 200 milliseconds. With a block selected and Auto-advance blocks on, one cycle is the whole picture: the loop waits for the last block and then starts again from the first, instead of reading the same block over and over. Without a selection, or in column mode, the reading starts again on the same area. It takes precedence over Auto-advance blocks when there is no block to move to. It can be changed at any time, even while automatic reading is off; the setting takes effect when the reading ends.":
      "Activado, el ciclo vuelve a empezar después de una pausa de 200 milisegundos. Con un bloque seleccionado y el Avance automático de bloques activado, un ciclo es la imagen completa: Repetir espera al último bloque y solo entonces empieza de nuevo desde el primero, en lugar de leer el mismo bloque sin parar. Sin selección, ou en el modo columna, la lectura vuelve a empezar en la misma área. Tiene precedencia sobre Avance automático de bloques: el área que se lee no cambia. Se puede cambiar en cualquier momento, incluso con la lectura automática desactivada; el ajuste surte efecto cuando termina la lectura.",
    "When on, after finishing automatic reading of a block, automatically selects the next block (left to right, top to bottom) and continues reading. It can be changed at any time, even while automatic reading is off; the setting takes effect when a block finishes.":
      "Activado, después de terminar la lectura automática de un bloque, selecciona automáticamente el bloque siguiente (de izquierda a derecha y de arriba abajo) y sigue leyendo. Se puede cambiar en cualquier momento, incluso con la lectura automática desactivada; el ajusto surte efecto cuando termina un bloque.",
    "How many pixels the automatic probe reads per second. Lower values are slower and easier to follow; higher values sweep the image faster.":
      "Cuántos píxeles lee la sonda automática por segundo. Los valores más bajos son más lentos y más fáciles de seguir; los más altos recorren la imagen más rápido.",
    "Vertical step as a percentage of the block height. 1% means the probe moves to the next line immediately; higher values skip lines for a faster but coarser sweep. The first line is always read.":
      "Paso vertical como porcentaje de la altura del bloque. Un 1% significa que la sonda pasa a la línea siguiente de inmediato; los valores más altos se saltan líneas para un barrido más rápido pero más basto. La primera línea siempre se lee.",
    "Per block": "Por bloque",
    "All 9 blocks": "Los 9 bloques",
    "Estimated time to read the area once, and all the blocks together, based on the speed, the kernel and the number of quadrants.":
      "Tiempo estimado para leer el área una vez y todos los bloques juntos, según la velocidad, el kernel y el número de cuadrantes.",

    // 05 Voice guidance
    "Voice guidance": "Guía por voz",
    "Voice guidance.": "Guía por voz.",
    "Help: voice guidance": "Ayuda: guía por voz",
    "Turns all spoken feedback on or off; the tone reading is not affected, and the individual options keep their settings while it is off. Choose what the browser speaks while the probe moves across":
      "Activa o desactiva toda la respuesta hablada; la lectura de tonos no se ve afectada y las opciones individuales conservan sus ajustes mientras está desactivada. Elige lo que el navegador pronuncia mientras la sonda se mueve por",
    "and while automatic reading scans the image.":
      "y mientras la lectura automática recorre la imagen.",
    "Spatial audio": "Audio espacial",
    ", the first option, is not spoken guidance: it moves the tone to the side that matches where the probe is, so the left edge of":
      ", la primera opción, no es guía hablada: mueve el tono hacia el lado que corresponde a la posición de la sonda, así el borde izquierdo de",
    "sounds on the left ear and the right edge on the right — headphones make it clearer, and the pitch still carries the brightness level. It works whether or not the spoken guidance is on. A value is announced only when it changes. When several values change together, they are spoken in this order: quadrant, brightness level, class, class confidence, then color. Selecting or deselecting a block in":
      "suena en el oído izquierdo y el borde derecho en el derecho: los auriculares lo dejan más claro, y la altura de la nota sigue llevando el nivel de brillo. Funciona tanto si la guía hablada está activada como si no. Un valor solo se anuncia cuando cambia. Cuando varios valores cambian a la vez, se pronuncian en este orden: cuadrante, nivel de brillo, clase, confianza de la clase y, por último, color. Al seleccionar o deseleccionar un bloque en",
    "is also announced. When the class or the selected block changes, the sentence in progress is cut so the new value is heard at once. Use":
      "también se anuncia. Cuando cambia la clase o el bloque seleccionado, la frase en curso se interrumpe para que el nuevo valor se oiga de inmediato. Usa",
    "Speech rate": "Velocidad de voz",
    "to make the words faster or slower, and":
      "para que las palabras vayan más rápido o más despacio, y",
    "Voice volume": "Volumen de la voz",
    "to make the spoken guidance louder or quieter — the tone keeps its own volume. Voice availability depends on the browser and the system voices installed.":
      "para que la guía hablada suene más alta o más baja: el tono mantiene su propio volumen. La disponibilidad de voces depende del navegador y de las voces instaladas en el sistema.",
    "LOADING": "CARGANDO",
    "How loud the spoken guidance is, from 0 to 100 per cent. It changes every sentence the app speaks; the tone keeps its own volume.":
      "El volumen de la guía hablada, de 0 a 100 por ciento. Cambia todas las frases que la app dice; el tono mantiene su propio volumen.",
    "Turns all spoken guidance on or off. The tone reading is not affected. The individual options keep their settings while guidance is off.":
      "Activa o desactiva toda la guía hablada. La lectura de tonos no se ve afectada. Las opciones individuales conservan sus ajustes mientras la guía está desactivada.",
    "When on, the tone comes from the side that matches the point being read: the left edge of panel B sounds on the left, the right edge on the right, and the middle of the panel in the centre. Headphones give the clearest effect; with speakers it is weaker. The pitch of the note still carries the brightness level, so position and level stay separate information. When off, every tone is centred as before.":
      "Activado, el tono viene del lado que corresponde al punto que se lee: el borde izquierdo del panel B suena a la izquierda, el borde derecho a la derecha y el centro del panel en el centro. Los auriculares dan el efecto más claro; con altavoces es más débil. La altura de la nota sigue llevando el nivel de brillo, así la posición y el nivel son informaciones separadas. Desactivado, cada tono se centra como antes.",
    "Read quadrants": "Leer cuadrantes",
    "Read color": "Leer color",
    "Read brightness level": "Leer nivel de brillo",
    "Read class": "Leer clase",
    "Read class confidence": "Leer confianza de la clase",
    "Say control states": "Decir estados de los controles",
    "Speaks the name and the state of a switch when it changes — for example “Camera, on” — and says which panel is open. It waits for the screen reader to finish, so the two voices never talk over each other, and it only says what the screen reader cannot know.":
      "Dice el nombre y el estado de un interruptor cuando cambia — por ejemplo “Cámara, activada” — y dice en qué panel está. Espera a que el lector de pantalla termine, para que las dos voces nunca se pisen, y sólo dice lo que el lector de pantalla no puede saber.",
    "Live processing": "Procesamiento en directo",
    "Speed of the spoken words, from half speed to three times the normal speed.":
      "Velocidad de las palabras pronunciadas, desde la mitad hasta el triple de la velocidad normal.",
    "Each enabled option is spoken while the image is explored, as long as Voice guidance is on. Repeated values are skipped, but a value is spoken again after it changes. Class confidence is spoken as a number only. Spatial audio, the first option in this panel, is separate from the spoken guidance: it only moves the tone to the left or the right, and works with Voice guidance off as well.":
      "Cada opción activada se pronuncia mientras se explora la imagen, siempre que la Guía por voz esté activada. Los valores repetidos se omiten, pero un valor se vuelve a pronunciar cuando cambia. La confianza de la clase se pronuncia solo como un número. El Audio espacial, la primera opción de este panel, es independiente de la guía hablada: solo mueve el tono a la izquierda o a la derecha, y funciona también con la Guía por voz desactivada.",

    // ===== 06 La imagen =====
    "The picture": "La imagen",
    "The picture.": "La imagen.",
    "This is the image turned into a simulated sensor output, at the photo's own resolution: reduced to the chosen brightness levels and smoothed by the median filter. Everything you hear — the tone, the reading, the mask and the voice — measures this picture.":
      "Esta es la imagen transformada en una simulación de salida de sensor, en la resolución de la propia foto: reducida a los niveles de brillo elegidos y suavizada por el filtro de mediana. Todo lo que oyes — el tono, la lectura, la máscara y la voz — mide esta imagen.",
    "Load your own image.": "Carga tu propia imagen.",
    "In the Image panel: drag a file onto the drop area, click it to browse, or paste a direct image URL. Dropping a file anywhere on the window works too, and so does Ctrl + V with a screenshot on the clipboard. The picture keeps its own resolution and is fitted into the canvas without stretching or cropping.":
      "En el panel Imagen: arrastra un archivo a la zona de soltar, haz clic en ella para buscarlo, o pega una dirección directa de la imagen. Soltar un archivo en cualquier punto de la ventana también funciona, y también Ctrl + V con una captura de pantalla en el portapapeles. La imagen guarda su propia resolución y se encaja en el lienzo sin estirarse ni recortarse.",
    "Hear it.": "Escúchala.",
    "Press and hold anywhere on the picture to hear the brightness level at that point as a note: level 1, the darkest, plays C (do), then D (re), E (mi) and up the scale. Keep holding to sustain the note, drag to glide between levels, release to stop. With the picture focused, the arrow keys move the probe and play the same notes.":
      "Pulsa y mantén en cualquier punto de la imagen para oír el nivel de brillo de ese punto como una nota: el nivel 1, el más oscuro, toca C (do), luego D (re), E (mi) y así subiendo por la escala. Mantén para sostener la nota, arrastra para deslizar entre los niveles, suelta para parar. Con la imagen enfocada, las flechas mueven la sonda y tocan las mismas notas.",
    "Quadrants and reading.": "Cuadrantes y lectura.",
    "With Quadrants above 1, turn the mode on and pick a block to see that area enlarged; turn it off to bring the full picture back. Automatic reading, in the Reading panel, sweeps the notes for you line by line, while a block is selected.":
      "Con Cuadrantes por encima de 1, enciende el modo y elige un bloque para ver solo esa área ampliada; apaga el modo para traer la imagen entera de vuelta. La lectura automática, en el panel Lectura, barre las notas por ti, línea por línea, mientras haya un bloque seleccionado.",
    "Spatial audio.": "Audio espacial.",
    "With it on, in the Voice panel, the note follows the probe sideways: what is on the left of the picture is heard on the left, and what is on the right on the right.":
      "Con él encendido, en el panel Voz, la nota sigue a la sonda hacia los lados: lo que está a la izquierda de la imagen se oye por la izquierda, y lo que está a la derecha, por la derecha.",
    "Segmentation.": "Segmentación.",
    "The Segmentation panel names what is in the picture — the 150 classes of ADE20K — with the confidence of each, spoken as the probe moves. The mask is drawn by the SegNeXt, whose weights come with the app: nothing is downloaded and nothing is sent anywhere.":
      "El panel Segmentación pone nombre a lo que hay en la imagen — las 150 clases de ADE20K — con la confianza de cada una, dicha mientras la sonda se mueve. La máscara la dibuja la SegNeXt, cuyos pesos vienen con la app: nada se descarga y nada se envía a ningún sitio.",
    "Press and hold anywhere on": "Mantén pulsado en cualquier punto de",
    "is heard on the left, and what is on the right on the right.":
      "se oye por la izquierda, y lo que está a la derecha por la derecha.",
    "Reference image blocks": "Bloques de la imagen de referencia",
    "Select a block to enlarge": "Selecciona un bloque para ampliar",
    "Hold to hear the tone": "Mantén pulsado para oír el tono",
    "HandSight Perception": "Percepción HandSight",

    // Status line and footer
    "Created by": "Creado por",

    // 03 Segmentation (built by deeplab.js)
    "Segmentation": "Segmentación",
    "External AI": "IA Externa",
    "Enable mask": "Activar máscara",
    "Help: segmentation": "Ayuda: segmentación",
    "overlays the detected classes on":
      "superpone las clases detectadas sobre",
    "and lets the class be spoken as the probe moves.":
      "y permite que la clase se pronuncie mientras la sonda se mueve.",
    "Describe the image": "Describir la imagen",
    "When a new segmentation arrives, speaks the classes the model found in the picture — for example, in the image there are sky, mountain and tree. Only the classes that pass the Min area and Confidence filters are named. The live camera and the training mode are not described.":
      "Cuando llega una segmentación nueva, pronuncia las clases que el modelo encontró en la imagen — por ejemplo, en la imagen hay cielo, montaña y árbol. Solo se dicen las clases que pasan los filtros de Área mínima y de Confianza. La cámara en vivo y el modo de entrenamiento no se describen.",
    "speaks the classes the model found when a new segmentation arrives — a spoken picture of the whole image, from the largest class to the smallest; it respects the Min area and Confidence filters and stays quiet on the live camera and during training.":
      "pronuncia las clases que el modelo encontró cuando llega una segmentación nueva — un retrato hablado de toda la imagen, de la clase mayor a la menor; respeta los filtros de Área mínima y de Confianza y se calla en la cámara en vivo y durante el entrenamiento.",
    "Backbone": "Backbone",
    "chooses which SegNeXt runs: they all know the same 150 ADE20K classes and differ in size and precision.":
      "elige qué SegNeXt se ejecuta: todos conocen las mismas 150 clases de ADE20K y se diferencian en tamaño y precisión.",
    "Opacity": "Opacidad",
    "sets how strongly the mask covers":
      "fija con qué fuerza cubre la máscara",
    "Min area": "Área mínima",
    "hides classes smaller than the chosen share of the image.":
      "oculta las clases menores que la fracción de imagen elegida.",
    "Confidence": "Confianza",
    "hides the whole class when the model is not sure enough about it.":
      "oculta la clase entera cuando el modelo no está suficientemente seguro de ella.",
    "Overall confidence": "Confianza general",
    "is the average confidence of the classes on the mask, with each class counting according to the area it covers. The model runs in a background worker, and its weights are kept for the offline use.":
      "es la confianza media de las clases que aparecen en la máscara, con cada clase pesando según el área que cubre. El modelo se ejecuta en un trabajador en segundo plano, y sus pesos quedan guardados para el uso sin conexión.",
    "When on, the detected classes are overlaid on panel B and spoken with audio guidance when the class changes. The model is loaded as soon as the app opens and its weights are kept for offline use.":
      "Activada, las clases detectadas se superponen sobre el panel B y se pronuncian con la guía de audio cuando cambia la clase. El modelo se carga en cuanto se abre la app y sus pesos quedan guardados para el uso sin conexión.",
    "Hide detected classes that occupy less than the selected percentage of the image.":
      "Oculta las clases detectadas que ocupan menos del porcentaje seleccionado de la imagen.",
    "Hide the whole class when its average confidence is below the selected threshold. A class the model is unsure about is removed as a whole, never in pieces.":
      "Oculta la clase entera cuando su confianza media está por debajo del umbral seleccionado. Una clase de la que el modelo no está seguro sale entera, nunca a trozos.",
    "The average confidence of the classes shown on the mask, weighted by the area each one covers.":
      "La confianza media de las clases que aparecen en la máscara, ponderada por el área que cubre cada una.",
    "The picture keeps its own resolution and becomes the reference in":
      "La imagen conserva su propia resolución y pasa a ser la referencia en",
    ". Dropping a file anywhere on the window works too, and so does":
      ". Soltar un archivo en cualquier punto de la ventana también funciona, igual que",

    // ===== 08 El tutorial: cómo colocar una imagen =====
    "How to add an image": "Cómo colocar una imagen",
    "Settings": "Configuración",
    "Help": "Ayuda",
    "Four steps, and the picture is on the screen.":
      "Cuatro pasos, y la imagen está en la pantalla.",
    "Press Image.":
      "Pulse Imagen.",
    "The Image button opens the file picker directly.":
      "El botón Imagen abre el selector de archivos directamente.",
    "Choose the photo.":
      "Elija la foto.",
    "Pick the file in the dialog. Dropping a file on the window and Ctrl + V work too.":
      "Elija el archivo en el diálogo. Soltar un archivo en la ventana y Ctrl + V también funcionan.",
    "Or use the camera.":
      "O use la cámara.",
    "The picture appears.":
      "La imagen aparece.",
    "Quadrants divides it into blocks, and the arrows walk through them.":
      "Cuadrantes la divide en bloques, y las flechas los recorren.",

    // Titles set as attributes while speech synthesis is missing
    "Speech synthesis is not available in this browser":
      "La síntesis de voz no está disponible en este navegador",

    // ===== Las flechas del control =====
    "Move selection left": "Mover la selección hacia la izquierda",
    "Open camera": "Abrir la cámara",
    "Capture image": "Capturar la imagen",
    // Las otras tres flechas: con ellas se recorren las listas (la de Ayuda,
    // la de Ajustes y la del idioma) y el nombre tiene que decir hacia dónde.
    "Move selection up": "Mover la selección hacia arriba",
    "Move selection down": "Mover la selección hacia abajo",
    "Move selection right": "Mover la selección hacia la derecha",
    // El nombre de la flecha sigue el trabajo que tiene ahora: fuera del modo
    // de cuadrantes la flecha mueve la sonda, y eso es lo que tiene que decir
    // el nombre.
    "Move probe up": "Mover la sonda hacia arriba",
    "Move probe down": "Mover la sonda hacia abajo",
    "Move probe left": "Mover la sonda hacia la izquierda",
    "Move probe right": "Mover la sonda hacia la derecha",
    // Dentro de un panel las flechas de arriba y de abajo llevan el foco.
    // Y las flechas que no tienen trabajo: el nombre dice por qué.
    "Not available with the camera on": "No disponible con la cámara encendida",
    "Start live processing": "Activar el procesamiento en vivo",
    "Stop live processing": "Detener el procesamiento en vivo",

    // ===== Los nombres de las regiones =====
    // Son los aria-label de los grupos: quien no ve la pantalla oye el
    // nombre de la zona en la que está. Vienen en inglés en el HTML y en el
    // JS, y la pasada de traducción los cambia si la frase está aquí.
    "Image controls": "Controles de la imagen",
    "Directional controls": "Controles de dirección",
    "Functions": "Funciones",
    "Settings sections": "Secciones de los ajustes",
    "Help subjects": "Temas de la ayuda",
    "Help: training": "Ayuda: entrenamiento",
    "Segmentation legend": "Leyenda de la segmentación",

    // ===== El modo de entrenamiento =====
    // El botón del menú, el panel, y los nombres que llevan las flechas
    // mientras el entrenamiento está encendido.
    "Training": "Entrenamiento",
    "Training mode": "Modo de entrenamiento",
    "Level": "Nivel",
    "Picture": "Imagen",
    "Beginner": "Principiante",
    "Intermediate": "Intermedio",
    "Advanced": "Avanzado",
    "Previous training picture": "Imagen de entrenamiento anterior",
    "Next training picture": "Siguiente imagen de entrenamiento",
    "Harder training level": "Nivel de entrenamiento más difícil",
    "Easier training level": "Nivel de entrenamiento más fácil",
    "Left and right change the picture. Up and down change the difficulty.":
      "La izquierda y la derecha cambian la imagen. La de arriba y la de abajo cambian la dificultad.",
    "The stage gets a picture made of flat geometric shapes — circles, squares, triangles, diamonds and rectangles — filled with different grays, so the tones have something to read. The mask is simulated: the shapes are known, so the app knows exactly what is under the probe without running a model. Three levels of difficulty: Beginner has one or two shapes and three tone levels, Intermediate has three or four shapes and five tone levels, and Advanced has five to seven shapes and eight tone levels, with grays that are closer together. The left and right arrows change the picture; the up and down arrows change the difficulty. Everything else works as usual: the automatic reading sweeps the picture, and the tones carry the brightness of each point.":
      "El escenario recibe una imagen hecha de formas geométricas planas — círculos, cuadrados, triángulos, rombos y rectángulos — rellenas de distintos grises, para que los tonos tengan algo que leer. La máscara es simulada: las formas se conocen, así que la aplicación sabe exactamente qué hay bajo la sonda sin ejecutar un modelo. Tres niveles de dificultad: Principiante tiene una o dos formas y tres niveles de tono, Intermedio tiene tres o cuatro formas y cinco niveles de tono, y Avanzado tiene de cinco a siete formas y ocho niveles de tono, con grises más próximos entre sí. Las flechas izquierda y derecha cambian la imagen; las flechas de arriba y de abajo cambian la dificultad. Todo lo demás funciona como de costumbre: la lectura automática recorre la imagen, y los tonos llevan el brillo de cada punto.",
    "Turns the training mode on or off. While it is on, the stage shows a picture made of geometric shapes instead of a photograph, the mask is simulated, and the arrows change the picture and the difficulty.":
      "Enciende o apaga el modo de entrenamiento. Mientras está encendido, el escenario muestra una imagen hecha de formas geométricas en vez de una fotografía, la máscara es simulada, y las flechas cambian la imagen y la dificultad.",

    // El manual está en la página 1 del onboarding (el ? de la esquina superior derecha).
    "The manual is in the Help button.": "El manual está en el botón de Ayuda.",
    "The ? at the top right, here and in the app, opens a quick guide of every function: the camera, the live camera, the automatic reading, the segmentation, the training and the rest.":
      "El ? de la esquina superior derecha, aquí y en la app, abre una guía rápida de todas las funciones: la cámara, la cámara en vivo, la lectura automática, la segmentación, el entrenamiento y lo demás.",

    // ===== La linterna =====
    // El nombre del botón (el texto que se ve). Los estados son mensajes:
    // van en el bloque `msg` más abajo.
    "Torch": "Linterna",

    // ===== El manual rápido (src/features/helpContent.js) =====
    // El resumen de cada función y el paso a paso. Las claves son las frases
    // en inglés del fichero del contenido.
    "Step by step": "Paso a paso",
    "The camera": "La cámara",
    "Live camera": "Cámara en vivo",
    "Quadrants and the probe": "Cuadrantes y la sonda",
    "Install and offline": "Instalar y usar sin red",

    // La cámara
    "The camera opens as a live camera: the video is on the stage and the whole HandSight runs on it, frame by frame. When you close it, the frame on screen becomes a picture, and it is processed again from the start.":
      "La cámara se abre como cámara en vivo: el vídeo queda en el escenario y todo HandSight corre sobre él, cuadro a cuadro. Cuando la cierras, el cuadro que estaba en pantalla se convierte en imagen, y se procesa otra vez desde el principio.",
    "Press Camera.": "Pulsa Cámara.",
    "The live camera opens: the video is on the stage and the tones, the classes and the mask follow what the camera sees. Nothing is recorded and nothing is sent away: the image stays on this device.":
      "La cámara en vivo se abre: el vídeo queda en el escenario y los tonos, las clases y la máscara siguen lo que ve la cámara. No se graba nada y no se envía nada: la imagen se queda en este dispositivo.",
    "Move around, and listen.": "Muévete y escucha.",
    "Every frame goes through the same machine as a photo. The tone measures the centre of the frame, and the mask follows what is in front of you.":
      "Cada cuadro pasa por la misma máquina que una foto. El tono mide el centro del cuadro, y la máscara sigue lo que tienes delante.",
    "Press Camera again to keep the picture.":
      "Pulsa Cámara otra vez para quedarte con la imagen.",
    "The camera closes and the frame on screen becomes a photo. It goes through the whole process again — filter, segmentation, reading — and the photo stays on the stage, ready for the quadrants.":
      "La cámara se cierra y el cuadro que estaba en pantalla se convierte en una foto. Pasa por todo el proceso otra vez — filtro, segmentación, lectura — y la foto se queda en el escenario, lista para los cuadrantes.",
    "Press Torch to change the light.": "Pulsa Linterna para cambiar la luz.",
    "The torch button floats in the top right corner of the picture, and only appears while the camera is open. It has three states: off, automatic and always on. In automatic, the app turns it on when the scene is dark and turns it off when there is light again.":
      "El botón de la linterna flota en la esquina superior derecha de la imagen, y solo aparece con la cámara abierta. Tiene tres estados: apagada, automática y siempre encendida. En automático, la aplicación la enciende cuando la escena está oscura y la apaga cuando vuelve a haber luz.",
    "If there is no camera, or the permission is refused, HandSight says so and the photo options keep working.":
      "Si no hay cámara, o si se deniega el permiso, HandSight lo dice y las opciones de foto siguen funcionando.",

    // La cámara en vivo
    "The live camera runs the whole HandSight on the video, frame by frame: the tones, the classes and the mask follow what the camera sees. It is for looking around. The picture is what you get when you close it.":
      "La cámara en vivo hace correr todo HandSight sobre el vídeo, cuadro a cuadro: los tonos, las clases y la máscara siguen lo que ve la cámara. Es para mirar alrededor. La imagen es lo que te llevas al cerrarla.",
    "The camera opens already processing.": "La cámara se abre ya procesando.",
    "There is no separate live mode to turn on: pressing Camera opens the live camera, and the processing starts with it.":
      "No hay un modo en vivo aparte para activar: pulsar Cámara abre la cámara en vivo, y el procesamiento empieza con ella.",
    "Press the left arrow to stop the processing.": "Pulsa la flecha izquierda para parar el procesamiento.",
    "The camera stays open and the stage shows the raw camera, without the filter and without the mask. Press it again to start the processing over.":
      "La cámara sigue abierta y el escenario muestra la cámara en bruto, sin filtro y sin máscara. Púlsela otra vez para que vuelva el procesamiento.",
    "Read the label on the picture.": "Lee la etiqueta sobre la imagen.",
    "It says the rate of the live processing, in frames per second — the number that says whether this machine keeps up.":
      "Dice la cadencia del procesamiento en vivo, en cuadros por segundo — el número que dice si esta máquina da abasto.",
    "Read automatically while the camera is open.":
      "Lee automáticamente con la cámara abierta.",
    "With Column mode on, the automatic reading keeps reading the live frame: the probes descend the strip as the camera sees it, and only the strip of the probes is quantized, so the machine keeps up. In line mode the reading waits for the picture, because the line sweep needs the whole image.":
      "Con el modo Columna encendido, la lectura automática sigue leyendo el fotograma en vivo: las sondas bajan por la franja como ve la cámara, y solo la franja de las sondas se cuantiza, para que la máquina dé abasto. En modo por filas la lectura espera a la imagen, porque el barrido por filas necesita la imagen entera.",
    "Press Camera again to close and keep the picture.": "Pulsa Cámara otra vez para cerrar y quedarte con la imagen.",
    "The frame on screen becomes a photo and is processed again from the start: what was measured live is measured again on the photo, at the full size.":
      "El cuadro que estaba en pantalla se convierte en una foto y se procesa otra vez desde el principio: lo que se midió en vivo se mide otra vez en la foto, a tamaño completo.",
    "The camera closes by itself when the window loses focus, so it is never left on by accident.":
      "La cámara se cierra sola cuando la ventana pierde el foco, así que nunca se queda encendida por descuido.",

    // Cuadrantes y la sonda
    "Quadrants split the picture into blocks, and the probe reads the point under your finger. Use the blocks to hear one small detail of a big picture, and the probe to know exactly where you are.":
      "Los cuadrantes dividen la imagen en bloques, y la sonda lee el punto que hay bajo tu dedo. Usa los bloques para oír un detalle pequeño de una imagen grande, y la sonda para saber exactamente dónde estás.",
    "Press Quadrants.": "Pulsa Cuadrantes.",
    "The grid appears on the picture and the first block is selected.":
      "La rejilla aparece sobre la imagen y el primer bloque queda seleccionado.",
    "Press the arrows.": "Pulsa las flechas.",
    "The selection moves from block to block; the chosen block is enlarged, and the number in the middle of the control says which one it is.":
      "La selección pasa de bloque en bloque; el bloque elegido se amplía, y el número en el centro del control dice cuál es.",
    "Press and hold on the picture.": "Mantén pulsado sobre la imagen.",
    "The tone of the point under your finger sounds: level 1, the darkest, plays C, and the scale goes up from there. Drag to slide between levels, release to stop.":
      "Suena el tono del punto que hay bajo tu dedo: el nivel 1, el más oscuro, toca Do, y la escala sube desde ahí. Arrastra para pasar de nivel en nivel, suelta para parar.",
    "With Quadrants on and the picture focused, use the arrow keys.":
      "Con Cuadrantes activado y la imagen enfocada, usa las flechas del teclado.",
    "The selection moves from block to block, the same as with the arrow buttons.":
      "La selección pasa de bloque en bloque, igual que con las flechas.",
    "Press Escape.": "Pulsa Esc.",
    "The tone stops.": "El tono se detiene.",

    // La lectura automática
    "The automatic reading sweeps the picture for you, line by line or column by column, and plays the tones as it goes. It lets you hear a whole picture without touching the screen.":
      "La lectura automática recorre la imagen por ti, línea a línea o columna a columna, y toca los tonos mientras avanza. Te deja oír una imagen entera sin tocar la pantalla.",
    "The automatic reading starts. It reads the selected block, or the whole picture when no block is selected.":
      "La lectura automática empieza. Lee el bloque seleccionado, o la imagen entera cuando no hay bloque seleccionado.",
    "Press Reading again to stop it.": "Pulsa Lectura otra vez para pararla.",
    "The Escape key stops it too.": "La tecla Esc también la para.",
    "Open Settings, then Reading.": "Abre Configuración y después Lectura.",
    "Column mode divides a centred strip into columns, each one with its own probe, all descending together. Line mode reads row by row, from the top.":
      "El modo columna divide una franja central en columnas, cada una con su sonda, todas bajando a la vez. El modo línea lee fila a fila, de arriba abajo.",
    "Set Probes and Strip width.": "Ajusta Sondas y Ancho de la franja.",
    "How many columns read at once, and how wide the strip is, measured in quadrants.":
      "Cuántas columnas se leen a la vez, y qué tan ancha es la franja, medida en cuadrantes.",
    "Set Speed and Vertical step.": "Ajusta Velocidad y Paso vertical.",
    "How fast the probes move, and how much they skip between lines. The estimate under the controls says how long the reading takes.":
      "Qué tan rápido se mueven las sondas, y cuánto saltan entre líneas. La estimación bajo los controles dice cuánto tarda la lectura.",
    "Turn Class notes on.": "Enciende Notas de clase.",
    "Instead of reading the brightness continuously, each probe plays a short note when the class under it changes. It needs the segmentation mask on.":
      "En vez de leer el brillo de forma continua, cada sonda toca una nota corta cuando cambia la clase que tiene debajo. Necesita la máscara de segmentación encendida.",
    "Read the live camera in column mode.":
      "Lee la cámara en vivo en modo Columna.",
    "With the camera open and Column mode on, the automatic reading reads the live frame: the probes descend the strip as the camera sees it. With Class notes off, only the strip of the probes is quantized, so the camera keeps its rate; with Class notes on, the notes come from the mask and the reading follows the classes.":
      "Con la cámara abierta y el modo Columna encendido, la lectura automática lee el fotograma en vivo: las sondas bajan por la franja como ve la cámara. Con Notas de clase apagadas, solo la franja de las sondas se cuantiza, para que la cámara mantenga su cadencia; con Notas de clase encendidas, las notas vienen de la máscara y la lectura sigue las clases.",
    "With Auto advance on, the reading goes from one block to the next by itself; with Repeat on, it starts again. With the live camera open, the reading works in column mode, on the live frame.":
      "Con Avance automático encendido, la lectura pasa sola de un bloque al siguiente; con Repetir encendido, vuelve a empezar. Con la cámara en vivo abierta, la lectura funciona en modo Columna, sobre el fotograma en vivo.",

    // La segmentación
    "The segmentation names what is in the picture - the 150 classes of ADE20K - and draws the mask over it. It is what lets the app say car, person or sky, instead of only a tone.":
      "La segmentación da nombre a lo que hay en la imagen - las 150 clases de ADE20K - y dibuja la máscara encima. Es lo que permite a la aplicación decir coche, persona o cielo, en vez de solo un tono.",
    "Open Settings, then Segmentation, and turn the mask switch on.":
      "Abre Configuración, después Segmentación, y enciende el interruptor de la máscara.",
    "The switch at the top of the Segmentation section turns the mask on or off. The mask is computed on this device, by the SegNeXt model. Nothing is downloaded at this moment and nothing leaves the phone.":
      "El interruptor de la parte superior de la sección Segmentación activa o desactiva la máscara. La máscara se calcula en este dispositivo, con el modelo SegNeXt. En este momento no se descarga nada y nada sale del teléfono.",
    "Wait for the status to say the mask is ready.":
      "Espera a que el estado diga que la máscara está lista.",
    "The first run takes a few seconds; the later ones are faster.":
      "La primera vez tarda unos segundos; las siguientes son más rápidas.",
    "Set Opacity.": "Ajusta Opacidad.",
    "How strongly the mask is drawn over the picture. At 0 the mask is still computed and read, but the picture is not covered.":
      "Con qué fuerza se dibuja la máscara sobre la imagen. En 0 la máscara se sigue calculando y leyendo, pero la imagen no queda tapada.",
    "Set Minimum area and Confidence.": "Ajusta Área mínima y Confianza.",
    "Classes smaller than the chosen area are dropped, and a class whose confidence is below the limit is removed altogether.":
      "Las clases más pequeñas que el área elegida se descartan, y una clase cuya confianza quede por debajo del límite se elimina entera.",
    "Choose the Backbone.": "Elige el Backbone.",
    "MSCAN-T is the smallest (17 MB), MSCAN-S the default (53 MB), and B and L the most accurate (106 MB and 187 MB). Changing it analyses the picture again.":
      "MSCAN-T es el más pequeño (17 MB), MSCAN-S el predeterminado (53 MB), y B y L los más precisos (106 MB y 187 MB). Cambiarlo vuelve a analizar la imagen.",
    "Move the probe.": "Mueve la sonda.",
    "The class under the probe is spoken, with its confidence, when the voice is on.":
      "La clase que hay bajo la sonda se dice, con su confianza, cuando la voz está encendida.",

    // La cuantización
    "The quantization turns the photo into what a simple sensor would see: the image is reduced to a few brightness levels and smoothed. Fewer levels make it simpler to read, but less detailed.":
      "La cuantización convierte la foto en lo que vería un sensor sencillo: la imagen se reduce a pocos niveles de brillo y se suaviza. Menos niveles la hacen más fácil de leer, pero con menos detalle.",
    "Open Settings, then Quantization, and turn the filter on or off.":
      "Abre Configuración, después Cuantización, y activa o desactiva el filtro.",
    "The switch at the top of the Quantization section turns the whole processing on or off. With it off, the stage shows the untouched photo.":
      "El interruptor de la parte superior de la sección Cuantización activa o desactiva todo el procesamiento. Con él desactivado, el escenario muestra la foto sin tocar.",
    "Set Levels, from 2 to 12.": "Ajusta Niveles, de 2 a 12.",
    "How many brightness levels the image is reduced to. Fewer levels, a more abstract picture and a simpler scale of notes.":
      "A cuántos niveles de brillo se reduce la imagen. Menos niveles, una imagen más abstracta y una escala de notas más simple.",
    "Set Kernel, from 1 to 15.": "Ajusta Kernel, de 1 a 15.",
    "The size of the smoothing window. Bigger values remove more noise and soften the edges.":
      "El tamaño de la ventana de suavizado. Los valores mayores quitan más ruido y suavizan los bordes.",
    "Turn Colourise on or off.": "Enciende o apaga la Colorización.",
    "On, every level keeps the real colour of that part of the photo; off, the picture is in shades of grey.":
      "Encendida, cada nivel conserva el color real de esa parte de la foto; apagada, la imagen queda en tonos de gris.",
    "Turn White balance on or off.": "Enciende o apaga el Equilibrio de blanco.",
    "On, the colour cast of the light is measured and most of it is removed, so white surfaces stop looking yellow. The tone reading is not affected.":
      "Encendido, se mide el tinte de color de la luz y se quita la mayor parte, para que las superficies blancas dejen de parecer amarillas. La lectura del tono no cambia.",

    // La voz
    "The voice says what the tones only suggest: the block, the brightness level, the class and the colour. The spatial audio moves the tone to the left or the right ear, following the probe.":
      "La voz dice lo que los tonos solo sugieren: el bloque, el nivel de brillo, la clase y el color. El audio espacial lleva el tono al oído izquierdo o al derecho, siguiendo la sonda.",
    "The switch at the top of the Voice section turns all the spoken guidance on or off. The tones keep working.":
      "El interruptor de la parte superior de la sección Voz activa o desactiva toda la orientación hablada. Los tonos siguen funcionando.",
    "Open Settings, then Voice.": "Abre Configuración y después Voz.",
    "Choose what is said.": "Elige qué se dice.",
    "Each thing that can be said has its own switch: Quadrants, Colour, Brightness level, Class and Class confidence.":
      "Cada cosa que se puede decir tiene su propio interruptor: Cuadrantes, Color, Nivel de brillo, Clase y Confianza de la clase.",
    "Set Speech speed.": "Ajusta la Velocidad del habla.",
    "From half speed to twice the normal.": "De la mitad de velocidad al doble de lo normal.",
    "Turn Spatial audio on.": "Enciende el Audio espacial.",
    "The note follows the probe sideways: what is on the left of the picture sounds on the left. Headphones make it clearest.":
      "La nota sigue a la sonda de lado: lo que está a la izquierda de la imagen suena a la izquierda. Con auriculares se nota mejor.",
    "When several values change at once, they are spoken in this order: block, brightness level, class, confidence, colour.":
      "Cuando cambian varios valores a la vez, se dicen en este orden: bloque, nivel de brillo, clase, confianza, color.",

    // El entrenamiento
    "The training mode replaces the photo with flat geometric shapes, so you can practise hearing tones, blocks and classes without needing a picture. The mask is simulated: the app knows what is under the probe.":
      "El modo de entrenamiento cambia la foto por formas geométricas planas, para que puedas practicar cómo oír tonos, bloques y clases sin necesitar una imagen. La máscara es simulada: la aplicación sabe qué hay bajo la sonda.",
    "The stage shows a picture made of shapes, and the mask is simulated.":
      "El escenario muestra una imagen hecha de formas, y la máscara es simulada.",
    "Press the right arrow.": "Pulsa la flecha de la derecha.",
    "The next picture of the level.": "La siguiente imagen del nivel.",
    "Press the left arrow.": "Pulsa la flecha de la izquierda.",
    "The previous picture.": "La imagen anterior.",
    "Press the up arrow.": "Pulsa la flecha de arriba.",
    "A harder level: more shapes and more tone levels. The down arrow goes back to an easier one.":
      "Un nivel más difícil: más formas y más niveles de tono. La flecha de abajo vuelve a uno más fácil.",
    "Read the three counters.": "Lee los tres contadores.",
    "Level, picture number, and how many tone levels the exercise uses: 3 for Beginner, 5 for Intermediate, 8 for Advanced.":
      "Nivel, número de imagen, y cuántos niveles de tono usa el ejercicio: 3 en Principiante, 5 en Intermedio, 8 en Avanzado.",
    "Keep using everything else.": "Sigue usando todo lo demás.",
    "The automatic reading sweeps the shapes, and the tones carry the brightness of each point.":
      "La lectura automática recorre las formas, y los tonos llevan el brillo de cada punto.",
    "While the training is on, quadrants are off and the levels are forced to 3, 5 or 8. When you leave, your settings come back.":
      "Mientras el entrenamiento está encendido, los cuadrantes se apagan y los niveles se fuerzan a 3, 5 u 8. Cuando sales, tus ajustes vuelven.",

    // La revisión con IA
    "The AI review sends a reduced copy of the picture to an AI service that you configure, and gets a description and a list of regions back. Everything else in HandSight works without it, and without any network.":
      "La revisión con IA envía una copia reducida de la imagen a un servicio de IA que tú configuras, y recibe una descripción y una lista de regiones. Todo lo demás de HandSight funciona sin ella, y sin ninguna red.",
    "Open Settings, then External AI.": "Abre Configuración y después IA Externa.",
    "The switch at the top turns the AI mask on or off. The panel has the endpoint, the key, the model and the button.":
      "El interruptor de la parte superior activa o desactiva la máscara de la IA. El panel tiene la dirección, la clave, el modelo y el botón.",
    "Fill in the endpoint and the key.": "Rellena la dirección y la clave.",
    "An OpenAI-compatible address, with https. The key stays in this browser tab and is forgotten when you close it.":
      "Una dirección compatible con OpenAI, con https. La clave se queda en esta pestaña del navegador y se olvida cuando la cierras.",
    "Fill in the model name.": "Rellena el nombre del modelo.",
    "A model that can read images. Advanced takes extra JSON for the request.":
      "Un modelo que sabe leer imágenes. El campo Avanzado acepta JSON extra para la petición.",
    "Press Analyse image.": "Pulsa Analizar imagen.",
    "The picture is reduced to 768 px on the long side and sent to that service. The description is spoken as soon as it arrives.":
      "La imagen se reduce a 768 px en el lado largo y se envía a ese servicio. La descripción se dice en cuanto llega.",
    "Turn Show mask on or off.": "Enciende o apaga Mostrar la máscara.",
    "The regions the AI found are drawn over the picture, apart from the local mask.":
      "Las regiones que encontró la IA se dibujan sobre la imagen, aparte de la máscara local.",
    "This is the only part of HandSight that sends the picture anywhere. Without an endpoint and a key, nothing leaves the device.":
      "Esta es la única parte de HandSight que envía la imagen a algún sitio. Sin dirección y sin clave, nada sale del dispositivo.",

    // Instalar y usar sin red
    "HandSight can be installed like an app and works with no network at all. The models come with it, so the segmentation works on a train, in the countryside, or with the data off.":
      "HandSight se puede instalar como una aplicación y funciona sin red ninguna. Los modelos vienen con ella, para que la segmentación funcione en un tren, en el campo, o con los datos apagados.",
    "Install it from the browser.": "Instálala desde el navegador.",
    "Use the install option of Chrome: the menu, then Add to Home screen or Install app.":
      "Usa la opción de instalación de Chrome: el menú, y luego Añadir a pantalla de inicio o Instalar aplicación.",
    "Open it from the home screen.": "Ábrela desde la pantalla de inicio.",
    "It then opens full screen, without the browser bars.":
      "Entonces se abre a pantalla completa, sin las barras del navegador.",
    "Let the models be saved.": "Deja que los modelos se guarden.",
    "MSCAN-T (17 MB) and MSCAN-S (53 MB) are saved when the app is installed; the bigger ones are saved the first time you choose them. If a download is interrupted, the app continues it.":
      "MSCAN-T (17 MB) y MSCAN-S (53 MB) se guardan cuando se instala la aplicación; los mayores se guardan la primera vez que los eliges. Si una descarga se interrumpe, la aplicación la continúa.",
    "Keep working offline.": "Sigue trabajando sin red.",
    "The photo, the tones, the mask and the training never leave the device. Only the AI review uses the network.":
      "La foto, los tonos, la máscara y el entrenamiento nunca salen del dispositivo. Solo la revisión con IA usa la red.",
    "The app checks for a new version by itself, and reloads once when it finds one.":
      "La aplicación busca una versión nueva por su cuenta, y recarga una vez cuando la encuentra.",

    // La ayuda de p-howto (el tutorial ilustrado de la foto)
    "What it does and why it helps: HandSight turns a picture into sound. The picture is the reference for everything else - the tones, the reading, the mask and the voice - so the first thing to do is to put one on the stage.":
      "Qué hace y para qué sirve: HandSight convierte una imagen en sonido. La imagen es la referencia para todo lo demás - los tonos, la lectura, la máscara y la voz - así que lo primero es poner una en el escenario.",

    // La instrucción del escenario vacío.
    "No picture yet": "Aún no hay imagen",
    "Press Image in the menu or Camera to add a picture. Open Help for details.": "Pulsa Imagen en el menú o Cámara para añadir una imagen. Abre Ayuda para ver los detalles.",
  },

  msg: {
    "doc.title": "HandSight",

    // La linterna: el nombre del botón, los tres estados y los dos mensajes
    // que dicen por qué cambió la luz.
    "torch.label": "Linterna: {estado}",
    "torch.stateAuto": "automática",
    "torch.stateOn": "siempre encendida",
    "torch.stateOff": "apagada",
    "torch.unsupported": "Linterna: este dispositivo no tiene linterna",
    "torch.dark": "Escena oscura: linterna encendida",
    "torch.light": "Hay suficiente luz: linterna apagada",

    // Status line
    "status.processing": "Procesando...",
    "status.corsImage": "Esa imagen no se puede leer (CORS)",
    "status.notImage": "Ese archivo no es una imagen",
    "status.imageReadFailed": "No se pudo leer esa imagen",
    "status.fileReadFailed": "No se pudo leer ese archivo",
    "status.invalidUrl": "¡Introduce una URL válida!",
    "status.httpUrlOnly": "Introduce una URL de imagen http(s)",
    "status.urlLoaded": "Imagen cargada desde la URL",
    "status.urlCors": "Error: la imagen externa no permite CORS",
    "status.fileLoaded": "Imagen cargada",
    "status.filePasted": "Imagen pegada",
    "status.audioUnavailable": "El audio no está disponible en este navegador",
    "status.audioWaking": "El sonido del navegador se está despertando…",

    // Source
    "source.loading": "Cargando…",

    // Camera
    "camera.on":
      "Cámara en vivo activada. El procesamiento corre en cada fotograma; ciérrala para quedarte con la imagen.",
    "camera.opening": "Abriendo la cámara…",
    "camera.captured": "Foto hecha. Procesándola de nuevo, desde el principio.",
    "camera.blurryRetry": "Imagen borrosa. Tomando otra foto.",
    "camera.capturedBlurry":
      "Foto hecha, pero puede estar borrosa. Usé la más nítida de las 5.",
    "camera.closed": "Cámara cerrada. No se guardó ninguna imagen.",
    "camera.error": "No se pudo activar la cámara.",
    "camera.notice.none":
      "No se encontró ninguna cámara en este aparato. Todavía puedes usar una foto: pulsa Imagen, arrastra un archivo a la ventana o pega con Ctrl+V.",
    "camera.notice.denied":
      "El permiso de la cámara fue denegado. Abre el permiso de la cámara de este sitio en los ajustes del navegador, autorízalo y pulsa Cámara otra vez.",
    "camera.notice.unsupported":
      "Este navegador o esta conexión no permiten usar la cámara. La cámara necesita HTTPS o localhost y un navegador compatible.",
    "camera.notice.busy":
      "No se pudo iniciar la cámara. Otra aplicación puede estar usándola; ciérrala y pulsa Cámara otra vez.",
    "camera.sim":
      "Prueba interna de desarrollo: está corriendo una cámara simulada. La imagen es un dibujo, no la sala. Ciérrala para quedarte con la imagen.",
    "camera.simLabel": "SIM",
    "camera.liveLabel": "EN VIVO",
    "camera.liveFx.on":
      "Filtro y segmentación en vivo activados — {fps} cuadros por segundo, a {w}×{h}.",
    "camera.liveFx.off": "Procesamiento en vivo desactivado.",
    "camera.liveFx.label": "EN VIVO · {fps} c/s",

    // Theme and language buttons
    "ai.keySaved": "Clave guardada en este navegador",
    "ai.keyCleared": "Clave borrada de este navegador",
    "ai.endpointMissing": "Rellena el endpoint del servicio de IA.",
    "ai.modelMissing": "Rellena el nombre del modelo.",
    "ai.extraInvalid": "El JSON avanzado debe ser un objeto válido.",
    "ai.authFailed": "El servicio rechazó la clave. Compruébala o déjala vacía para un servidor local.",
    "ai.notFound": "No se encontró el endpoint o el modelo. Verifica la dirección y el nombre del modelo.",
    "ai.cors": "La red rechazó la petición. El endpoint puede no permitir llamadas desde el navegador (CORS) — usa otro endpoint o un proxy propio.",
    "ai.working": "Analizando la imagen con IA… esto puede tardar un rato",
    "ai.rateLimit": "La IA está ocupada, prueba en unos segundos",
    "ai.failed": "El análisis falló",
    "ai.parseFailed": "La IA respondió en un formato que no se pudo leer",
    "ai.empty": "La IA no encontró regiones para dibujar",
    "ai.retrying": "La IA pensó demasiado y no dejó respuesta — se reintenta con más espacio…",
    "ai.unstable": "La IA está inestable, se reintenta",
    "ai.timeout": "La IA no respondió en dos minutos - la petición fue cancelada. Inténtalo de nuevo, o usa un endpoint más rápido.",
    "ai.done": "Análisis listo",
    "ai.noImage": "No hay imagen para analizar",
    "ai.noDescription": "La IA no dio una descripción",
    "ai.region": "Región",
    "segnext.loading": "Cargando el modelo de segmentación…",
    "segnext.modelLoading": "Cargando el modelo de segmentación…",
    "segnext.downloading": "Descargando el modelo de segmentación:",
    "segnext.done": "Máscara de segmentación lista",
    "segnext.modelLoaded": "Modelo de segmentación cargado.",
    "segnext.failed": "El modelo de segmentación falló",
    "segnext.gpuLost":
      "La GPU de este dispositivo falló. El análisis sigue en la CPU, con el modelo ligero; la próxima visita vuelve a probar la GPU.",
    "segnext.modelMissing":
      "El modelo no está disponible. Conecte la red y recargue la página; una vez cargado queda guardado.",
    "segnext.backbone.note":
      "{name}: {mb} MB, unos {miou} mIoU en ADE20K. Todos los backbones se cargan en cuanto se abre la app y después quedan guardados; cambiarlo analiza la foto otra vez.",
    // El card del idioma: la línea elegida y la confirmación.
    "lang.set": "Ahora el idioma es {name}.",
"segnext.backbone.help": "Backbone del modelo de segmentación (actual: {name}). Cambiarlo recarga el modelo y analiza la foto de nuevo.",

    // El modo de entrenamiento: las imágenes de formas y los niveles.
    "train.on": "Modo de entrenamiento encendido.",
    "train.off": "Modo de entrenamiento apagado.",
    "train.live.changed":
      "Entrenamiento: {level}, imagen {image} de {total}.",
    "train.arrow.state":
      "Imagen de entrenamiento {image} de {total}, nivel {level}.",
    "SegNeXt Apache-2.0": "SegNeXt Apache-2.0",
    "SegNeXt MSCAN-T": "SegNeXt MSCAN-T",
    "SegNeXt MSCAN-S": "SegNeXt MSCAN-S",
    "SegNeXt MSCAN-B": "SegNeXt MSCAN-B",
    "SegNeXt MSCAN-L": "SegNeXt MSCAN-L",
    "ai.modelSaved": "Modelo cambiado",

    "theme.toLight": "Cambiar al tema claro",
    "theme.toDark": "Cambiar al tema oscuro",

    // Spoken guidance
    "speech.quadrant": "Cuadrante {n}",
    "speech.quadrantDeselected": "Cuadrante deseleccionado",
    "speech.level": "Nivel {n}",
    "speech.rate.valuetext": "{value} veces la velocidad normal",
    // El volumen del tono
    "tone.volume.valuetext": "{value}% del volumen del tono",
    // El volumen de la voz
    "voice.volume.valuetext": "{value}% del volumen de la voz",
    // La abertura espera el modelo de segmentación
    "splash.loading": "CARGANDO",

    // Lo que la app dice que el lector de pantalla no sabe
    "control.on": "activado",
    "control.off": "desactivado",
    "control.on.f": "activada",
    "control.off.f": "desactivada",
    "control.panel": "Panel {name}.",
    "control.main": "Pantalla principal.",
    "control.extra.live": "en directo",

    // Grid
    "grid.valuetext.single": "1 bloque, sin división",
    "grid.valuetext.many": "{n} bloques, {cols} columnas por {rows} filas",
    "grid.cell.selected":
      "Bloque {i} de {total}: columna {col}, fila {row}. Seleccionado.",
    "grid.cell.idle":
      "Bloque {i} de {total}: columna {col}, fila {row}. Actívalo para ampliar este bloque.",
    "grid.canvasB": "Simulación de percepción HandSight",
    "grid.canvasBCrop":
      "Simulación de percepción HandSight, bloque ampliado {i} de {total}, columna {col}, fila {row}",
    // Automatic reading
    "scan.badge": "AUTO · {speed} px/s",
    "scan.hint.stop": "Esc para detener",
    "scan.live.readingBlock":
      "Leyendo el bloque {n} de {total} a {speed} píxeles por segundo.",
    "scan.live.readingBlockColumns":
      "Leyendo el bloque {n} de {total} en columnas, a {speed} píxeles por segundo.",
    "scan.live.readingImage":
      "Leyendo toda la imagen a {speed} píxeles por segundo.",
    "scan.live.readingImageColumns":
      "Leyendo toda la imagen en {n} columnas a la vez, a {speed} píxeles por segundo.",
    "scan.live.imageFinished": "Imagen terminada.",
    "scan.live.columns": "{n} columnas sonando a la vez.",
    "scan.live.nextBlock": "Bloque terminado. Bloque siguiente.",
    "scan.live.looping": "Leyendo otra vez.",
    "scan.live.allRead": "Todos los bloques leídos.",
    "scan.live.blockFinished":
      "Bloque terminado. Selecciona un bloque para volver a escuchar.",
    "scan.live.onNoImage":
      "Lectura activada. Carga una imagen para oírla.",
    "scan.live.onSpeed": "Lectura activada, {speed} píxeles por segundo.",
    "scan.live.on": "Lectura activada.",
    "scan.live.readingLive":
      "Leyendo el fotograma en vivo: {n} columnas bajando a la vez, a {speed} píxeles por segundo.",
    "scan.live.liveNeedsColumns":
      "Con la cámara en vivo, la lectura automática necesita el modo Columna.",
    "scan.live.off": "Lectura desactivada.",
    "scan.est.all": {
      one: "El bloque {n}",
      other: "Los {n} bloques",
    },
    "scan.est.block": "Por bloque",
    "scan.est.image": "Imagen entera",
    "scan.probes.valuetext": "{n} sondas",
    "scan.width.valuetext": {
      one: "{n} cuadrante de ancho, de {total}",
      other: "{n} cuadrantes de ancho, de {total}",
    },
    "scan.notelength.valuetext": "{value} milisegundos",
    "scan.speed.valuetext": "{speed} píxeles por segundo",
    "scan.step.valuetext": "{value}%",
    "scan.time.seconds": "≈ {n} s",
    "scan.time.minutes": "≈ {n} min",
    "scan.time.minutesSeconds": "≈ {n} min {m} s",
    "scan.time.hours": "≈ {n} h",
    "scan.time.hoursMinutes": "≈ {n} h {m} min",
    "scan.time.none": "—",

    // Segmentation
    "seg.classFallback": "clase {n}",
    "status.segFailed":
      "La segmentación falló. Comprueba tu conexión e inténtalo de nuevo.",
    "seg.minArea.valuetext": "{value} de la imagen",
    "seg.confidence.valuetext":
      "{value} por ciento de confianza en la predicción",
    "seg.legend.empty": "Todavía no hay segmentación.",
    "seg.legend.title": "Leyenda · {dataset}",
    "seg.legend.class": "Clase",
    "seg.legend.area": "Área",
    "seg.legend.confidence": "Confianza",
    "seg.legend.cellArea": "Área: {value}",
    "seg.legend.cellConfidence": "Confianza media: {value}",
    "seg.legend.confidenceNone": "Confianza no disponible",
    "seg.legend.noteHidden": {
      one: "{n} clase pequeña oculta por debajo de {threshold}.",
      other: "{n} clases pequeñas ocultas por debajo de {threshold}.",
    },
    "seg.legend.noteAll":
      "Todas las clases detectadas superan el área mínima.",
    "seg.legend.noteConfidenceMeaning":
      "La confianza de la clase es la probabilidad media predicha.",
    "seg.legend.noteConfidence": {
      one: "{n} clase oculta por debajo del {threshold}% de confianza.",
      other: "{n} clases ocultas por debajo del {threshold}% de confianza.",
    },
    "seg.legend.rowHiddenArea":
      "Oculta: la clase cubre menos que el área mínima.",
    "seg.legend.rowHiddenConfidence":
      "Oculta: el modelo no está suficientemente seguro de esta clase.",
    "seg.legend.rowHiddenBoth":
      "Oculta: la clase cubre menos que el área mínima y el modelo no está suficientemente seguro de ella.",
    "seg.describe.image": "En la imagen hay {list}.",
    "seg.probe.suffix": "por ciento de confianza",

    // ===== 05b Modelos guardados para offline =====
    "seg.offline.ready":
      "Los modelos están guardados. La app segmenta sin conexión.",
    "seg.offline.partial": "Guardados: {saved}. Falta: {missing}.",
    "seg.offline.half": "La descarga de {name} se detuvo a mitad.",
    "seg.offline.none": "Todavía no hay modelos guardados.",
    "seg.offline.unsupported":
      "Los modelos vienen con la instalación. Abra la app instalada para segmentar sin conexión.",
    "seg.offline.saving": "Guardando {name} — {done} de {total} MB.",
    "seg.offline.error": "No se pudo guardar el modelo: {error}",
    "seg.offline.noSpace": "No hay espacio suficiente en el dispositivo: hacen falta {need} MB.",
    "seg.offline.starting": "Guardando los modelos para usar sin conexión…",

    // ===== 06 AI review =====
  },

  // SegNeXt class names (ADE20K, Cityscapes and Pascal VOC label sets), used
  // by translateClass() in the segmentation legend. The model's multi-word
  // labels ("swimming pool", "traffic light"...) must be keyed verbatim.
  classes: {
    background: "Fondo",
    // Las formas del modo de entrenamiento: la máscara simulada usa estos nombres.
    circle: "Círculo",
    square: "Cuadrado",
    triangle: "Triángulo",
    diamond: "Rombo",
    rectangle: "Rectángulo",
    wall: "Pared",
    building: "Edificio",
    sky: "Cielo",
    floor: "Suelo",
    tree: "Árbol",
    ceiling: "Techo",
    road: "Carretera",
    bed: "Cama",
    windowpane: "Cristal",
    grass: "Hierba",
    cabinet: "Armario",
    sidewalk: "Acera",
    person: "Persona",
    earth: "Tierra",
    door: "Puerta",
    table: "Mesa",
    mountain: "Montaña",
    plant: "Planta",
    curtain: "Cortina",
    chair: "Silla",
    car: "Coche",
    water: "Agua",
    painting: "Cuadro",
    sofa: "Sofá",
    shelf: "Estante",
    house: "Casa",
    sea: "Mar",
    mirror: "Espejo",
    rug: "Alfombra",
    field: "Campo",
    armchair: "Butaca",
    seat: "Asiento",
    fence: "Valla",
    desk: "Escritorio",
    rock: "Roca",
    wardrobe: "Ropero",
    lamp: "Lámpara",
    bathtub: "Bañera",
    railing: "Barandilla",
    cushion: "Cojín",
    base: "Pedestal",
    box: "Caja",
    column: "Columna",
    signboard: "Cartel",
    chest: "Cofre",
    "chest of drawers": "Cómoda",
    counter: "Mostrador",
    sand: "Arena",
    sink: "Fregadero",
    skyscraper: "Rascacielos",
    fireplace: "Chimenea",
    refrigerator: "Frigorífico",
    grandstand: "Tribuna",
    path: "Sendero",
    stairs: "Escaleras",
    runway: "Pista",
    case: "Maleta",
    "pool table": "Mesa de billar",
    pool: "Piscina",
    pillow: "Almohada",
    "screen door": "Puerta mosquitera",
    screen: "Pantalla",
    stairway: "Escalera",
    river: "Río",
    bridge: "Puente",
    bookcase: "Librería",
    blind: "Persiana",
    coffee: "Mesa de centro",
    "coffee table": "Mesa de centro",
    toilet: "Inodoro",
    flower: "Flor",
    book: "Libro",
    hill: "Colina",
    bench: "Banco",
    countertop: "Encimera",
    stove: "Cocina",
    palm: "Palmera",
    kitchen: "Isla de cocina",
    "kitchen island": "Isla de cocina",
    computer: "Ordenador",
    swivel: "Silla giratoria",
    "swivel chair": "Silla giratoria",
    boat: "Barco",
    bar: "Bar",
    arcade: "Máquina recreativa",
    "arcade machine": "Máquina recreativa",
    hovel: "Covacha",
    bus: "Autobús",
    towel: "Toalla",
    light: "Luz",
    truck: "Camión",
    tower: "Torre",
    chandelier: "Lámpara de araña",
    awning: "Toldo",
    streetlight: "Farola",
    booth: "Cabina",
    television: "Televisor",
    "television receiver": "Televisor",
    airplane: "Avión",
    dirt: "Pista de tierra",
    "dirt track": "Pista de tierra",
    apparel: "Ropa",
    pole: "Poste",
    land: "Terreno",
    bannister: "Pasamanos",
    escalator: "Escalera mecánica",
    ottoman: "Puf",
    bottle: "Botella",
    buffet: "Aparador",
    poster: "Póster",
    stage: "Escenario",
    van: "Furgoneta",
    ship: "Buque",
    fountain: "Fuente",
    conveyer: "Cinta transportadora",
    "conveyer belt": "Cinta transportadora",
    canopy: "Marquesina",
    washer: "Lavadora",
    plaything: "Juguete",
    swimming: "Piscina",
    "swimming pool": "Piscina",
    stool: "Taburete",
    barrel: "Barril",
    basket: "Cesta",
    waterfall: "Cascada",
    tent: "Tienda de campaña",
    bag: "Bolso",
    minibike: "Ciclomotor",
    cradle: "Cuna",
    oven: "Horno",
    ball: "Pelota",
    food: "Comida",
    step: "Escalón",
    tank: "Depósito",
    trade: "Puesto de mercado",
    "trade name": "Nombre comercial",
    microwave: "Microondas",
    pot: "Olla",
    animal: "Animal",
    bicycle: "Bicicleta",
    lake: "Lago",
    dishwasher: "Lavavajillas",
    blanket: "Manta",
    sculpture: "Escultura",
    hood: "Campana extractora",
    sconce: "Aplique de pared",
    vase: "Jarrón",
    traffic: "Semáforo",
    "traffic light": "Semáforo",
    tray: "Bandeja",
    ashcan: "Papelera",
    fan: "Ventilador",
    pier: "Muelle",
    "crt screen": "Pantalla CRT",
    plate: "Plato",
    monitor: "Monitor",
    bulletin: "Tablón de anuncios",
    "bulletin board": "Tablón de anuncios",
    shower: "Ducha",
    radiator: "Radiador",
    glass: "Vaso",
    clock: "Reloj",
    flag: "Bandera",
    vegetation: "Vegetación",
    Region: "Región",
    terrain: "Terreno",
    rider: "Jinete",
    motorcycle: "Motocicleta",
    bird: "Pájaro",
    cat: "Gato",
    cow: "Vaca",
    "dining table": "Mesa de comedor",
    dog: "Perro",
    horse: "Caballo",
    motorbike: "Moto",
    "potted plant": "Planta en maceta",
    sheep: "Oveja",
    TV: "TV",

    // Palabras que Florence-2 puede traer del caption de la foto.
    cloud: "Nube",
    clouds: "Nubes",
    forest: "Bosque",
    bush: "Matorral",
    peak: "Pico",
    ocean: "Océano",
    snow: "Nieve",
    beach: "Playa",
    beachside: "Playa",
    hillside: "Ladera",
    trees: "Árboles",
    flowers: "Flores",
  },

  // Basic spoken colour names, used by translateColour().
  colours: {
    Black: "Negro",
    Gray: "Gris",
    Blue: "Azul",
    Cyan: "Cian",
    Green: "Verde",
    Brown: "Marrón",
    Purple: "Morado",
    Pink: "Rosa",
    Red: "Rojo",
    Orange: "Naranja",
    Yellow: "Amarillo",
    White: "Blanco",
  },
};
