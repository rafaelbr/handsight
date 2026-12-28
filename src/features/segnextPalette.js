// Uma cor por CLASSE para as 150 classes do ADE20K.
//
// A legenda, os filtros (área e confiança) e a descrição falada são
// indexados pela COR do mapa de segmentação: duas classes com a mesma cor
// ficavam fundidas numa só linha. A paleta antiga tinha 24 cores e era usada
// com `classId % 24`: "parede" (0) e "prateleira" (24) partilhavam a cor
// [230, 112, 79]. A legenda e a frase ficavam com o primeiro nome que
// aparecesse no mapa ("parede") e "prateleira" nunca aparecia — mas a sonda
// lê o mapa de classes e anunciava-a. Com 150 cores distintas, cada classe
// tem a sua própria linha, o seu tamanho e a sua confiança.

const BASE = [
  [230, 112, 79],
  [233, 176, 74],
  [142, 186, 92],
  [78, 158, 133],
  [88, 140, 200],
  [126, 118, 190],
  [191, 108, 158],
  [206, 148, 112],
  [130, 172, 152],
  [168, 152, 108],
  [148, 122, 178],
  [108, 158, 178],
  [212, 128, 92],
  [196, 158, 88],
  [116, 158, 84],
  [86, 132, 120],
  [104, 132, 176],
  [140, 128, 168],
  [166, 112, 138],
  [178, 138, 112],
  [120, 146, 138],
  [150, 140, 110],
  [132, 116, 156],
  [116, 140, 156],
];

function hslParaRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

export const PALETA = (() => {
  const cores = BASE.map((cor) => cor.slice());
  const vistas = new Set(cores.map(([r, g, b]) => (r << 16) | (g << 8) | b));
  // As 126 cores que faltam: matiz pelo ângulo dourado, alternando saturação
  // e luminosidade; qualquer colisão de arredondamento é saltada.
  for (let i = 0; cores.length < 150 && i < 4000; i += 1) {
    const h = (i * 137.508) % 360;
    const s = [0.52, 0.68, 0.82][i % 3];
    const l = [0.42, 0.52, 0.62][Math.floor(i / 3) % 3];
    const [r, g, b] = hslParaRgb(h, s, l);
    const chave = (r << 16) | (g << 8) | b;
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    cores.push([r, g, b]);
  }
  return cores;
})();
