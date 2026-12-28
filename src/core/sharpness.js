// Nitidez de uma imagem: a variância do Laplaciano.
//
// Uma imagem desfocada tem pouca energia nas arestas: a diferença entre um
// pixel e os quatro vizinhos (o Laplaciano) fica pequena em toda a parte, e a
// variância dela cai. É a medida mais simples que separa "está nítida" de
// "saiu tremida" sem modelo nenhum, e custa uma passagem sobre uma cópia
// pequena da imagem.
//
// A análise é sempre feita numa cópia com o lado maior em 256 px, em tons de
// cinza: o número não depende da resolução da câmera (1280x720 ou 640x360 dão
// o mesmo valor para a mesma cena) e a conta é de poucos milissegundos.

export const SHARPNESS_SIDE = 256;

// O limiar foi medido neste tamanho de análise. As fotos de referência
// nítidas deram 435-1480 e os quadros da câmera falsa dos testes 305-547; uma
// foto de 1280 px com desfoque de 4 px caiu para 67-81, e a 640 px com 2 px de
// desfoque para 60-71. 120 deixa as nítidas passarem com folga e barra as
// claramente desfocadas.
export const SHARPNESS_THRESHOLD = 120;

/** A nota de nitidez chega? */
export function isSharpEnough(score) {
  return Number.isFinite(score) && score >= SHARPNESS_THRESHOLD;
}

/**
 * Variância do Laplaciano 3x3 (os quatro vizinhos) sobre pixels RGBA.
 * Função pura, sem DOM: é a conta que os testes verificam.
 */
export function laplacianVariance(rgba, width, height) {
  if (!rgba || width < 3 || height < 3) return 0;
  const total = width * height;
  const gray = new Float32Array(total);
  for (let i = 0, k = 0; i < total; i += 1, k += 4) {
    gray[i] = 0.299 * rgba[k] + 0.587 * rgba[k + 1] + 0.114 * rgba[k + 2];
  }
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y += 1) {
    const row = y * width;
    for (let x = 1; x < width - 1; x += 1) {
      const i = row + x;
      const lap = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - width] - gray[i + width];
      sum += lap;
      sumSq += lap * lap;
      count += 1;
    }
  }
  if (!count) return 0;
  const mean = sum / count;
  return Math.max(0, sumSq / count - mean * mean);
}

let analysisCanvas = null;
let analysisCtx = null;

function analysisOf(source, sourceWidth, sourceHeight) {
  const sw = Math.max(1, Math.round(sourceWidth));
  const sh = Math.max(1, Math.round(sourceHeight));
  const k = Math.min(1, SHARPNESS_SIDE / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * k));
  const h = Math.max(1, Math.round(sh * k));
  if (w < 3 || h < 3) return 0;
  if (!analysisCanvas) {
    analysisCanvas = document.createElement("canvas");
    analysisCtx = analysisCanvas.getContext("2d", { willReadFrequently: true });
  }
  // Redimensionar o canvas reinicia o contexto; o canvas é reutilizado e a
  // suavização por omissão é a mesma que calibrou o limiar.
  analysisCanvas.width = w;
  analysisCanvas.height = h;
  analysisCtx.drawImage(source, 0, 0, sw, sh, 0, 0, w, h);
  const data = analysisCtx.getImageData(0, 0, w, h).data;
  return laplacianVariance(data, w, h);
}

/**
 * Nitidez de um canvas, vídeo ou imagem. O tamanho em pixels vem do próprio
 * elemento; `width`/`height` podem ser passados para forçar outro.
 */
export function measureSharpness(source, width, height) {
  if (!source) return 0;
  const sw =
    width || source.videoWidth || source.naturalWidth || source.width || 0;
  const sh =
    height || source.videoHeight || source.naturalHeight || source.height || 0;
  if (!sw || !sh) return 0;
  return analysisOf(source, sw, sh);
}

let dataCanvas = null;
let dataCtx = null;

/** Nitidez de um ImageData (o quadro ao vivo do pipeline, por exemplo). */
export function measureSharpnessData(imageData) {
  if (!imageData || !imageData.width || !imageData.height) return 0;
  if (!dataCanvas) {
    dataCanvas = document.createElement("canvas");
    dataCtx = dataCanvas.getContext("2d", { willReadFrequently: true });
  }
  if (dataCanvas.width !== imageData.width || dataCanvas.height !== imageData.height) {
    dataCanvas.width = imageData.width;
    dataCanvas.height = imageData.height;
  }
  dataCtx.putImageData(imageData, 0, 0);
  return analysisOf(dataCanvas, imageData.width, imageData.height);
}
