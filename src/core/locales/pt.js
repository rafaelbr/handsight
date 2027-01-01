// Português (Brasil): the pt-BR locale data file.
//
// English is the source language, and it lives where it always lived: in the
// HTML and in the JS that writes to the DOM. This file is a single data object
// with three maps:
//
//   text     keyed by the English string itself, for the text nodes of the
//            page and for the aria-label / title / placeholder attributes.
//            A key is the trimmed value of a DOM text node, so a paragraph
//            split by <b> markup contributes one key per fragment, never one
//            long string. Numbers, percentages, panel letters, brand names and
//            runtime-generated readouts are deliberately absent: they are not
//            translated.
//   msg      keyed by a short id, with {placeholders}, for everything the JS
//            writes at runtime. Plural-aware entries use {one, other}, and the
//            {placeholders} are copied from the source untouched because the
//            engine substitutes them.
//   classes / colours
//            the SegNeXt model class names (ADE20K, Cityscapes, Pascal VOC)
//            and the spoken colour vocabulary.
//
// Same shape as en.js; nothing is machine translated and no service is called.

export default {
  code: "pt",
  label: "Português",
  short: "PT",
  htmlLang: "pt-BR",
  speechLang: "pt-BR",
  numberLocale: "pt-BR",

  text: {
    "Theme": "Tema",
    "Press Training on the controls, or in More.": "Toque em Treino nos controles, ou em Mais.",
    "Press Reading on the controls, or in More.": "Toque em Leitura nos controles, ou em Mais.",
    "The arrow pad and the middle button no longer navigate panels: use touch, Tab and Enter, and the X or Escape to go back.": "O d-pad e o botão do meio já não navegam os painéis: use o toque, Tab e Enter, e o X ou o Esc para voltar.",
    "Touching a button opens its full-screen panel and puts the focus inside it. The X or Escape closes it and returns the focus to the opener; in Settings and Help, the X on a section returns to the list.": "Tocar num botão abre o seu painel de ecrã inteiro e põe o foco lá dentro. O X ou o Esc fecha-o e devolve o foco ao botão que o abriu; nas Configurações e na Ajuda, o X numa secção volta à lista.",
    "Open and close panels.": "Abra e feche os painéis.",
    "More lists only the functions that did not fit, plus the language and theme when they do not fit. Each button there does the same as its button on the controls; on a wide screen everything fits and More disappears.": "Mais lista só as funções que não couberam, e também o idioma e o tema quando não cabem. Cada botão faz o mesmo que o seu botão nos controles; num ecrã largo tudo cabe e Mais desaparece.",
    "Open More for the missing functions.": "Abra Mais para as funções em falta.",
    "The arrows move blocks in Quadrants mode and stay off outside it; the middle button turns Quadrants on and off. With the camera open, the left arrow starts and stops live processing.": "As setas mudam de bloco no modo Quadrantes e ficam desligadas fora dele; o botão do meio liga e desliga Quadrantes. Com a câmera aberta, a seta esquerda liga e desliga o processamento ao vivo.",
    "Use the arrow pad.": "Use o d-pad.",
    "All controls live in one place: the arrow pad and a grid of buttons. Functions that do not fit move to More. Voice, Segmentation, Quantization and External AI live in Settings, each with its own switch.": "Todos os controles ficam num só lugar: o d-pad e uma grelha de botões. As funções que não couberem passam para Mais. Voz, Segmentação, Quantização e IA Externa ficam nas Configurações, cada uma com o seu interruptor.",
    "The controls and More": "Os controles e Mais",
    "The Help button opens a quick guide with a list of all the functions.": "O botão de Ajuda abre um guia rápido com uma lista de todas as funções.",
    "Press Camera: the live camera opens and processes what it sees. Press Camera again to close it and keep the picture. The camera is optional — with no camera or permission, HandSight tells you and the photo options keep working.": "Toque em Câmera: a câmera ao vivo abre e processa o que vê. Toque em Câmera outra vez para a fechar e ficar com a imagem. A câmera é opcional — sem câmera ou permissão, o HandSight avisa e as opções de foto continuam funcionando.",
    "The simulated sensor output: the reference image reduced to the chosen brightness levels and smoothed by the median filter, updated whenever the settings or the image change. With Quantization off, this panel shows the untouched photograph instead. With Colourise on, every level carries the real colour of that part of the photograph; with Colourise off, the panel is gray levels only. Press and hold on the image to hear the brightness level under the pointer as a musical note: level 1, the darkest, plays C (do), then D (re), E (mi) and so on up the scale. Drag to glide between notes; release to stop. With this panel focused, the arrow keys move between blocks while Quadrants is on. With Spatial audio on, the note also moves to the side that matches the position of the probe on this panel. The Automatic reading switch plays the same notes by itself, on the selected block or on the whole picture: in line mode the probe sweeps the area row by row, one kernel high per line with a short pause between lines, at the speed set in the settings; in column mode a centred strip is split into equally spaced columns and all the probes descend together.": "A saída simulada do sensor: a imagem de referência reduzida aos níveis de brilho escolhidos e suavizada pelo filtro da mediana, atualizada sempre que as configurações ou a imagem mudam. Com a Quantização desligada, este painel mostra a fotografia sem alterações. Com a Coloração ligada, cada nível leva a cor real dessa parte da fotografia; com a Coloração desligada, o painel mostra só os níveis de cinza. Prima e segure na imagem para ouvir o nível de brilho por baixo do ponteiro como uma nota musical: o nível 1, o mais escuro, toca dó, depois ré, mi, e assim pela escala. Arraste para passar de nota em nota; largue para parar. Com este painel com o foco, as setas mudam de bloco com Quadrantes ligado. Com o Áudio espacial ligado, a nota também vai para o lado que corresponde à posição da sonda neste painel. O interruptor da Leitura automática toca as mesmas notas sozinho, no bloco selecionado ou na imagem inteira: no modo por linhas a sonda varre a área linha a linha, com uma linha de kernel de altura e uma pausa curta entre linhas, à velocidade marcada nas configurações; no modo por colunas uma faixa vertical centrada é dividida em colunas igualmente espaçadas e todas as sondas descem juntas.",
    "Choose a subject by touch. The X on a subject returns to this list; the X on this list, or Escape, closes Help.": "Escolha um assunto por toque. O X num assunto volta a esta lista; o X nesta lista, ou o Esc, fecha a Ajuda.",
    "Choose a section by touch. The X on a section returns to this list; the X on this list, or Escape, closes Settings.": "Escolha uma seção por toque. O X numa seção volta a esta lista; o X nesta lista, ou o Esc, fecha as Configurações.",
    "Choose a language by touch: the choice is applied at once and this panel closes. The X or Escape closes it without changing anything.": "Escolha um idioma por toque: a escolha é aplicada na hora e este painel fecha. O X ou o Esc fecha-o sem mudar nada.",
    "Functions that did not fit on the controls. The X or Escape closes this panel.": "Funções que não couberam nos controles. O X ou o Esc fecha este painel.",
    "More controls": "Mais controlos",
    "More": "Mais",
    // Frases da grade e da dica do tom
    "Select a block to enlarge": "Selecione um bloco para ampliar",
    "Hold to hear the tone": "Segure para ouvir o tom",
    "Reference image blocks": "Blocos da imagem de referência",
    "Close": "Fechar",
    "Review": "Revisão",
    "Voice": "Voz",
    "Reading": "Leitura",
    "Block": "Bloco",
    "Image": "Imagem",
    // As acções dos botões: o que o toque FAZ (o leitor de tela diz o nome
    // do botão, a app diz o que o toque faz).
    "Add image": "Adicionar imagem",
    "Up": "Cima",
    "Down": "Baixo",
    "Left": "Esquerda",
    "Right": "Direita",
    "Camera": "Câmera",
    "LIVE": "AO VIVO",
    "SIM": "SIM",
    // Language selector
    "Interface language": "Idioma da interface",
    // A nota do card do idioma, quando ele abre dentro do welcome.
    "Touch a language to choose it. The choice is applied right away and this card closes.":
      "Toque num idioma para escolhê-lo. A escolha é aplicada na hora e este card fecha.",
    // ===== Boas-vindas =====
    // A pagina 1 e escrita no sentido da UTILIDADE: cada linha diz o que a
    // pessoa consegue fazer, nao o que a app tem. O titulo e um convite
    // curto, no mesmo tom do ingles ("Meet HandSight").
    "Meet HandSight": "Conheça o HandSight",
    "HandSight turns pictures into sound — with a photo you already have, or with the camera.":
      "O HandSight transforma imagens em som — com uma fotografia que você já tem, ou com a câmera.",
    // O card da Ajuda dentro do welcome.
    "Explore by touch": "Explore pelo toque",
    "Hear what is in the picture": "Ouça o que está na imagem",
    "Touch any point of the picture and hear the tone of that spot, so you can tell what is light and what is dark without seeing it.":
      "Toque em qualquer ponto da imagem e ouça o tom desse lugar: assim percebe o que é claro e o que é escuro sem precisar ver.",
    "Get closer to a part": "Aproxime uma parte",
    "Split the picture into blocks and enlarge the one you touch, so you can walk through the picture and make out the details.":
      "Divida a imagem em blocos e amplie o que tocar: assim percorre a imagem e percebe os detalhes com mais facilidade.",
    "Let the picture read itself": "Ouça a imagem inteira",
    "The sweep reads the whole picture by itself, line by line, so you can listen with your hands free.":
      "A varredura lê a imagem inteira sozinha, linha a linha, para você ouvir com as mãos livres.",
    "Shoot what is in front of you": "Fotografe o que está à frente",
    "Open the live camera and hear what it sees as you move; when you close it, the picture stays on the screen.":
      "Abra a câmera ao vivo e ouça o que ela vê enquanto se move; quando fechar, a imagem fica na tela.",
    "Help when you need it": "Ajuda quando precisar",

    // ===== Termos de uso =====
    "Terms of use": "Termos de uso",
    "Safety and privacy": "Segurança e privacidade",
    "Read before you start. This notice stays available in Help.":
      "Leia antes de começar. Este aviso fica disponível na Ajuda.",
    "Safety": "Segurança",
    "HandSight is in testing, and it is a perception simulation: it turns pictures into sound so that you can hear what a picture holds. What it tells you is a reading of that picture — it can be wrong, and it does not see the world around you. Do not use it in emergencies or for medical decisions.":
      "O HandSight está em teste e é uma simulação de percepção: transforma imagens em som para você ouvir o que a imagem tem. O que ele diz é uma leitura dessa imagem — pode estar errado, e ele não vê o mundo à sua volta. Não use em emergências nem para decisões médicas.",
    "HandSight is not a mobility aid. Keep using your cane, your guide dog or any other resource you rely on, and keep your own judgement: the sweep, the tone and the voice never tell you to move, and they never replace what you use to get around safely. Never use HandSight to cross streets, to orient yourself, or to detect obstacles.":
      "O HandSight não é uma ajuda à mobilidade. Continue usando sua bengala, seu cão-guia ou qualquer outro recurso de que dependa, e mantenha o seu próprio julgamento: a varredura, o tom e a voz nunca dizem para você se mover, e nunca substituem o que você usa para andar com segurança. Nunca use o HandSight para atravessar ruas, orientar-se ou detectar obstáculos.",
    "The live camera processes what the camera sees on this device, and the picture is taken when you close it. It is not an obstacle detector: it tells you what it sees, not where the ground is or what is in your way.":
      "A câmera ao vivo processa o que a câmera vê neste aparelho, e a imagem é tirada quando você a fecha. Ela não detecta obstáculos: diz o que está vendo, não onde está o chão nem o que está no seu caminho.",
    "AI can be wrong. Keep the sounds around you audible — do not use headphones that block them — and do not rely on HandSight for anything that really matters.":
      "A IA pode errar. Mantenha os sons do ambiente audíveis — não use fones que os abafem — e não baseie decisões importantes no HandSight.",
    "Privacy": "Privacidade",
    "The picture and the processing stay in this browser, and the camera video is processed here too: nothing is sent away.":
      "A imagem e o processamento ficam neste navegador, e o vídeo da câmera também é processado aqui: nada é enviado para fora.",
    "The only exception is AI Review: when you tap Analyse image, a reduced copy goes to the AI service you configured, with the endpoint and the key you gave. HandSight has no account, stores no photo on a server and ships no key of its own.":
      "A única exceção é a Revisão IA: quando você toca em Analisar imagem, uma cópia reduzida vai para o serviço de IA que você configurou, com o endpoint e a chave que você forneceu. O HandSight não tem conta, não guarda suas fotos em um servidor e não inclui uma chave própria.",
    "I have read the notice and agree to the terms.":
      "Li o aviso e concordo com os termos.",

    // ===== As descricoes longas dos paineis =====
    // Sao as frases que explicao um painel inteiro. Ficavam em ingles (o
    // passeio de traducao so troca as frases que conhece), e quem nao ve a
    // tela e quem mais precisa delas.
    "Turns the function on or off. The settings of each function are in the Settings panel.":
      "Liga ou desliga a função. As configurações de cada função estão no painel de Configurações.",
    "Choose the backbone that runs the 150 ADE20K classes. MSCAN-S is the default and the lightest that is still as precise as the SegFormer-B3; MSCAN-L is the most precise; MSCAN-T is the fastest and the smallest. Every option is 17, 53, 106 or 187 MB and loads as soon as the app opens, staying cached for offline use; changing it analyses the photograph again.":
      "Escolha o backbone que corre as 150 classes do ADE20K. O MSCAN-S é o predefinido, e o mais leve que continua tão preciso como o SegFormer-B3; o MSCAN-L é o mais preciso; o MSCAN-T é o mais rápido e o mais pequeno. Cada opção tem 17, 53, 106 ou 187 MB e carrega mal a app abre, ficando guardada para o uso sem ligação; mudar de backbone analisa a fotografia outra vez.",
    "When on, the probe reads by itself: the selected block if there is one, the whole picture otherwise. In the line sweep it crosses the area line by line, playing the gray level under it; the Vertical step slider sets the distance between scan lines as a percentage of the block height, and the first line is always read at the top. In column mode — the default — a centred vertical strip is split into equally spaced columns, and every column has a probe that descends at the same time as the others: each one plays its own note, comes from its own side, and sounds as loud as the brightness of the point; only the central column says the class it recognizes. The Probes slider sets how many columns the strip has, and it is always an odd number, so one probe sits exactly on the centre; the Strip width slider sets how wide the strip is, in quadrants of the picture — one quadrant is one block of the grid, so with a block selected it fills that whole block, and without a selection it goes from the middle third of the grid to the whole area. It reads the area once; if Auto-advance blocks is on, it then moves to the next block, and if Loop is on the cycle starts again: with a block selected and Auto-advance on, the whole picture is one cycle, so the loop waits for the last block and then starts again from the first. In column mode, Class notes replaces the continuous brightness reading: each probe plays its own note only when the class under it changes, and the Note length slider sets how long that note lasts; it needs the segmentation mask on. Pressing Esc stops it. The panel below shows the estimated reading time. With the live camera open, the reading works in column mode: the probes descend the live frame, and only the strip of the probes is quantized, so the camera keeps its rate; in line mode the reading waits for the picture, because the line sweep needs the whole image.":
      "Quando está ligado, a sonda lê sozinha: o bloco selecionado, se houver um, e a imagem inteira caso contrário. Na varredura por linhas ela percorre a área linha a linha, tocando o nível de cinza que está por baixo; o cursor Passo vertical define a distância entre as linhas de varredura como percentagem da altura do bloco, e a primeira linha é sempre lida no topo. No modo por colunas — o predefinido — uma faixa vertical centrada é dividida em colunas igualmente espaçadas, e cada coluna tem uma sonda que desce ao mesmo tempo que as outras: cada uma toca a sua nota, vem do seu lado, e soa com o volume do brilho daquele ponto; só a coluna central diz a classe que reconhece. O cursor Sondas define quantas colunas tem a faixa, e é sempre um número ímpar, para que uma sonda fique exatamente no centro; o cursor Largura da faixa define quão larga é a faixa, em quadrantes da imagem — um quadrante é um bloco da grelha, por isso, com um bloco selecionado, ela preenche esse bloco inteiro, e sem seleção vai do terço central da grelha até à área toda. Lê a área uma vez; se Avanço automático de blocos estiver ligado, passa depois ao bloco seguinte, e se Repetir estiver ligado o ciclo recomeça: com um bloco selecionado e o avanço automático ligado, a imagem inteira é um ciclo, por isso o ciclo espera pelo último bloco e recomeça do primeiro. No modo por colunas, as Notas de classe substituem a leitura contínua do brilho: cada sonda toca a sua nota só quando a classe por baixo muda, e o cursor Duração da nota define quanto tempo essa nota dura; precisa da máscara de segmentação ligada. Premir Esc pára-a. O painel abaixo mostra o tempo estimado de leitura. Com a câmera ao vivo aberta, a leitura funciona no modo Coluna: as sondas descem a frame viva, e só a faixa das sondas é quantizada, para a câmera manter a cadência; no modo linha a leitura espera pela imagem, porque a varredura de linhas precisa da imagem inteira.",
    "The manual is here. Tap the ? in the top corner to open Help and read the tutorial.":
      "O manual está aqui. Toque no ? do canto superior para abrir a Ajuda e ler o tutorial.",
    "First steps": "Primeiros passos",
    "Start": "Começar",
    "Back": "Voltar",
    "Continue": "Continuar",
    "Enter HandSight": "Entrar no HandSight",
    "Close": "Fechar",
    // O card do idioma: o titulo e a nota do painel.
    "Language": "Idioma",
    // ===== 06 AI review =====
    "AI review": "Revisão IA",
    "Help: External AI": "Ajuda: IA externa",

    // ===== AI review panel (built by JS) =====

    "API key": "Chave da API",
    "Endpoint": "Endpoint",
    "Full OpenAI-compatible address, for chat completions.":
      "Endereço completo, compatível com OpenAI, para chat completions.",
    "Optional. Leave it empty for a local server without a key.":
      "Opcional. Deixe vazia para um servidor local sem chave.",
    "Clear key": "Limpar chave",
    "Model": "Modelo",
    "Free text. It must be a model that reads images.":
      "Texto livre. Precisa ser um modelo que lê imagens.",
    "Advanced": "Avançado",
    "Optional JSON object, merged into the request body.":
      "Objeto JSON opcional, mesclado no corpo do pedido.",
    "model-name": "nome-do-modelo",
    "Optional": "Opcional",
    "Classes": "Classes",
    "Analyse image": "Analisar imagem",
    "Show mask": "Mostrar máscara",
    "Show AI mask": "Mostrar a máscara da IA",
    "Regions found": "Regiões encontradas",
    "The photo goes to the service you set, at the endpoint you wrote, with the key you give. Nothing else leaves this browser, and the local segmentation keeps working on its own with no key and no network.":
      "A foto vai para o serviço que você configurar, no endpoint que você escrever, com a chave que você fornecer. Nada mais sai deste navegador, e a segmentação local continua funcionando sozinha, sem chave e sem rede.",
    "sends a reduced copy of the photo to the OpenAI-compatible service you set — the endpoint, the optional key and the model are yours — and gets back a spoken description plus the outlines of the regions of the image. The answer is drawn as its own mask, kept apart from the local SegNeXt one, so the two can be compared and each can be turned on or off. The endpoint and the key stay in this browser and no key ships with the app. The app has no backend: if the service does not allow calls from the browser (CORS), the panel says so and nothing is sent anywhere else. The local segmentation keeps working with no key and no network. The outline quality varies with the model and with the picture: this section is where that is judged.":
      "envia uma cópia reduzida da foto ao serviço compatível com OpenAI que você configurar — o endpoint, a chave opcional e o modelo são seus — e recebe de volta uma descrição falada e os contornos das regiões da imagem. A resposta é desenhada como sua própria máscara, separada da máscara local com SegNeXt, para as duas poderem ser comparadas e ligadas ou desligadas cada uma. O endpoint e a chave ficam neste navegador e nenhuma chave vem com o app. O app não tem backend: se o serviço não permitir chamadas do navegador (CORS), o painel avisa e nada é enviado para outro lugar. A segmentação local continua funcionando sem chave e sem rede. A qualidade do contorno varia com o modelo e com a foto: esta seção é onde isso é julgado.",

    // ===== Ecrã: preencher o palco =====
    "Display": "Tela",
    "Help: display": "Ajuda: tela",
    "Display.": "Tela.",
    "Screen fill makes the picture and the live camera cover the whole canvas, cropping the excess at the edges instead of leaving bands around them. It is on by default. The grid, the probe and the automatic reading keep working on exactly the same parts of the picture. Off shows the whole picture fitted inside the canvas. The choice is saved for the next visit.":
      "O preenchimento da tela faz a imagem e a câmera ao vivo cobrirem todo o canvas, cortando o que sobra nas bordas em vez de deixar faixas em volta. Vem ligado por padrão. A grade, a sonda e a leitura automática continuam trabalhando exatamente nas mesmas partes da imagem. Desligado mostra a imagem inteira encaixada no canvas. A escolha fica guardada para a próxima visita.",
    "Screen fill": "Preenchimento da tela",
    "When on, the picture and the live camera cover the whole canvas: they are enlarged until both sides fill the stage, and the excess is cropped at the edges. When off, the whole picture is fitted inside the canvas with bands around it. It is on by default, applies to the still image and to the camera, and the choice is saved for the next visit.":
      "Quando ligado, a imagem e a câmera ao vivo cobrem todo o canvas: são ampliadas até os dois lados preencherem o palco, e o que sobra é cortado nas bordas. Quando desligado, a imagem inteira é encaixada no canvas com faixas em volta. Vem ligado por padrão, vale para a imagem parada e para a câmera, e a escolha fica guardada para a próxima visita.",
    "On by default. Applies to the picture and to the live camera. The choice stays saved for the next visit.":
      "Ligado por padrão. Vale para a imagem e para a câmera ao vivo. A escolha fica guardada para a próxima visita.",

    // ===== 01 Source image =====
    "Source image": "Imagem de origem",
    "Source image.": "Imagem de origem.",
    "Help: source image": "Ajuda: imagem de origem",
    "Choose the photo to analyse: drag a file here, click to browse, or paste a direct image URL. Dropping the file anywhere on the window works too, and so does":
      "Escolha a foto para analisar: arraste um arquivo até aqui, clique para procurar ou cole um URL de imagem direto. Soltar o arquivo em qualquer lugar da janela também funciona, assim como",
    "Ctrl + V": "Ctrl + V",
    "with an image copied to the clipboard — handy for screenshots, and neither opens the system file dialog. It keeps its own resolution and is fitted into the canvas without being stretched or cropped. In Settings, Display, Screen fill (on by default) makes the picture and the live camera cover the whole canvas, cropping the excess at the edges; turn it off to fit the whole picture.":
      "com uma imagem copiada para a área de transferência — útil para capturas de tela, e nenhum dos dois abre o diálogo de arquivos do sistema. Ela mantém a própria resolução e é encaixada no canvas sem ser esticada nem cortada. Em Configurações, Tela, o Preenchimento da tela (ligado por padrão) faz a imagem e a câmera ao vivo cobrirem todo o canvas, cortando o que sobra nas bordas; desligue-o para encaixar a imagem inteira.",
    "Drag your image here, or click to browse. You can also drop a file anywhere on the window or paste with Control V.":
      "Arraste sua imagem até aqui, ou clique para procurar. Você também pode soltar um arquivo em qualquer lugar da janela ou colar com Control V.",
    "Drag your image here": "Arraste sua imagem até aqui",
    "or click to browse": "ou clique para procurar",
    "Load from URL": "Carregar de URL",
    "https://example.com/image.jpg": "https://example.com/image.jpg",
    "Paste a direct link to an image file. The server serving the image must allow cross-origin access.":
      "Cole um link direto para um arquivo de imagem. O servidor que fornece a imagem precisa permitir acesso entre origens (CORS).",
    "Load Image URL": "Carregar URL da imagem",

    // ===== 02 Quantization =====
    "Quantization": "Quantização",
    "Quantization filter": "Filtro de quantização",
    "Help: quantization": "Ajuda: quantização",
    "applies the tone levels and smoothing to":
      "aplica os níveis de tom e a suavização em",
    "; switch it off to compare with the original photograph.":
      "; desligue-o para comparar com a fotografia original.",
    "Colourise": "Coloração",
    "decides what the tone levels carry: on, each dot keeps the real colour of the photograph, so however many Levels you pick the hue stays true and only the brightness steps get coarser; off,":
      "decide o que os níveis de tom carregam: ligada, cada ponto mantém a cor real da fotografia, então quantos Níveis você escolher o matiz permanece fiel e apenas os degraus de brilho ficam mais grossos; desligada,",
    "is plain gray levels.": "mostra apenas níveis de cinza.",
    "White balance": "Equilíbrio de branco",
    "measures the colour cast of the lighting once per image and removes most of it, so clouds and white surfaces stop looking yellow or blue.":
      "mede o tom de cor da iluminação uma vez por imagem e remove a maior parte dele, então nuvens e superfícies brancas deixam de parecer amarelas ou azuis.",
    "Levels": "Níveis",
    "(2–12) sets how many luminance levels the image is reduced to: fewer levels look more abstract.":
      "(2–12) define em quantos níveis de luminância a imagem é reduzida: menos níveis deixam a imagem mais abstrata.",
    "Kernel": "Kernel",
    "(1–15) is the size of the median filter window: bigger values remove more noise and soften edges.":
      "(1–15) é o tamanho da janela do filtro de mediana: valores maiores removem mais ruído e suavizam as bordas.",
    "Quadrants": "Quadrantes",
    "(1, 4, 9, 16 or 25) overlays a selectable square grid on the reference image: 1 means no grid, and the others split it into 2×2, 3×3, 4×4 or 5×5 blocks. Every block keeps the same proportion as the whole picture.":
      "(1, 4, 9, 16 ou 25) sobrepõe uma grade quadrada selecionável na imagem de referência: 1 significa sem grade, e os outros valores a dividem em blocos 2×2, 3×3, 4×4 ou 5×5. Cada bloco mantém a mesma proporção da imagem inteira.",
    "When off, panel B is shown in gray levels only. When on, the tone levels carry the real colour of every pixel, so however many Levels you choose the hue stays true and only the brightness steps get coarser. The colour name and swatch are only shown while this switch is on. The tone reading is never affected: it always uses the brightness of each point.":
      "Quando desligada, o painel B é mostrado apenas em níveis de cinza. Quando ligada, os níveis de tom carregam a cor real de cada pixel, então quantos Níveis você escolher o matiz permanece fiel e apenas os degraus de brilho ficam mais grossos. O nome da cor e a amostra só aparecem enquanto esta chave estiver ligada. A leitura de tom nunca é afetada: ela sempre usa o brilho de cada ponto.",
    "When on, the colour cast of the lighting is measured once per image and most of it is removed, so white surfaces and gray clouds stop looking yellow or blue and the spoken colour names match what the eye expects. Part of the correction is kept back so a scene that is genuinely blue or green keeps its own balance. Switch it off to keep the photograph exactly as it was captured. The tone reading is never affected: it always uses the brightness of each point.":
      "Quando ligado, o tom de cor da iluminação é medido uma vez por imagem e a maior parte dele é removida, então superfícies brancas e nuvens cinzas deixam de parecer amarelas ou azuis e os nomes de cor falados correspondem ao que o olho espera. Parte da correção é mantida para que uma cena genuinamente azul ou verde conserve o próprio equilíbrio. Desligue-o para manter a fotografia exatamente como foi capturada. A leitura de tom nunca é afetada: ela sempre usa o brilho de cada ponto.",
    "How many brightness levels the image is reduced to, from 2 to 12. Fewer levels make the image more abstract; more levels keep more detail. With Colourise on the real colours survive at any setting; with it off the image is gray levels only.":
      "Em quantos níveis de brilho a imagem é reduzida, de 2 a 12. Menos níveis deixam a imagem mais abstrata; mais níveis preservam mais detalhes. Com a Coloração ligada, as cores reais sobrevivem em qualquer ajuste; com ela desligada, a imagem fica apenas em níveis de cinza.",
    "Larger kernel values remove more noise and soften the edges.":
      "Valores maiores de kernel removem mais ruído e suavizam as bordas.",
    "Divides the reference image into selectable blocks. Choose 1 for no grid, or 4, 9, 16 or 25 blocks arranged as 2 by 2, 3 by 3, 4 by 4 or 5 by 5 so every block keeps the image proportion. Select a block to enlarge that area in HandSight Perception; select it again to restore the full image.":
      "Divide a imagem de referência em blocos selecionáveis. Escolha 1 para não ter grade, ou 4, 9, 16 ou 25 blocos organizados como 2 por 2, 3 por 3, 4 por 4 ou 5 por 5, para que cada bloco mantenha a proporção da imagem. Selecione um bloco para ampliar essa área na Percepção HandSight; selecione-o novamente para restaurar a imagem inteira.",
    // O volume do tom
    "Tone volume": "Volume do tom",
    "(0–100%) sets how loud the tone is: it changes the tone of the probe, the voices of the column mode and the class notes, and the automatic reading uses the same volume.":
      "(0–100%) define quão alto é o tom: muda o tom da sonda, as vozes do modo coluna e as notas de classe, e a leitura automática usa o mesmo volume.",
    "How loud the tone is, from 0 to 100 per cent. It changes the tone of the probe, the voices of the column mode and the class notes; the automatic reading uses the same volume.":
      "Quão alto é o tom, de 0 a 100 por cento. Muda o tom da sonda, as vozes do modo coluna e as notas de classe; a leitura automática usa o mesmo volume.",

    // ===== 03 Segmentation (built by deeplab.js) =====
    "Segmentation": "Segmentação",
    "External AI": "IA Externa",
    "Enable mask": "Ativar máscara",
    "Help: segmentation": "Ajuda: segmentação",
    "overlays the detected classes on":
      "sobrepõe as classes detectadas em",
    "and lets the class be spoken as the probe moves.":
      "e permite que a classe seja falada conforme a sonda se move.",
    "Describe the image": "Descrever a imagem",
    "When a new segmentation arrives, speaks the classes the model found in the picture — for example, in the image there are sky, mountain and tree. Only the classes that pass the Min area and Confidence filters are named. The live camera and the training mode are not described.":
      "Quando chega uma segmentação nova, fala as classes que o modelo encontrou na imagem — por exemplo, na imagem há céu, montanha e árvore. Só as classes que passam nos filtros de Área mínima e de Confiança são ditas. A câmara ao vivo e o modo de treino não são descritos.",
    "speaks the classes the model found when a new segmentation arrives — a spoken picture of the whole image, from the largest class to the smallest; it respects the Min area and Confidence filters and stays quiet on the live camera and during training.":
      "fala as classes que o modelo encontrou quando chega uma segmentação nova — um retrato falado da imagem inteira, da classe maior para a menor; respeita os filtros de Área mínima e de Confiança e fica calada na câmara ao vivo e durante o treino.",
    "Backbone": "Backbone",
    "chooses which SegNeXt runs: they all know the same 150 ADE20K classes and differ in size and precision.":
      "escolhe que SegNeXt é que corre: todos conhecem as mesmas 150 classes do ADE20K e diferem no tamanho e na precisão.",
    "Opacity": "Opacidade",
    "sets how strongly the mask covers":
      "define quão fortemente a máscara cobre",
    "Min area": "Área mínima",
    "hides classes smaller than the chosen share of the image.":
      "esconde classes menores que a fração escolhida da imagem.",
    "Confidence": "Confiança",
    "hides the whole class when the model is not sure enough about it.":
      "esconde a classe inteira quando o modelo não tem certeza suficiente sobre ela.",
    "Overall confidence": "Confiança geral",
    "is the average confidence of the classes on the mask, with each class counting according to the area it covers. The model runs in a background worker, and its weights are kept for the offline use.":
      "é a confiança média das classes que aparecem na máscara, com cada classe pesando conforme a área que cobre. O modelo é executado em um worker em segundo plano, e os seus pesos ficam guardados para o uso sem ligação.",
    "When on, the detected classes are overlaid on panel B and spoken with audio guidance when the class changes. The model is loaded as soon as the app opens and its weights are kept for offline use.":
      "Quando ativada, as classes detectadas são sobrepostas no painel B e faladas com a orientação por áudio quando a classe muda. O modelo é carregado mal a app abre e os seus pesos ficam guardados para o uso sem ligação.",
    "Hide detected classes that occupy less than the selected percentage of the image.":
      "Esconde as classes detectadas que ocupam menos que a porcentagem selecionada da imagem.",
    "Hide the whole class when its average confidence is below the selected threshold. A class the model is unsure about is removed as a whole, never in pieces.":
      "Esconde a classe inteira quando a confiança média dela fica abaixo do limite selecionado. Uma classe da qual o modelo não tem certeza sai inteira, nunca em pedaços.",
    "The average confidence of the classes shown on the mask, weighted by the area each one covers.":
      "A confiança média das classes que aparecem na máscara, pesada pela área que cada uma cobre.",
    "The picture keeps its own resolution and becomes the reference in":
      "A imagem mantém a própria resolução e vira a referência em",
    ". Dropping a file anywhere on the window works too, and so does":
      ". Soltar um arquivo em qualquer lugar da janela também funciona, e o mesmo vale com",

    // ===== 04 Automatic reading =====
    "Automatic reading": "Leitura automática",
    "Automatic reading.": "Leitura automática.",
    "Read automatically": "Ler automaticamente",
    "Help: automatic reading": "Ajuda: leitura automática",
    "in": "em",
    "Auto-advance blocks": "Avanço automático de blocos",
    "Vertical step": "Passo vertical",
    "Speed": "Velocidade",
    "Column mode": "Modo coluna",
    "When on, a centred vertical strip of the area is split into equally spaced columns and every column has a probe. All the probes descend at the same time, aligned: each one plays its own note (the first is C, the second D, and so on), comes from its own side, and sounds as loud as the brightness of the point. Only the central column says the class it recognizes. The Vertical step slider does not apply to this mode.":
      "Quando ligado, uma faixa vertical centrada da área é dividida em colunas igualmente espaçadas, e cada coluna tem uma sonda. Todas as sondas descem ao mesmo tempo, alinhadas: cada uma toca a sua nota (a primeira é Dó, a segunda Ré, e assim por diante), vem do seu lado, e soa com a intensidade do brilho do ponto. Só a coluna central diz a classe que reconhece. O slider Passo vertical não se aplica a este modo.",
    "Probes": "Sondas",
    "How many columns the strip is split into, and so how many probes descend together. The number is always odd, so one probe sits exactly on the centre of the strip: that one is the reference, and it is the one that says the class, the colour and the level. More probes give a finer map of the strip.":
      "Em quantas colunas a faixa é dividida, e portanto quantas sondas descem juntas. O número é sempre ímpar, então uma sonda fica exactamente no centro da faixa: essa é a referência, e é a que diz a classe, a cor e o nível. Mais sondas dão um mapa mais fino da faixa.",
    "Strip width": "Largura da faixa",
    "How wide the centred strip is, measured in quadrants of the picture. A quadrant is one block of the grid, so with a block selected one quadrant fills that whole block, and the strip is the block itself; without a selection it is the grid's own share of the width, from the middle third of a 3 by 3 grid to the whole area. The widest value follows the quadrant count: with 9 quadrants it is 3, with 1 quadrant it is 1. The strip never leaves the area being read.":
      "Quão larga é a faixa centrada, medida em quadrantes da imagem. Um quadrante é um bloco da grade, então com um bloco selecionado um quadrante preenche esse bloco inteiro, e a faixa é o próprio bloco; sem seleção, é a parcela da largura que corresponde à grade, do terço central de uma grade 3 por 3 até a área toda. O valor mais largo segue a contagem de quadrantes: com 9 quadrantes é 3, com 1 quadrante é 1. A faixa nunca sai da área que está sendo lida.",
    "Class notes": "Notas de classe",
    "When on, the probes stop reading the brightness continuously: each probe plays its own note only when the class under it changes, as a short note. It needs the segmentation mask on, because the class comes from the mask.":
      "Quando ligado, as sondas deixam de ler o brilho continuamente: cada sonda toca a sua nota só quando a classe por baixo dela muda, como uma nota curta. Precisa da máscara de segmentação ligada, porque a classe vem da máscara.",
    "Note length": "Duração da nota",
    "How long the note of each probe lasts when the class under it changes, from 100 to 2000 milliseconds.":
      "Quanto tempo dura a nota de cada sonda quando a classe por baixo dela muda, de 100 a 2000 milissegundos.",
    "The class notes need the segmentation mask on.":
      "As notas de classe precisam da máscara de segmentação ligada.",
    "Loop": "Repetir",
    "When on, the cycle starts again after a pause of 200 milliseconds. With a block selected and Auto-advance blocks on, one cycle is the whole picture: the loop waits for the last block and then starts again from the first, instead of reading the same block over and over. Without a selection, or in column mode, the reading starts again on the same area. It takes precedence over Auto-advance blocks when there is no block to move to. It can be changed at any time, even while automatic reading is off; the setting takes effect when the reading ends.":
      "Quando ligado, o ciclo recomeça depois de uma pausa de 200 milissegundos. Com um bloco selecionado e o Avanço automático de blocos ligado, um ciclo é a imagem toda: o Repetir espera pelo último bloco e só aí começa de novo pelo primeiro, em vez de ler o mesmo bloco sem parar. Sem seleção, ou no modo coluna, a leitura recomeça na mesma área. Tem precedência sobre Avanço automático de blocos: a área lida não muda. Pode ser alterado a qualquer momento, mesmo com a leitura automática desligada; a configuração entra em vigor quando a leitura termina.",
    "When on, after finishing automatic reading of a block, automatically selects the next block (left to right, top to bottom) and continues reading. It can be changed at any time, even while automatic reading is off; the setting takes effect when a block finishes.":
      "Quando ligado, ao terminar a leitura automática de um bloco, seleciona automaticamente o próximo bloco (da esquerda para a direita, de cima para baixo) e continua a leitura. Pode ser alterado a qualquer momento, mesmo com a leitura automática desligada; a configuração entra em vigor quando um bloco termina.",
    "How many pixels the automatic probe reads per second. Lower values are slower and easier to follow; higher values sweep the image faster.":
      "Quantos pixels a sonda automática lê por segundo. Valores menores são mais lentos e fáceis de acompanhar; valores maiores percorrem a imagem mais rápido.",
    "Vertical step as a percentage of the block height. 1% means the probe moves to the next line immediately; higher values skip lines for a faster but coarser sweep. The first line is always read.":
      "Passo vertical como uma porcentagem da altura do bloco. 1% significa que a sonda passa imediatamente para a próxima linha; valores maiores pulam linhas para uma varredura mais rápida, porém mais grosseira. A primeira linha é sempre lida.",
    "Per block": "Por bloco",
    "All 9 blocks": "Todos os 9 blocos",
    "Estimated time to read the area once, and all the blocks together, based on the speed, the kernel and the number of quadrants.":
      "Tempo estimado para ler a área uma vez, e todos os blocos juntos, com base na velocidade, no kernel e no número de quadrantes.",

    // ===== 05 Voice guidance =====
    "Voice guidance": "Orientação por voz",
    "Voice guidance.": "Orientação por voz.",
    "Help: voice guidance": "Ajuda: orientação por voz",
    "Turns all spoken feedback on or off; the tone reading is not affected, and the individual options keep their settings while it is off. Choose what the browser speaks while the probe moves across":
      "Liga ou desliga todo o retorno falado; a leitura de tom não é afetada, e as opções individuais mantêm seus ajustes enquanto ela está desligada. Escolha o que o navegador fala enquanto a sonda se move por",
    "and while automatic reading scans the image.":
      "e enquanto a leitura automática percorre a imagem.",
    "Spatial audio": "Áudio espacial",
    ", the first option, is not spoken guidance: it moves the tone to the side that matches where the probe is, so the left edge of":
      ", a primeira opção, não é orientação falada: ela move o tom para o lado que corresponde à posição da sonda, então a borda esquerda de",
    "sounds on the left ear and the right edge on the right — headphones make it clearer, and the pitch still carries the brightness level. It works whether or not the spoken guidance is on. A value is announced only when it changes. When several values change together, they are spoken in this order: quadrant, brightness level, class, class confidence, then color. Selecting or deselecting a block in":
      "soa no ouvido esquerdo e a borda direita no direito — com fones de ouvido fica mais claro, e a altura da nota ainda carrega o nível de brilho. Funciona com a orientação por voz ligada ou desligada. Um valor é anunciado apenas quando muda. Quando vários valores mudam juntos, eles são falados nesta ordem: quadrante, nível de brilho, classe, confiança da classe e por último cor. Selecionar ou desmarcar um bloco em",
    "is also announced. When the class or the selected block changes, the sentence in progress is cut so the new value is heard at once. Use":
      "também é anunciado. Quando a classe ou o bloco selecionado muda, a frase em andamento é cortada para que o novo valor seja ouvido imediatamente. Use",
    "Speech rate": "Velocidade da fala",
    "to make the words faster or slower, and":
      "para deixar as palavras mais rápidas ou mais lentas, e",
    "Voice volume": "Volume da voz",
    "to make the spoken guidance louder or quieter — the tone keeps its own volume. Voice availability depends on the browser and the system voices installed.":
      "para deixar a orientação falada mais alta ou mais baixa — o tom mantém o seu próprio volume. A disponibilidade de vozes depende do navegador e das vozes instaladas no sistema.",
    "LOADING": "CARREGANDO",
    "How loud the spoken guidance is, from 0 to 100 per cent. It changes every sentence the app speaks; the tone keeps its own volume.":
      "O volume da orientação falada, de 0 a 100 por cento. Muda todas as frases que a app diz; o tom mantém o seu próprio volume.",
    "Turns all spoken guidance on or off. The tone reading is not affected. The individual options keep their settings while guidance is off.":
      "Liga ou desliga toda a orientação falada. A leitura de tom não é afetada. As opções individuais mantêm seus ajustes enquanto a orientação está desligada.",
    "When on, the tone comes from the side that matches the point being read: the left edge of panel B sounds on the left, the right edge on the right, and the middle of the panel in the centre. Headphones give the clearest effect; with speakers it is weaker. The pitch of the note still carries the brightness level, so position and level stay separate information. When off, every tone is centred as before.":
      "Quando ligado, o tom vem do lado que corresponde ao ponto sendo lido: a borda esquerda do painel B soa à esquerda, a borda direita à direita, e o meio do painel no centro. Fones de ouvido dão o efeito mais claro; com caixas de som ele é mais fraco. A altura da nota ainda carrega o nível de brilho, então posição e nível permanecem como informações separadas. Quando desligado, todo tom fica centralizado como antes.",
    "Read quadrants": "Ler quadrantes",
    "Read color": "Ler cor",
    "Read brightness level": "Ler nível de brilho",
    "Read class": "Ler classe",
    "Read class confidence": "Ler confiança da classe",
    "Say control states": "Dizer estados dos controles",
    "Speaks the name and the state of a switch when it changes — for example “Camera, on” — and says which panel is open. It waits for the screen reader to finish, so the two voices never talk over each other, and it only says what the screen reader cannot know.":
      "Fala o nome e o estado de um interruptor quando muda — por exemplo “Câmera, ligada” — e diz em que painel se está. Espera que o leitor de tela termine, para as duas vozes nunca se atropelarem, e só diz o que o leitor de tela não pode saber.",
    "Live processing": "Processamento ao vivo",
    "Speed of the spoken words, from half speed to three times the normal speed.":
      "Velocidade das palavras faladas, de metade da velocidade até o triplo da velocidade normal.",
    "Each enabled option is spoken while the image is explored, as long as Voice guidance is on. Repeated values are skipped, but a value is spoken again after it changes. Class confidence is spoken as a number only. Spatial audio, the first option in this panel, is separate from the spoken guidance: it only moves the tone to the left or the right, and works with Voice guidance off as well.":
      "Cada opção habilitada é falada enquanto a imagem é explorada, desde que a Orientação por voz esteja ligada. Valores repetidos são ignorados, mas um valor é falado novamente depois que muda. A confiança da classe é falada apenas como um número. O Áudio espacial, a primeira opção deste painel, é separado da orientação falada: ele apenas move o tom para a esquerda ou para a direita, e funciona também com a Orientação por voz desligada.",

    // ===== 06 A imagem =====
    "The picture":
      "A imagem",
    "The picture.":
      "A imagem.",
    "This is the image turned into a simulated sensor output, at the photo's own resolution: reduced to the chosen brightness levels and smoothed by the median filter. Everything you hear — the tone, the reading, the mask and the voice — measures this picture.":
      "Esta é a imagem transformada em uma simulação de saída de sensor, na resolução da própria foto: reduzida aos níveis de brilho escolhidos e suavizada pelo filtro de mediana. Tudo o que você ouve — o tom, a leitura, a máscara e a voz — mede esta imagem.",
    "Load your own image.":
      "Carregue a sua imagem.",
    "In the Image panel: drag a file onto the drop area, click it to browse, or paste a direct image URL. Dropping a file anywhere on the window works too, and so does Ctrl + V with a screenshot on the clipboard. The picture keeps its own resolution and is fitted into the canvas without stretching or cropping.":
      "No painel Imagem: arraste um arquivo para a área de soltar, clique nela para procurar, ou cole um endereço direto da imagem. Soltar um arquivo em qualquer ponto da janela também funciona, e também o Ctrl + V com uma captura de tela na área de transferência. A imagem guarda a própria resolução e é encaixada na tela sem esticar nem cortar.",
    "Hear it.":
      "Ouça.",
    "Press and hold anywhere on the picture to hear the brightness level at that point as a note: level 1, the darkest, plays C (do), then D (re), E (mi) and up the scale. Keep holding to sustain the note, drag to glide between levels, release to stop. With the picture focused, the arrow keys move the probe and play the same notes.":
      "Pressione e segure em qualquer ponto da imagem para ouvir o nível de brilho daquele ponto como uma nota: o nível 1, o mais escuro, toca C (dó), depois D (ré), E (mi) e assim por diante na escala. Segure para sustentar a nota, arraste para deslizar entre os níveis, solte para parar. Com a imagem em foco, as setas movem a sonda e tocam as mesmas notas.",
    "Quadrants and reading.":
      "Quadrantes e leitura.",
    "With Quadrants above 1, turn the mode on and pick a block to see that area enlarged; turn it off to bring the full picture back. Automatic reading, in the Reading panel, sweeps the notes for you line by line, while a block is selected.":
      "Com Quadrantes acima de 1, ligue o modo e escolha um bloco para ver apenas aquela área ampliada; desligue o modo para trazer a imagem inteira de volta. A leitura automática, no painel Leitura, varre as notas para você, linha por linha, enquanto um bloco estiver selecionado.",
    "Spatial audio.":
      "Áudio espacial.",
    "With it on, in the Voice panel, the note follows the probe sideways: what is on the left of the picture is heard on the left, and what is on the right on the right.":
      "Com ele ligado, no painel Voz, a nota acompanha a sonda para os lados: o que está na esquerda da imagem é ouvido na esquerda, e o que está na direita, na direita.",
    "Segmentation.":
      "Segmentação.",
    "The Segmentation panel names what is in the picture — the 150 classes of ADE20K — with the confidence of each, spoken as the probe moves. The mask is drawn by the SegNeXt, whose weights come with the app: nothing is downloaded and nothing is sent anywhere.":
      "O painel Segmentação dá nome ao que está na imagem — as 150 classes do ADE20K — com a confiança de cada uma, falada enquanto a sonda se move. A máscara é desenhada pela SegNeXt, cujos pesos vêm com o app: nada é baixado e nada é enviado para lugar nenhum.",
    // ===== 08 O tutorial: como colocar uma imagem =====
    "How to add an image": "Como colocar uma imagem",
    "Settings": "Configurações",
    "Help": "Ajuda",
    "Four steps, and the picture is on the screen.":
      "Quatro passos, e a imagem está na tela.",
    "Press Image.":
      "Toque em Imagem.",
    "The Image button opens the file picker directly.":
      "O botão Imagem abre o seletor de arquivos diretamente.",
    "Choose the photo.":
      "Escolha a foto.",
    "Pick the file in the dialog. Dropping a file on the window and Ctrl + V work too.":
      "Escolha o arquivo no diálogo. Soltar um arquivo na janela e o Ctrl + V também funcionam.",
    "Or use the camera.":
      "Ou use a câmera.",
    "The picture appears.":
      "A imagem aparece.",
    "Quadrants divides it into blocks, and the arrows walk through them.":
      "Quadrantes divide a imagem em blocos, e as setas percorrem eles.",

    // ===== Status line, credits and tool buttons =====
    "Created by": "Criado por",
    "Switch to light theme": "Mudar para o tema claro",

    // ===== As setas do controle =====
    // O nome da seta esquerda muda com a camera: com ela aberta, a seta liga
    // o processamento ao vivo. Os dois nomes vivem aqui, na mesma secção dos
    // outros aria-label, porque e de um aria-label que se trata.
    "Move selection left": "Mover a seleção para a esquerda",
    "Open camera": "Abrir a câmera",
    "Capture image": "Capturar imagem",
    // As outras três setas andam entre blocos no modo quadrantes ou movem a sonda.
    "Move selection up": "Mover a seleção para cima",
    "Move selection down": "Mover a seleção para baixo",
    "Move selection right": "Mover a seleção para a direita",
    // O nome da seta segue o trabalho que ela tem agora: fora do modo
    // quadrantes a seta mexe na sonda, e é isso que o nome tem de dizer.
    "Move probe up": "Mover a sonda para cima",
    "Move probe down": "Mover a sonda para baixo",
    "Move probe left": "Mover a sonda para a esquerda",
    "Move probe right": "Mover a sonda para a direita",
    // E as setas que não têm trabalho: o nome diz porquê.
    "Not available with the camera on": "Indisponível com a câmera ligada",
    "Start live processing": "Ligar o processamento ao vivo",
    "Stop live processing": "Parar o processamento ao vivo",

    // ===== Os nomes das regiões =====
    // São os aria-label dos grupos: quem não vê a tela ouve o nome da zona
    // em que está. Vêm em inglês no HTML e no JS, e o passeio de tradução
    // troca-os se a frase estiver aqui.
    "Image controls": "Controles da imagem",
    "Directional controls": "Controles de direção",
    "Functions": "Funções",
    "Settings sections": "Seções das configurações",
    "Help subjects": "Assuntos da ajuda",
    "Help: training": "Ajuda: treino",
    "Segmentation legend": "Legenda da segmentação",

    // ===== O modo de treino =====
    // O botão do menu, o painel, e os nomes que as setas carregam enquanto
    // o treino está ligado.
    "Training": "Treino",
    "Training mode": "Modo de treino",
    "Level": "Nível",
    "Picture": "Imagem",
    "Beginner": "Iniciante",
    "Intermediate": "Intermediário",
    "Advanced": "Avançado",
    "Previous training picture": "Imagem de treino anterior",
    "Next training picture": "Próxima imagem de treino",
    "Harder training level": "Nível de treino mais difícil",
    "Easier training level": "Nível de treino mais fácil",
    "Left and right change the picture. Up and down change the difficulty.":
      "A esquerda e a direita mudam a imagem. A de cima e a de baixo mudam a dificuldade.",
    "The stage gets a picture made of flat geometric shapes — circles, squares, triangles, diamonds and rectangles — filled with different grays, so the tones have something to read. The mask is simulated: the shapes are known, so the app knows exactly what is under the probe without running a model. Three levels of difficulty: Beginner has one or two shapes and three tone levels, Intermediate has three or four shapes and five tone levels, and Advanced has five to seven shapes and eight tone levels, with grays that are closer together. The left and right arrows change the picture; the up and down arrows change the difficulty. Everything else works as usual: the automatic reading sweeps the picture, and the tones carry the brightness of each point.":
      "O palco recebe uma imagem feita de formas geométricas planas — círculos, quadrados, triângulos, losangos e retângulos — preenchidas com cinzas diferentes, para que os tons tenham algo a ler. A máscara é simulada: as formas são conhecidas, então o programa sabe exatamente o que está debaixo da sonda sem correr um modelo. Três níveis de dificuldade: Iniciante tem uma ou duas formas e três níveis de tom, Intermediário tem três ou quatro formas e cinco níveis de tom, e Avançado tem de cinco a sete formas e oito níveis de tom, com cinzas mais próximos uns dos outros. As setas da esquerda e da direita mudam a imagem; as setas de cima e de baixo mudam a dificuldade. Tudo o resto funciona como sempre: a leitura automática percorre a imagem, e os tons carregam o brilho de cada ponto.",
    "Turns the training mode on or off. While it is on, the stage shows a picture made of geometric shapes instead of a photograph, the mask is simulated, and the arrows change the picture and the difficulty.":
      "Liga ou desliga o modo de treino. Enquanto estiver ligado, o palco mostra uma imagem feita de formas geométricas em vez de uma fotografia, a máscara é simulada, e as setas mudam a imagem e a dificuldade.",

    // O manual está na página 1 do onboarding (o ? do canto superior direito).
    "The manual is in the Help button.": "O manual está no botão de Ajuda.",
    "The ? at the top right, here and in the app, opens a quick guide of every function: the camera, the live camera, the automatic reading, the segmentation, the training and the rest.":
      "O ? no canto superior direito, aqui e na app, abre um guia rápido de todas as funções: a câmera, a câmera ao vivo, a leitura automática, a segmentação, o treino e o resto.",

    // ===== A lanterna =====
    // O nome do botao (o texto que se ve). Os estados sao mensagens: vao
    // no bloco `msg` mais abaixo.
    "Torch": "Lanterna",

    // ===== O manual rápido (src/features/helpContent.js) =====
    // O resumo de cada função e o passo a passo. As chaves são as frases em
    // inglês do ficheiro do conteúdo.
    "Step by step": "Passo a passo",
    "The camera": "A câmera",
    "Live camera": "Câmera ao vivo",
    "Quadrants and the probe": "Quadrantes e a sonda",
    "Install and offline": "Instalar e usar sem net",

    // A câmera
    "The camera opens as a live camera: the video is on the stage and the whole HandSight runs on it, frame by frame. When you close it, the frame on screen becomes a picture, and it is processed again from the start.":
      "A câmera abre como câmera ao vivo: o vídeo fica no palco e o HandSight inteiro roda sobre ele, quadro a quadro. Quando a fecha, o quadro que estava na tela vira imagem, e é processado outra vez do princípio.",
    "Press Camera.": "Aperte Câmera.",
    "The live camera opens: the video is on the stage and the tones, the classes and the mask follow what the camera sees. Nothing is recorded and nothing is sent away: the image stays on this device.":
      "A câmera ao vivo abre: o vídeo fica no palco e os tons, as classes e a máscara acompanham o que a câmera está vendo. Nada é gravado e nada é enviado: a imagem fica neste aparelho.",
    "Move around, and listen.": "Mova-se e escute.",
    "Every frame goes through the same machine as a photo. The tone measures the centre of the frame, and the mask follows what is in front of you.":
      "Cada quadro passa pela mesma máquina que uma foto. O tom mede o centro do quadro, e a máscara acompanha o que está à sua frente.",
    "Press Camera again to keep the picture.":
      "Aperte Câmera outra vez para ficar com a imagem.",
    "The camera closes and the frame on screen becomes a photo. It goes through the whole process again — filter, segmentation, reading — and the photo stays on the stage, ready for the quadrants.":
      "A câmera fecha e o quadro que estava na tela vira uma foto. Passa pelo processo inteiro outra vez — filtro, segmentação, leitura — e a foto fica no palco, pronta para os quadrantes.",
    "Press Torch to change the light.": "Aperte Lanterna para mudar a luz.",
    "The torch button floats in the top right corner of the picture, and only appears while the camera is open. It has three states: off, automatic and always on. In automatic, the app turns it on when the scene is dark and turns it off when there is light again.":
      "O botão da lanterna flutua no canto superior direito da imagem, e só aparece com a câmera aberta. Tem três estados: desligada, automática e sempre acesa. No automático, o programa acende quando a cena está escura e apaga quando volta a haver luz.",
    "If there is no camera, or the permission is refused, HandSight says so and the photo options keep working.":
      "Se não houver câmera, ou se a permissão for recusada, o HandSight avisa e as opções de foto continuam a funcionar.",

    // A câmera ao vivo
    "The live camera runs the whole HandSight on the video, frame by frame: the tones, the classes and the mask follow what the camera sees. It is for looking around. The picture is what you get when you close it.":
      "A câmera ao vivo roda o HandSight inteiro sobre o vídeo, quadro a quadro: os tons, as classes e a máscara acompanham o que a câmera está vendo. É para olhar em volta. A imagem é o que fica quando a fecha.",
    "The camera opens already processing.": "A câmera abre já a processar.",
    "There is no separate live mode to turn on: pressing Camera opens the live camera, and the processing starts with it.":
      "Não há um modo ao vivo à parte para ligar: apertar Câmera abre a câmera ao vivo, e o processamento começa com ela.",
    "Press the left arrow to stop the processing.": "Aperte a seta da esquerda para parar o processamento.",
    "The camera stays open and the stage shows the raw camera, without the filter and without the mask. Press it again to start the processing over.":
      "A câmera continua aberta e o palco mostra a câmera crua, sem filtro e sem máscara. Aperte outra vez para o processamento voltar.",
    "Read the label on the picture.": "Leia a etiqueta na imagem.",
    "It says the rate of the live processing, in frames per second — the number that says whether this machine keeps up.":
      "Ela diz a cadência do processamento ao vivo, em quadros por segundo — o número que diz se esta máquina dá conta.",
    "Read automatically while the camera is open.":
      "Leia automaticamente com a câmera aberta.",
    "With Column mode on, the automatic reading keeps reading the live frame: the probes descend the strip as the camera sees it, and only the strip of the probes is quantized, so the machine keeps up. In line mode the reading waits for the picture, because the line sweep needs the whole image.":
      "Com o modo Coluna ligado, a leitura automática continua a ler a frame viva: as sondas descem a faixa como a câmera a vê, e só a faixa das sondas é quantizada, para a máquina dar conta. No modo linha a leitura espera pela imagem, porque a varredura de linhas precisa da imagem inteira.",
    "Press Camera again to close and keep the picture.": "Aperte Câmera outra vez para fechar e ficar com a imagem.",
    "The frame on screen becomes a photo and is processed again from the start: what was measured live is measured again on the photo, at the full size.":
      "O quadro que estava na tela vira uma foto e é processado outra vez do princípio: o que foi medido ao vivo é medido outra vez na foto, no tamanho inteiro.",
    "The camera closes by itself when the window loses focus, so it is never left on by accident.":
      "A câmera fecha sozinha quando a janela perde o foco, para nunca ficar ligada sem querer.",

    // Quadrantes e a sonda
    "Quadrants split the picture into blocks, and the probe reads the point under your finger. Use the blocks to hear one small detail of a big picture, and the probe to know exactly where you are.":
      "Os quadrantes dividem a imagem em blocos, e a sonda lê o ponto debaixo do seu dedo. Use os blocos para ouvir um detalhe pequeno de uma imagem grande, e a sonda para saber exatamente onde está.",
    "Press Quadrants.": "Aperte Quadrantes.",
    "The grid appears on the picture and the first block is selected.":
      "A grade aparece na imagem e o primeiro bloco fica selecionado.",
    "Press the arrows.": "Aperte as setas.",
    "The selection moves from block to block; the chosen block is enlarged, and the number in the middle of the control says which one it is.":
      "A seleção passa de bloco em bloco; o bloco escolhido é ampliado, e o número no meio do controle diz qual é.",
    "Press and hold on the picture.": "Pressione e segure na imagem.",
    "The tone of the point under your finger sounds: level 1, the darkest, plays C, and the scale goes up from there. Drag to slide between levels, release to stop.":
      "O tom do ponto debaixo do seu dedo soa: o nível 1, o mais escuro, toca Dó, e a escala sobe a partir daí. Arraste para passar de nível em nível, solte para parar.",
    "With Quadrants on and the picture focused, use the arrow keys.":
      "Com Quadrantes ligado e a imagem focada, use as setas do teclado.",
    "The selection moves from block to block, the same as with the arrow buttons.":
      "A seleção passa de bloco em bloco, igual às setas.",
    "Press Escape.": "Aperte Esc.",
    "The tone stops.": "O tom para.",

    // A leitura automática
    "The automatic reading sweeps the picture for you, line by line or column by column, and plays the tones as it goes. It lets you hear a whole picture without touching the screen.":
      "A leitura automática percorre a imagem por você, linha a linha ou coluna a coluna, e toca os tons enquanto avança. Deixa você ouvir uma imagem inteira sem tocar na tela.",
    "The automatic reading starts. It reads the selected block, or the whole picture when no block is selected.":
      "A leitura automática começa. Ela lê o bloco selecionado, ou a imagem inteira quando não há bloco selecionado.",
    "Press Reading again to stop it.": "Aperte Leitura outra vez para parar.",
    "The Escape key stops it too.": "A tecla Esc também para.",
    "Open Settings, then Reading.": "Abra Configurações e depois Leitura.",
    "Column mode divides a centred strip into columns, each one with its own probe, all descending together. Line mode reads row by row, from the top.":
      "O modo coluna divide uma faixa central em colunas, cada uma com a sua sonda, todas descendo juntas. O modo linha lê linha a linha, de cima para baixo.",
    "Set Probes and Strip width.": "Ajuste Sondas e Largura da faixa.",
    "How many columns read at once, and how wide the strip is, measured in quadrants.":
      "Quantas colunas são lidas ao mesmo tempo, e quão larga é a faixa, medida em quadrantes.",
    "Set Speed and Vertical step.": "Ajuste Velocidade e Passo vertical.",
    "How fast the probes move, and how much they skip between lines. The estimate under the controls says how long the reading takes.":
      "Quão rápido as sondas andam, e quanto saltam entre linhas. A estimativa por baixo dos controles diz quanto tempo a leitura demora.",
    "Turn Class notes on.": "Ligue Notas de classe.",
    "Instead of reading the brightness continuously, each probe plays a short note when the class under it changes. It needs the segmentation mask on.":
      "Em vez de ler o brilho continuamente, cada sonda toca uma nota curta quando a classe debaixo dela muda. Precisa da máscara de segmentação ligada.",
    "Read the live camera in column mode.":
      "Leia a câmera ao vivo no modo Coluna.",
    "With the camera open and Column mode on, the automatic reading reads the live frame: the probes descend the strip as the camera sees it. With Class notes off, only the strip of the probes is quantized, so the camera keeps its rate; with Class notes on, the notes come from the mask and the reading follows the classes.":
      "Com a câmera aberta e o modo Coluna ligado, a leitura automática lê a frame viva: as sondas descem a faixa como a câmera a vê. Com as Notas de classe desligadas, só a faixa das sondas é quantizada, para a câmera manter a cadência; com as Notas de classe ligadas, as notas vêm da máscara e a leitura segue as classes.",
    "With Auto advance on, the reading goes from one block to the next by itself; with Repeat on, it starts again. With the live camera open, the reading works in column mode, on the live frame.":
      "Com Avanço automático ligado, a leitura passa sozinha de um bloco para o seguinte; com Repetir ligado, ela recomeça. Com a câmera ao vivo aberta, a leitura funciona no modo Coluna, sobre a frame viva.",

    // A segmentação
    "The segmentation names what is in the picture - the 150 classes of ADE20K - and draws the mask over it. It is what lets the app say car, person or sky, instead of only a tone.":
      "A segmentação dá o nome do que está na imagem - as 150 classes do ADE20K - e desenha a máscara por cima. É ela que permite ao programa dizer carro, pessoa ou céu, em vez de só um tom.",
    "Open Settings, then Segmentation, and turn the mask switch on.":
      "Abra Configurações, depois Segmentação, e ligue o interruptor da máscara.",
    "The switch at the top of the Segmentation section turns the mask on or off. The mask is computed on this device, by the SegNeXt model. Nothing is downloaded at this moment and nothing leaves the phone.":
      "O interruptor no topo da seção Segmentação liga ou desliga a máscara. A máscara é calculada neste aparelho, pelo modelo SegNeXt. Nada é baixado neste momento e nada sai do telefone.",
    "Wait for the status to say the mask is ready.":
      "Espere o estado dizer que a máscara está pronta.",
    "The first run takes a few seconds; the later ones are faster.":
      "A primeira vez leva alguns segundos; as seguintes são mais rápidas.",
    "Set Opacity.": "Ajuste Opacidade.",
    "How strongly the mask is drawn over the picture. At 0 the mask is still computed and read, but the picture is not covered.":
      "Com que força a máscara é desenhada por cima da imagem. Em 0 a máscara continua a ser calculada e lida, mas a imagem não fica tapada.",
    "Set Minimum area and Confidence.": "Ajuste Área mínima e Confiança.",
    "Classes smaller than the chosen area are dropped, and a class whose confidence is below the limit is removed altogether.":
      "As classes menores que a área escolhida são descartadas, e uma classe cuja confiança fique abaixo do limite é removida por inteiro.",
    "Choose the Backbone.": "Escolha o Backbone.",
    "MSCAN-T is the smallest (17 MB), MSCAN-S the default (53 MB), and B and L the most accurate (106 MB and 187 MB). Changing it analyses the picture again.":
      "O MSCAN-T é o menor (17 MB), o MSCAN-S é o padrão (53 MB), e B e L são os mais precisos (106 MB e 187 MB). Trocar faz a imagem ser analisada de novo.",
    "Move the probe.": "Mova a sonda.",
    "The class under the probe is spoken, with its confidence, when the voice is on.":
      "A classe debaixo da sonda é falada, com a sua confiança, quando a voz está ligada.",

    // A quantização
    "The quantization turns the photo into what a simple sensor would see: the image is reduced to a few brightness levels and smoothed. Fewer levels make it simpler to read, but less detailed.":
      "A quantização transforma a foto no que um sensor simples veria: a imagem é reduzida a poucos níveis de brilho e suavizada. Menos níveis tornam mais fácil de ler, mas com menos detalhe.",
    "Open Settings, then Quantization, and turn the filter on or off.":
      "Abra Configurações, depois Quantização, e ligue ou desligue o filtro.",
    "The switch at the top of the Quantization section turns the whole processing on or off. With it off, the stage shows the untouched photo.":
      "O interruptor no topo da seção Quantização liga ou desliga todo o processamento. Com ele desligado, o palco mostra a foto sem alterações.",
    "Set Levels, from 2 to 12.": "Ajuste Níveis, de 2 a 12.",
    "How many brightness levels the image is reduced to. Fewer levels, a more abstract picture and a simpler scale of notes.":
      "Para quantos níveis de brilho a imagem é reduzida. Menos níveis, uma imagem mais abstrata e uma escala de notas mais simples.",
    "Set Kernel, from 1 to 15.": "Ajuste Kernel, de 1 a 15.",
    "The size of the smoothing window. Bigger values remove more noise and soften the edges.":
      "O tamanho da janela de suavização. Valores maiores tiram mais ruído e suavizam as bordas.",
    "Turn Colourise on or off.": "Ligue ou desligue a Coloração.",
    "On, every level keeps the real colour of that part of the photo; off, the picture is in shades of grey.":
      "Ligada, cada nível guarda a cor real daquela parte da foto; desligada, a imagem fica em tons de cinza.",
    "Turn White balance on or off.": "Ligue ou desligue o Equilíbrio de branco.",
    "On, the colour cast of the light is measured and most of it is removed, so white surfaces stop looking yellow. The tone reading is not affected.":
      "Ligado, o tom de cor da luz é medido e a maior parte dele é retirada, para que as superfícies brancas parem de parecer amarelas. A leitura do tom não muda.",

    // A voz
    "The voice says what the tones only suggest: the block, the brightness level, the class and the colour. The spatial audio moves the tone to the left or the right ear, following the probe.":
      "A voz diz o que os tons só sugerem: o bloco, o nível de brilho, a classe e a cor. O áudio espacial leva o tom para a orelha da esquerda ou da direita, conforme a sonda.",
    "The switch at the top of the Voice section turns all the spoken guidance on or off. The tones keep working.":
      "O interruptor no topo da seção Voz liga ou desliga toda a orientação falada. Os tons continuam funcionando.",
    "Open Settings, then Voice.": "Abra Configurações e depois Voz.",
    "Choose what is said.": "Escolha o que é dito.",
    "Each thing that can be said has its own switch: Quadrants, Colour, Brightness level, Class and Class confidence.":
      "Cada coisa que pode ser dita tem o seu interruptor: Quadrantes, Cor, Nível de brilho, Classe e Confiança da classe.",
    "Set Speech speed.": "Ajuste a Velocidade da fala.",
    "From half speed to twice the normal.": "Da metade da velocidade até o dobro da normal.",
    "Turn Spatial audio on.": "Ligue o Áudio espacial.",
    "The note follows the probe sideways: what is on the left of the picture sounds on the left. Headphones make it clearest.":
      "A nota acompanha a sonda de lado: o que está à esquerda da imagem soa à esquerda. Com fones, o efeito fica mais claro.",
    "When several values change at once, they are spoken in this order: block, brightness level, class, confidence, colour.":
      "Quando vários valores mudam ao mesmo tempo, são falados nesta ordem: bloco, nível de brilho, classe, confiança, cor.",

    // O treino
    "The training mode replaces the photo with flat geometric shapes, so you can practise hearing tones, blocks and classes without needing a picture. The mask is simulated: the app knows what is under the probe.":
      "O modo de treino troca a foto por formas geométricas planas, para você poder praticar a ouvir tons, blocos e classes sem precisar de uma imagem. A máscara é simulada: o programa sabe o que está debaixo da sonda.",
    "The stage shows a picture made of shapes, and the mask is simulated.":
      "O palco mostra uma imagem feita de formas, e a máscara é simulada.",
    "Press the right arrow.": "Aperte a seta da direita.",
    "The next picture of the level.": "A próxima imagem do nível.",
    "Press the left arrow.": "Aperte a seta da esquerda.",
    "The previous picture.": "A imagem anterior.",
    "Press the up arrow.": "Aperte a seta de cima.",
    "A harder level: more shapes and more tone levels. The down arrow goes back to an easier one.":
      "Um nível mais difícil: mais formas e mais níveis de tom. A seta de baixo volta a um mais fácil.",
    "Read the three counters.": "Leia os três contadores.",
    "Level, picture number, and how many tone levels the exercise uses: 3 for Beginner, 5 for Intermediate, 8 for Advanced.":
      "Nível, número da imagem, e quantos níveis de tom o exercício usa: 3 no Iniciante, 5 no Intermediário, 8 no Avançado.",
    "Keep using everything else.": "Continue usando todo o resto.",
    "The automatic reading sweeps the shapes, and the tones carry the brightness of each point.":
      "A leitura automática percorre as formas, e os tons carregam o brilho de cada ponto.",
    "While the training is on, quadrants are off and the levels are forced to 3, 5 or 8. When you leave, your settings come back.":
      "Enquanto o treino está ligado, os quadrantes ficam desligados e os níveis são forçados a 3, 5 ou 8. Quando você sai, as suas configurações voltam.",

    // A revisão por IA
    "The AI review sends a reduced copy of the picture to an AI service that you configure, and gets a description and a list of regions back. Everything else in HandSight works without it, and without any network.":
      "A revisão por IA envia uma cópia reduzida da imagem para um serviço de IA que você configura, e recebe de volta uma descrição e uma lista de regiões. Todo o resto do HandSight funciona sem ela, e sem nenhuma rede.",
    "Open Settings, then External AI.": "Abra Configurações e depois IA Externa.",
    "The switch at the top turns the AI mask on or off. The panel has the endpoint, the key, the model and the button.":
      "O interruptor no topo liga ou desliga a máscara da IA. O painel tem o endereço, a chave, o modelo e o botão.",
    "Fill in the endpoint and the key.": "Preencha o endereço e a chave.",
    "An OpenAI-compatible address, with https. The key stays in this browser tab and is forgotten when you close it.":
      "Um endereço compatível com a OpenAI, com https. A chave fica nesta aba do navegador e é esquecida quando você a fecha.",
    "Fill in the model name.": "Preencha o nome do modelo.",
    "A model that can read images. Advanced takes extra JSON for the request.":
      "Um modelo que sabe ler imagens. O campo Avançado aceita JSON extra para o pedido.",
    "Press Analyse image.": "Aperte Analisar imagem.",
    "The picture is reduced to 768 px on the long side and sent to that service. The description is spoken as soon as it arrives.":
      "A imagem é reduzida para 768 px no lado maior e enviada para esse serviço. A descrição é falada assim que chega.",
    "Turn Show mask on or off.": "Ligue ou desligue Mostrar a máscara.",
    "The regions the AI found are drawn over the picture, apart from the local mask.":
      "As regiões que a IA encontrou são desenhadas por cima da imagem, à parte da máscara local.",
    "This is the only part of HandSight that sends the picture anywhere. Without an endpoint and a key, nothing leaves the device.":
      "Esta é a única parte do HandSight que envia a imagem para algum lugar. Sem endereço e sem chave, nada sai do aparelho.",

    // Instalar e usar sem net
    "HandSight can be installed like an app and works with no network at all. The models come with it, so the segmentation works on a train, in the countryside, or with the data off.":
      "O HandSight pode ser instalado como um aplicativo e funciona sem rede nenhuma. Os modelos vêm com ele, para que a segmentação funcione num trem, no campo, ou com o chip desligado.",
    "Install it from the browser.": "Instale pelo navegador.",
    "Use the install option of Chrome: the menu, then Add to Home screen or Install app.":
      "Use a opção de instalação do Chrome: o menu, e depois Adicionar à tela inicial ou Instalar aplicativo.",
    "Open it from the home screen.": "Abra pela tela inicial.",
    "It then opens full screen, without the browser bars.":
      "Aí ele abre em tela cheia, sem as barras do navegador.",
    "Let the models be saved.": "Deixe os modelos serem guardados.",
    "MSCAN-T (17 MB) and MSCAN-S (53 MB) are saved when the app is installed; the bigger ones are saved the first time you choose them. If a download is interrupted, the app continues it.":
      "O MSCAN-T (17 MB) e o MSCAN-S (53 MB) são guardados quando o aplicativo é instalado; os maiores são guardados na primeira vez que você os escolhe. Se um download for interrompido, o aplicativo continua.",
    "Keep working offline.": "Continue working sem net.",
    "The photo, the tones, the mask and the training never leave the device. Only the AI review uses the network.":
      "A foto, os tons, a máscara e o treino nunca saem do aparelho. Só a revisão por IA usa a rede.",
    "The app checks for a new version by itself, and reloads once when it finds one.":
      "O aplicativo procura uma versão nova por conta própria, e recarrega uma vez quando a encontra.",

    // A ajuda da p-howto (o tutorial ilustrado da foto)
    "What it does and why it helps: HandSight turns a picture into sound. The picture is the reference for everything else - the tones, the reading, the mask and the voice - so the first thing to do is to put one on the stage.":
      "O que faz e para que serve: o HandSight transforma uma imagem em som. A imagem é a referência para tudo o resto - os tons, a leitura, a máscara e a voz - por isso a primeira coisa a fazer é pôr uma no palco.",

    // A instrução do palco vazio.
    "No picture yet": "Ainda sem imagem",
    "Press Image in the menu or Camera to add a picture. Open Help for details.": "Carregue em Imagem no menu ou em Câmera para adicionar uma imagem. Abra Ajuda para ver os detalhes.",
  },

  msg: {
    "doc.title": "HandSight",

    // A lanterna: o nome do botão, os três estados e as duas mensagens que
    // dizem porquê que a luz mudou.
    "torch.label": "Lanterna: {estado}",
    "torch.stateAuto": "automática",
    "torch.stateOn": "sempre acesa",
    "torch.stateOff": "desligada",
    "torch.unsupported": "Lanterna: este aparelho não tem lanterna",
    "torch.dark": "Ambiente escuro: lanterna acesa",
    "torch.light": "Luz suficiente: lanterna apagada",

    // AI review (user-configured OpenAI-compatible endpoint)
    "ai.keySaved": "Chave guardada neste navegador",
    "ai.keyCleared": "Chave apagada deste navegador",
    "ai.endpointMissing": "Preencha o endereço do serviço de IA.",
    "ai.modelMissing": "Preencha o nome do modelo.",
    "ai.extraInvalid": "O JSON avançado precisa ser um objeto válido.",
    "ai.authFailed": "O serviço recusou a chave. Verifique-a ou deixe-a vazia para um servidor local.",
    "ai.notFound": "O endpoint ou o modelo não foi encontrado. Verifique o endereço e o nome do modelo.",
    "ai.cors": "A rede recusou o pedido. O endpoint pode não permitir chamadas do navegador (CORS) — use outro endpoint ou um proxy seu.",
    "ai.working": "Analisando a imagem com IA… isso pode levar um tempo",
    "ai.rateLimit": "A IA está ocupada, tente em alguns segundos",
    "ai.failed": "A análise falhou",
    "ai.parseFailed": "A IA respondeu num formato que não deu para ler",
    "ai.empty": "A IA não encontrou regiões para desenhar",
    "ai.retrying": "A IA pensou demais e não deixou resposta — tentando de novo com mais espaço…",
    "ai.unstable": "A IA está instável, tentando de novo",
    "ai.timeout": "A IA não respondeu em dois minutos - o pedido foi cancelado. Tente de novo, ou use um endpoint mais rápido.",
    "ai.done": "Análise pronta",
    "ai.noImage": "Não há imagem para analisar",
    "ai.noDescription": "A IA não deu uma descrição",
    "ai.region": "Região",
    "segnext.loading": "Carregando o modelo de segmentação…",
    "segnext.modelLoading": "Carregando o modelo de segmentação…",
    "segnext.downloading": "Baixando o modelo de segmentação:",
    "segnext.done": "Máscara de segmentação pronta",
    "segnext.modelLoaded": "Modelo de segmentação carregado.",
    "segnext.failed": "O modelo de segmentação falhou",
    "segnext.gpuLost":
      "A GPU deste aparelho falhou. A análise continua na CPU, com o modelo leve; a próxima visita volta a tentar a GPU.",
    "segnext.modelMissing":
      "O modelo não está disponível. Ligue a rede e recarregue a página; depois de carregado fica guardado.",
    "segnext.backbone.note":
      "{name}: {mb} MB, cerca de {miou} mIoU no ADE20K. Todos os backbones carregam mal a app abre e depois ficam guardados; trocar analisa a foto de novo.",
    // O card do idioma: a linha escolhida e a confirmação.
    "lang.set": "O idioma agora é {name}.",
"segnext.backbone.help": "Backbone do modelo de segmentação (atual: {name}). Trocar recarrega o modelo e analisa a foto outra vez.",

    // O modo de treino: as imagens de formas e os níveis.
    "train.on": "Modo de treino ligado.",
    "train.off": "Modo de treino desligado.",
    "train.live.changed":
      "Treino: {level}, imagem {image} de {total}.",
    "train.arrow.state":
      "Imagem de treino {image} de {total}, nível {level}.",
    "SegNeXt Apache-2.0": "SegNeXt Apache-2.0",
    "SegNeXt MSCAN-T": "SegNeXt MSCAN-T",
    "SegNeXt MSCAN-S": "SegNeXt MSCAN-S",
    "SegNeXt MSCAN-B": "SegNeXt MSCAN-B",
    "SegNeXt MSCAN-L": "SegNeXt MSCAN-L",
    "ai.modelSaved": "Modelo trocado",

    // Status line
    "status.processing": "Processando...",
    "status.corsImage": "Essa imagem não pode ser lida (CORS)",
    "status.notImage": "Esse arquivo não é uma imagem",
    "status.imageReadFailed": "Não foi possível ler essa imagem",
    "status.fileReadFailed": "Não foi possível ler esse arquivo",
    "status.invalidUrl": "Digite um URL válido!",
    "status.httpUrlOnly": "Digite um URL de imagem http(s)",
    "status.urlLoaded": "Imagem carregada do URL",
    "status.urlCors": "Erro: a imagem externa não permite CORS!",
    "status.fileLoaded": "Imagem carregada",
    "status.filePasted": "Imagem colada",
    "status.audioUnavailable": "O áudio não está disponível neste navegador",
    "status.audioWaking": "O som do navegador está a acordar…",

    // Source
    "source.loading": "Carregando…",

    // Camera
    "camera.on":
      "Câmera ao vivo ligada. O processamento corre em cada quadro; feche-a para ficar com a imagem.",
    "camera.opening": "Abrindo a câmera…",
    "camera.captured": "Imagem tirada. A processar de novo, do princípio.",
    "camera.blurryRetry": "Imagem desfocada. A tirar outra foto.",
    "camera.capturedBlurry":
      "Imagem tirada, mas pode estar desfocada. Usei a mais nítida das 5.",
    "camera.closed": "Câmera fechada. Nenhuma imagem foi guardada.",
    "camera.error": "Não foi possível ligar a câmera.",
    "camera.notice.none":
      "Nenhuma câmera foi encontrada neste aparelho. Você ainda pode usar uma foto: toque em Imagem, arraste um arquivo para a janela ou cole com Ctrl+V.",
    "camera.notice.denied":
      "A permissão da câmera foi negada. Abra a permissão da câmera deste site nas configurações do navegador, autorize e toque em Câmera outra vez.",
    "camera.notice.unsupported":
      "Este navegador ou esta conexão não permite usar a câmera. A câmera precisa de HTTPS ou localhost e de um navegador compatível.",
    "camera.notice.busy":
      "A câmera não pôde ser iniciada. Outro aplicativo pode estar usando-a; feche-o e toque em Câmera outra vez.",
    "camera.sim":
      "Teste interno de desenvolvimento: uma câmera simulada está a correr. A imagem é um desenho, não a sala. Feche-a para ficar com a imagem.",
    "camera.simLabel": "SIM",
    "camera.liveLabel": "AO VIVO",
    "camera.liveFx.on":
      "Filtro e segmentação ao vivo ligados — {fps} quadros por segundo, a {w}×{h}.",
    "camera.liveFx.off": "Processamento ao vivo desligado.",
    "camera.liveFx.label": "AO VIVO · {fps} q/s",

    // Theme and language buttons
    "theme.toLight": "Mudar para o tema claro",
    "theme.toDark": "Mudar para o tema escuro",

    // Spoken guidance
    "speech.quadrant": "Quadrante {n}",
    "speech.quadrantDeselected": "Quadrante desmarcado",
    "speech.level": "Nível {n}",
    "speech.rate.valuetext": "{value} vezes a velocidade normal",
    // O volume do tom
    "tone.volume.valuetext": "{value}% do volume do tom",
    // O volume da voz
    "voice.volume.valuetext": "{value}% do volume da voz",
    // A abertura espera pelo modelo da segmentação
    "splash.loading": "CARREGANDO",

    // O que a app fala que o leitor de tela não sabe
    "control.on": "ligado",
    "control.off": "desligado",
    "control.on.f": "ligada",
    "control.off.f": "desligada",
    "control.panel": "Painel {name}.",
    "control.main": "Tela principal.",
    "control.extra.live": "ao vivo",

    // Grid
    "grid.valuetext.single": "1 bloco, sem divisão",
    "grid.valuetext.many": "{n} blocos, {cols} colunas por {rows} linhas",
    "grid.cell.selected":
      "Bloco {i} de {total}: coluna {col}, linha {row}. Selecionado.",
    "grid.cell.idle":
      "Bloco {i} de {total}: coluna {col}, linha {row}. Ative para ampliar este bloco.",
    "grid.canvasB": "Simulação de percepção HandSight",
    "grid.canvasBCrop":
      "Simulação de percepção HandSight, bloco ampliado {i} de {total}, coluna {col}, linha {row}",
    // Os nomes das setas ficam na secao text, acima: sao aria-label.
    // Automatic reading
    "scan.badge": "AUTO · {speed} px/s",
    "scan.hint.stop": "Esc para parar",
    "scan.live.readingBlock":
      "Lendo o bloco {n} de {total} a {speed} pixels por segundo.",
    "scan.live.readingBlockColumns":
      "Lendo o bloco {n} de {total} em colunas, a {speed} pixels por segundo.",
    "scan.live.readingImage":
      "Lendo a imagem toda a {speed} pixels por segundo.",
    "scan.live.readingImageColumns":
      "Lendo a imagem toda em {n} colunas ao mesmo tempo, a {speed} pixels por segundo.",
    "scan.live.imageFinished": "Imagem concluída.",
    "scan.live.columns": "{n} colunas a soar ao mesmo tempo.",
    "scan.live.nextBlock": "Bloco concluído. Próximo bloco.",
    "scan.live.looping": "A ler de novo.",
    "scan.live.allRead": "Todos os blocos foram lidos.",
    "scan.live.blockFinished":
      "Bloco concluído. Selecione um bloco para começar a ouvir novamente.",
    "scan.live.onNoImage":
      "Leitura ligada. Carregue uma imagem para ouvi-la.",
    "scan.live.onSpeed": "Leitura ligada, {speed} pixels por segundo.",
    "scan.live.on": "Leitura ligada.",
    "scan.live.readingLive":
      "A ler a frame viva: {n} colunas a descer ao mesmo tempo, a {speed} pixels por segundo.",
    "scan.live.liveNeedsColumns":
      "Com a câmera ao vivo, a leitura automática precisa do modo Coluna.",
    "scan.live.off": "Leitura desligada.",
    "scan.est.all": {
      one: "O bloco {n}",
      other: "Todos os {n} blocos",
    },
    "scan.est.block": "Por bloco",
    "scan.est.image": "Imagem toda",
    "scan.probes.valuetext": "{n} sondas",
    "scan.width.valuetext": {
      one: "{n} quadrante de largura, de {total}",
      other: "{n} quadrantes de largura, de {total}",
    },
    "scan.notelength.valuetext": "{value} milissegundos",
    "scan.speed.valuetext": "{speed} pixels por segundo",
    "scan.step.valuetext": "{value}%",
    "scan.time.seconds": "≈ {n} s",
    "scan.time.minutes": "≈ {n} min",
    "scan.time.minutesSeconds": "≈ {n} min {m} s",
    "scan.time.hours": "≈ {n} h",
    "scan.time.hoursMinutes": "≈ {n} h {m} min",
    "scan.time.none": "—",

    // Segmentation
    "seg.classFallback": "classe {n}",
    "status.segFailed":
      "A segmentação falhou. Verifique sua conexão e tente novamente.",
    "seg.minArea.valuetext": "{value} da imagem",
    "seg.confidence.valuetext": "{value} por cento de confiança na previsão",
    "seg.legend.empty": "Nenhuma segmentação ainda.",
    "seg.legend.title": "Legenda · {dataset}",
    "seg.legend.class": "Classe",
    "seg.legend.area": "Área",
    "seg.legend.confidence": "Confiança",
    "seg.legend.cellArea": "Área: {value}",
    "seg.legend.cellConfidence": "Confiança média: {value}",
    "seg.legend.confidenceNone": "Confiança indisponível",
    "seg.legend.noteHidden": {
      one: "{n} classe pequena escondida abaixo de {threshold}.",
      other: "{n} classes pequenas escondidas abaixo de {threshold}.",
    },
    "seg.legend.noteAll": "Todas as classes detectadas atendem à área mínima.",
    "seg.legend.noteConfidenceMeaning":
      "A confiança da classe é a probabilidade média prevista.",
    "seg.legend.noteConfidence": {
      one: "{n} classe escondida abaixo de {threshold}% de confiança.",
      other: "{n} classes escondidas abaixo de {threshold}% de confiança.",
    },
    "seg.legend.rowHiddenArea":
      "Escondida: a classe cobre menos que a área mínima.",
    "seg.legend.rowHiddenConfidence":
      "Escondida: o modelo não tem certeza suficiente sobre esta classe.",
    "seg.legend.rowHiddenBoth":
      "Escondida: a classe cobre menos que a área mínima e o modelo não tem certeza suficiente sobre ela.",
    "seg.describe.image": "Na imagem há {list}.",
    "seg.probe.suffix": "por cento de confiança",

    // ===== 05b Modelos guardados para offline =====
    "seg.offline.ready":
      "Os modelos estão guardados. A app segmenta sem ligação.",
    "seg.offline.partial": "Guardados: {saved}. Falta: {missing}.",
    "seg.offline.half": "A transferência de {name} parou a meio.",
    "seg.offline.none": "Ainda não há modelos guardados.",
    "seg.offline.unsupported":
      "Os modelos vêm com a instalação. Abra a app instalada para segmentar sem ligação.",
    "seg.offline.saving": "A guardar {name} — {done} de {total} MB.",
    "seg.offline.error": "Não foi possível guardar o modelo: {error}",
    "seg.offline.noSpace": "Não há espaço suficiente no dispositivo: são precisos {need} MB.",
    "seg.offline.starting": "A guardar os modelos para usar offline…",

    // ===== 06 AI review =====
  },

  // SegNeXt class names (ADE20K, Cityscapes and Pascal VOC label sets).
  classes: {
    background: "Fundo",
    // As formas do modo de treino: a máscara simulada usa estes nomes.
    circle: "Círculo",
    square: "Quadrado",
    triangle: "Triângulo",
    diamond: "Losango",
    rectangle: "Rectângulo",
    wall: "Parede",
    building: "Prédio",
    sky: "Céu",
    floor: "Piso",
    tree: "Árvore",
    ceiling: "Teto",
    road: "Estrada",
    bed: "Cama",
    windowpane: "Vidro de janela",
    grass: "Grama",
    cabinet: "Armário",
    sidewalk: "Calçada",
    person: "Pessoa",
    earth: "Terra",
    door: "Porta",
    table: "Mesa",
    mountain: "Montanha",
    plant: "Planta",
    curtain: "Cortina",
    chair: "Cadeira",
    car: "Carro",
    water: "Água",
    painting: "Quadro",
    sofa: "Sofá",
    shelf: "Prateleira",
    house: "Casa",
    sea: "Mar",
    mirror: "Espelho",
    rug: "Tapete",
    field: "Campo",
    armchair: "Poltrona",
    seat: "Assento",
    fence: "Cerca",
    desk: "Escrivaninha",
    rock: "Rocha",
    wardrobe: "Guarda-roupa",
    lamp: "Luminária",
    bathtub: "Banheira",
    railing: "Guarda-corpo",
    cushion: "Almofada",
    base: "Pedestal",
    box: "Caixa",
    column: "Coluna",
    signboard: "Placa",
    chest: "Baú",
    "chest of drawers": "Cômoda",
    counter: "Balcão",
    sand: "Areia",
    sink: "Pia",
    skyscraper: "Arranha-céu",
    fireplace: "Lareira",
    refrigerator: "Geladeira",
    grandstand: "Arquibancada",
    path: "Trilha",
    stairs: "Escada",
    runway: "Pista",
    case: "Mala",
    "pool table": "Mesa de sinuca",
    pool: "Piscina",
    pillow: "Travesseiro",
    "screen door": "Porta telada",
    screen: "Tela",
    stairway: "Escadaria",
    river: "Rio",
    bridge: "Ponte",
    bookcase: "Estante",
    blind: "Persiana",
    coffee: "Mesa de centro",
    "coffee table": "Mesa de centro",
    toilet: "Vaso sanitário",
    flower: "Flor",
    book: "Livro",
    hill: "Morro",
    bench: "Banco",
    countertop: "Bancada",
    stove: "Fogão",
    palm: "Palmeira",
    kitchen: "Ilha de cozinha",
    "kitchen island": "Ilha de cozinha",
    computer: "Computador",
    swivel: "Cadeira giratória",
    "swivel chair": "Cadeira giratória",
    boat: "Barco",
    bar: "Bar",
    arcade: "Fliperama",
    "arcade machine": "Fliperama",
    hovel: "Casebre",
    bus: "Ônibus",
    towel: "Toalha",
    light: "Luz",
    truck: "Caminhão",
    tower: "Torre",
    chandelier: "Lustre",
    awning: "Toldo",
    streetlight: "Poste de luz",
    booth: "Cabine",
    television: "Televisão",
    "television receiver": "Televisão",
    airplane: "Avião",
    dirt: "Pista de terra",
    "dirt track": "Pista de terra",
    apparel: "Vestuário",
    pole: "Poste",
    land: "Terreno",
    bannister: "Corrimão",
    escalator: "Escada rolante",
    ottoman: "Pufe",
    bottle: "Garrafa",
    buffet: "Bufê",
    poster: "Cartaz",
    stage: "Palco",
    van: "Furgão",
    ship: "Navio",
    fountain: "Fonte",
    conveyer: "Esteira transportadora",
    "conveyer belt": "Esteira transportadora",
    canopy: "Dossel",
    washer: "Máquina de lavar",
    plaything: "Brinquedo",
    swimming: "Piscina",
    "swimming pool": "Piscina",
    stool: "Banqueta",
    barrel: "Barril",
    basket: "Cesta",
    waterfall: "Cachoeira",
    tent: "Tenda",
    bag: "Bolsa",
    minibike: "Motinha",
    cradle: "Berço",
    oven: "Forno",
    ball: "Bola",
    food: "Comida",
    step: "Degrau",
    tank: "Tanque",
    trade: "Banca de mercado",
    "trade name": "Nome comercial",
    microwave: "Micro-ondas",
    pot: "Panela",
    animal: "Animal",
    bicycle: "Bicicleta",
    lake: "Lago",
    dishwasher: "Lava-louças",
    blanket: "Cobertor",
    sculpture: "Escultura",
    hood: "Coifa",
    sconce: "Luminária de parede",
    vase: "Vaso",
    traffic: "Trânsito",
    "traffic light": "Semáforo",
    tray: "Bandeja",
    ashcan: "Lixeira",
    fan: "Ventilador",
    pier: "Píer",
    "crt screen": "Tela CRT",
    plate: "Prato",
    monitor: "Monitor",
    bulletin: "Quadro de avisos",
    "bulletin board": "Quadro de avisos",
    shower: "Chuveiro",
    radiator: "Radiador",
    glass: "Copo",
    clock: "Relógio",
    flag: "Bandeira",
    vegetation: "Vegetação",
    Region: "Região",
    terrain: "Solo",
    rider: "Condutor",
    motorcycle: "Motocicleta",
    bird: "Pássaro",
    cat: "Gato",
    cow: "Vaca",
    "dining table": "Mesa de jantar",
    dog: "Cachorro",
    horse: "Cavalo",
    motorbike: "Moto",
    "potted plant": "Planta em vaso",
    sheep: "Ovelha",
    TV: "TV",

    // Palavras que a revisão IA pode trazer do caption da foto.
    cloud: "Nuvem",
    clouds: "Nuvens",
    forest: "Floresta",
    bush: "Mato",
    peak: "Pico",
    ocean: "Oceano",
    snow: "Neve",
    beach: "Praia",
    beachside: "Praia",
    hillside: "Encosta",
    trees: "Árvores",
    flowers: "Flores",
  },

  // The spoken colour vocabulary: the same 12 basic names the probe uses.
  colours: {
    Black: "Preto",
    Gray: "Cinza",
    Blue: "Azul",
    Cyan: "Ciano",
    Green: "Verde",
    Brown: "Marrom",
    Purple: "Roxo",
    Pink: "Rosa",
    Red: "Vermelho",
    Orange: "Laranja",
    Yellow: "Amarelo",
    White: "Branco",
  },
};
