// Os interruptores do controle remoto (e os que passam para "Mais"): cada
// botão liga e desliga a sua função, e o estado na tela é o mesmo do
// interruptor que já existe dentro do painel dela. A Voz, a Segmentação, a
// Quantização e a IA Externa já não têm botão no controle: ligam-se e
// desligam-se pelo interruptor geral de cada secção das Configurações.
//
// O botão é um interruptor de verdade: um toque troca o valor do interruptor
// do painel e dispara o mesmo "change" que um toque lá dentro.

const INTERRUPTORES = {
  // id do botão no controle -> id do interruptor no painel
  read: "autoScan",
  train: "trainOn",
};

function botoesDe(id) {
  return document.querySelectorAll(`.dock-btn[data-toggle="${id}"]`);
}

function pintaBotao(botao, ligado) {
  if (!botao) return;
  botao.setAttribute("aria-checked", String(ligado));
  botao.classList.toggle("is-on", ligado);
}

function estadoDoAlvo(alvo) {
  return alvo.type === "checkbox"
    ? alvo.checked
    : alvo.getAttribute("aria-pressed") === "true";
}

/**
 * Liga ou desliga a função. A troca é feita no interruptor do painel, para
 * que o que o botão mostra e o que o painel mostra seja sempre a mesma coisa.
 * Devolve o estado novo.
 */
export function alternaFuncao(id, botao) {
  const alvo = document.getElementById(INTERRUPTORES[id]);
  if (!alvo) return;

  const novo = alvo.type === "checkbox" ? !alvo.checked : alvo.getAttribute("aria-pressed") !== "true";
  if (alvo.type === "checkbox") alvo.checked = novo;
  else alvo.setAttribute("aria-pressed", String(novo));

  // O painel reage ao "change" dele: dispara o mesmo evento que um toque.
  alvo.dispatchEvent(new Event("change", { bubbles: true }));

  // Pinta todos os botões da função (o do controle remoto e/ou o de "Mais"),
  // para o estado ficar sempre sincronizado nos dois sítios.
  botoesDe(id).forEach((b) => pintaBotao(b, novo));
  if (botao && !botao.matches('.dock-btn[data-toggle]')) pintaBotao(botao, novo);
  return novo;
}

/** Põe todos os interruptores do controle no estado atual das funções. */
export function sincronizaDock() {
  for (const [id, alvoId] of Object.entries(INTERRUPTORES)) {
    const alvo = document.getElementById(alvoId);
    if (!alvo) continue;
    const ligado = estadoDoAlvo(alvo);
    botoesDe(id).forEach((botao) => pintaBotao(botao, ligado));
  }
}

/**
 * Ouve os interruptores dos painéis: quando a função é ligada ou desligada
 * por lá, os botões do controle acompanham - e não ao contrário, senão os
 * dois ficam divergindo.
 */
export function initDock() {
  for (const [id, alvoId] of Object.entries(INTERRUPTORES)) {
    const alvo = document.getElementById(alvoId);
    if (!alvo) continue;
    alvo.addEventListener("change", () => {
      const ligado = estadoDoAlvo(alvo);
      botoesDe(id).forEach((botao) => pintaBotao(botao, ligado));
    });
  }
  sincronizaDock();

  // O painel de segmentação é construído depois: o interruptor nasce tarde,
  // então a primeira sincronia acontece quando ele aparece.
  document.addEventListener("handsight:review", sincronizaDock);
}
