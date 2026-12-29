// Liga tudo: barra lateral, páginas, placar, diálogos, salvamento e o laço de animação.
import { cortar, TAMANHOS } from "./corte.js";
import { Jogo } from "./jogo.js";
import { NIVEIS, Robo } from "./robo.js";
import { Partida } from "./partida.js";
import { ligarEntrada } from "./entrada.js";
import { ALT, CENAS, LARG, pintarCena, prepararFoto } from "./cenas.js";
import { apagar, gravar, ler } from "./armazenamento.js";
import { som } from "./sons.js";
import { relogio } from "./util.js";
import { ligarInstalacao } from "./pwa.js";

const $ = (id) => document.getElementById(id);
const pref = { cena: "baia", n: 24, nivel: "calmo", girar: true, som: true, tema: null, ...ler("preferencias") };
if (!CENAS.some((c) => c.id === pref.cena)) pref.cena = "baia";
if (!TAMANHOS.some((t) => t.n === pref.n)) pref.n = 24;
if (!Object.hasOwn(NIVEIS, pref.nivel)) pref.nivel = "calmo";
som.ligado = pref.som;

let foto = null; // { canvas, larg, alt }: só fica na memória
let partida = null, robo = null, sessao = null, avisoFim = 0, avisouFalha = false, saindo = false, destino = null;

const falar = (t) => { $("fala").textContent = t; };
function avisar(texto, ms = 3500) { $("aviso").textContent = texto; $("aviso").classList.add("on"); clearTimeout(avisoFim); avisoFim = setTimeout(() => $("aviso").classList.remove("on"), ms); }
const guardarPref = () => gravar("preferencias", pref.cena === "foto" ? { ...pref, cena: "baia" } : pref);
const chaveJogo = (cena, n, girar) => `jogo:${cena}:${n}:${girar ? "g" : "r"}`;
const chaveRecorde = (cena, n, girar) => `recorde:${cena}:${n}:${girar ? "g" : "r"}`;

// ---- novo jogo
const minis = new Map(); // as miniaturas são caras de pintar: uma por cena
function miniatura(c) {
  if (!minis.has(c.id)) minis.set(c.id, pintarCena(c, 720));
  const m = minis.get(c.id), copia = document.createElement("canvas"); copia.width = m.width; copia.height = m.height;
  copia.getContext("2d").drawImage(m, 0, 0); copia.setAttribute("aria-hidden", "true"); return copia;
}
function opcoes(el, nome, itens, atual, ao) {
  for (const [valor, texto] of itens) {
    const l = document.createElement("label"), i = document.createElement("input"), s = document.createElement("span");
    i.type = "radio"; i.name = nome; i.value = valor; i.checked = valor === atual; s.textContent = texto; i.onchange = () => ao(valor); l.append(i, s); el.append(l);
  }
}
function montarMenu() {
  for (const c of CENAS) {
    const b = document.createElement("button"), nome = document.createElement("b"), mini = miniatura(c);
    nome.textContent = c.nome;
    b.className = "cena"; b.dataset.id = c.id; b.setAttribute("role", "radio"); b.title = c.alt; b.append(mini, nome);
    b.onclick = () => escolherCena(c.id); $("cenas").append(b);
  }
  const f = document.createElement("button");
  f.className = "cena"; f.dataset.id = "foto"; f.setAttribute("role", "radio");
  f.innerHTML = '<span class="vazia" aria-hidden="true"><svg><use href="#i-foto"/></svg></span><b>Usar uma foto sua</b><small>A foto não sai do aparelho</small>';
  f.onclick = () => (foto && pref.cena !== "foto" ? escolherCena("foto") : $("arquivo").click());
  $("cenas").append(f);
  $("cenas").addEventListener("keydown", (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const L = [...$("cenas").children], alvo = L[(L.indexOf(document.activeElement) + d + L.length) % L.length];
    alvo.focus(); if (alvo.dataset.id !== "foto" || foto) escolherCena(alvo.dataset.id);
  });
  opcoes($("tamanhos"), "tamanho", TAMANHOS.map((t) => [t.n, String(t.n)]), pref.n, (v) => { pref.n = v; atualizarMenu(); });
  opcoes($("niveis"), "nivel", Object.entries(NIVEIS).map(([k, v]) => [k, v.nome]), pref.nivel, (v) => { pref.nivel = v; atualizarMenu(); });
  $("girar").checked = pref.girar; $("girar").onchange = () => { pref.girar = $("girar").checked; atualizarMenu(); };
  $("opcoes").onsubmit = (e) => { e.preventDefault(); iniciar(false); };
  $("do-zero").onclick = () => iniciar(true);
  $("arquivo").onchange = async () => {
    const a = $("arquivo").files[0]; $("arquivo").value = ""; if (!a) return;
    try { foto = await prepararFoto(a); } catch { $("info").textContent = "Não foi possível abrir essa imagem. Tente um arquivo JPG ou PNG."; return; }
    const mini = document.createElement("canvas"); mini.width = 480; mini.height = 300;
    const k = Math.max(480 / foto.canvas.width, 300 / foto.canvas.height), w = foto.canvas.width * k, h = foto.canvas.height * k;
    mini.getContext("2d").drawImage(foto.canvas, (480 - w) / 2, (300 - h) / 2, w, h); f.firstElementChild.replaceWith(mini); escolherCena("foto");
  };
}
/** No celular em pé as imagens ficam em uma fila que desliza: deixa a escolhida à vista. */
function mostrarEscolhida() { const C = $("cenas"), b = C.querySelector("[aria-checked=true]"); if (b) C.scrollLeft = b.offsetLeft - (C.clientWidth - b.offsetWidth) / 2; }
function escolherCena(id) { pref.cena = id; atualizarMenu(); }
function atualizarMenu() {
  guardarPref();
  for (const b of $("cenas").children) { const on = b.dataset.id === pref.cena; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; }
  mostrarEscolhida();
  const { cena, n, girar } = pref, salvo = cena !== "foto" && ler(chaveJogo(cena, n, girar)), rec = cena !== "foto" && ler(chaveRecorde(cena, n, girar));
  $("escolhida").textContent = nomeCena(cena); $("comecar").textContent = salvo ? "Continuar" : "Começar"; $("do-zero").hidden = !salvo;
  const partes = [];
  if (salvo) partes.push(`Partida salva com ${relogio(salvo.tempo)} de jogo${salvo.nivel !== pref.nivel && NIVEIS[salvo.nivel] ? ` (robô: ${NIVEIS[salvo.nivel].nome.toLowerCase()})` : ""}.`);
  if (rec) partes.push(`Seu recorde: ${relogio(rec)}.`);
  if (cena === "foto") partes.push("Partidas com foto não ficam salvas.");
  $("info").textContent = partes.join(" ");
}

// ---- barra lateral e páginas
const PAGINAS = ["jogar", "andamento", "historico", "recordes", "como-jogar"];
const nomeCena = (id) => (id === "foto" ? "Sua foto" : CENAS.find((c) => c.id === id).nome);
let recordesGirar = pref.girar, aoConfirmar = null;

function salvos() {
  const L = [];
  for (const c of CENAS) for (const { n } of TAMANHOS) for (const girar of [true, false]) {
    const s = ler(chaveJogo(c.id, n, girar)); if (!Array.isArray(s?.pecas) || !Number.isFinite(s.tempo)) continue;
    L.push({ c, n, girar, tempo: s.tempo, feito: (n - new Set(s.pecas.map((p) => p?.[3])).size) / (n - 1) });
  }
  return L;
}
function atualizarContador() { const n = salvos().length; $("n-salvos").textContent = n; $("n-salvos").hidden = !n; }
function mostrarSalvos() {
  const L = salvos(); $("sem-salvos").hidden = L.length > 0;
  $("lista-salvos").replaceChildren(...L.map(({ c, n, girar, tempo, feito }) => {
    const li = document.createElement("li"), pct = Math.round(feito * 100), info = `${n} peças, ${girar ? "viradas" : "sem girar"}`;
    li.innerHTML = '<div><b></b><small></small></div><div class="avanco"><span></span><i class="trilho"><i></i></i></div><div class="acoes"><button class="principal">Continuar</button><button class="simples">Descartar</button></div>';
    li.prepend(miniatura(c)); li.querySelector("b").textContent = c.nome; li.querySelector("small").textContent = `${info} · ${relogio(tempo)} de jogo`;
    li.querySelector("span").textContent = `${pct}% montado`; li.querySelector(".trilho i").style.width = `${pct}%`;
    const [ir, fora] = li.querySelectorAll("button");
    ir.setAttribute("aria-label", `Continuar ${c.nome}, ${info}`); fora.setAttribute("aria-label", `Descartar ${c.nome}, ${info}`);
    ir.onclick = () => { escolher({ cena: c.id, n, girar }); iniciar(false); };
    fora.onclick = () => { confirmar("Descartar partida?", `O progresso de ${c.nome} (${info}) será apagado.`, "Descartar", () => apagar(chaveJogo(c.id, n, girar))); };
    return li;
  }));
}
/** Muda a escolha e deixa os controles de "Novo jogo" de acordo. */
function escolher(novo) {
  Object.assign(pref, novo); $("girar").checked = pref.girar;
  for (const i of document.getElementsByName("tamanho")) i.checked = Number(i.value) === pref.n;
  atualizarMenu();
}
function confirmar(titulo, texto, botao, acao) {
  aoConfirmar = acao; $("t-descartar").textContent = titulo; $("descartar-texto").textContent = texto; $("descartar-sim").textContent = botao; $("d-descartar").showModal();
}

const MAX_HISTORICO = 500;
const lerHistorico = () => { const h = ler("historico"); return Array.isArray(h) ? h.filter((p) => p && Number.isFinite(p.tempo) && (p.cena === "foto" || CENAS.some((c) => c.id === p.cena))) : []; };
/** Recordes feitos antes de existir o histórico entram nele uma única vez, sem data. */
function iniciarHistorico() {
  if (ler("historico")) return;
  const L = [];
  for (const c of CENAS) for (const { n } of TAMANHOS) for (const girar of [true, false]) {
    const tempo = ler(chaveRecorde(c.id, n, girar)); if (Number.isFinite(tempo)) L.push({ quando: null, cena: c.id, n, girar, tempo, dicas: 0, robo: null, recorde: true });
  }
  gravar("historico", L);
}
const venceuRobo = (p) => p.robo > 0 && !p.dicas && p.tempo < p.robo;
function mostrarHistorico() {
  const L = lerHistorico(), vitorias = L.filter(venceuRobo).length, plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  $("historico-cheio").hidden = !L.length; $("sem-historico").hidden = L.length > 0;
  $("historico-resumo").textContent = `${plural(L.length, "partida terminada", "partidas terminadas")}, ${plural(vitorias, "vitória", "vitórias")} contra o robô`;
  $("historico-corpo").replaceChildren(...L.map((p) => {
    const tr = document.createElement("tr"), celula = (classe, texto, tag = "td") => { const e = document.createElement(tag); e.className = classe; e.textContent = texto; tr.append(e); return e; };
    celula("data", Number.isFinite(p.quando) ? new Date(p.quando).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "Sem data");
    celula("nome", nomeCena(p.cena), "th").scope = "row";
    celula("pecas", `${p.n}, ${p.girar ? "viradas" : "sem girar"}`); celula("tempo", relogio(p.tempo));
    celula(p.robo ? "do-robo" : "do-robo nada", p.robo ? relogio(p.robo) : "–");
    const venceu = venceuRobo(p), r = celula(venceu ? "resultado venceu" : "resultado", p.dicas ? `Com ${plural(p.dicas, "dica", "dicas")}` : venceu ? "Você venceu" : p.robo ? "Robô venceu" : "Completo");
    if (p.recorde) { const s = document.createElement("span"); s.className = "selo"; s.textContent = "Recorde"; r.append(" ", s); }
    return tr;
  }));
}
function mostrarRecordes() {
  const celula = (tag, texto, escopo) => { const e = document.createElement(tag); e.textContent = texto; if (escopo) e.scope = escopo; return e; };
  const topo = document.createElement("tr"); topo.append(celula("th", "Imagem", "col"), ...TAMANHOS.map((t) => { const th = celula("th", t.n, "col"), s = document.createElement("span"); s.className = "longo"; s.textContent = " peças"; th.append(s); return th; })); $("recordes-topo").replaceChildren(topo);
  $("recordes-corpo").replaceChildren(...CENAS.map((c) => {
    const tr = document.createElement("tr"); tr.append(celula("th", c.nome, "row"));
    for (const { n } of TAMANHOS) { const r = ler(chaveRecorde(c.id, n, recordesGirar)), td = celula("td", Number.isFinite(r) ? relogio(r) : "–"); if (!Number.isFinite(r)) td.className = "nada"; tr.append(td); }
    return tr;
  }));
}
function gaveta(aberta) { document.body.classList.toggle("gaveta", aberta); $("abrir-menu").setAttribute("aria-expanded", aberta); }
function mostrarPagina(focar) {
  const pedida = location.hash.slice(1), id = PAGINAS.includes(pedida) ? pedida : "jogar";
  document.body.dataset.pagina = id; gaveta(false);
  for (const a of $("navegacao").children) if (a.hash === `#${id}`) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  atualizarContador();
  if (id === "jogar") mostrarEscolhida();
  if (id === "andamento") mostrarSalvos();
  if (id === "historico") mostrarHistorico();
  if (id === "recordes") mostrarRecordes();
  if (focar) { scrollTo(0, 0); $(`t-${id}`).focus({ preventScroll: true }); }
}
function montarLateral() {
  const conteudo = document.querySelector("#d-ajuda .conteudo").cloneNode(true); $("texto-ajuda").append(conteudo);
  opcoes($("filtro-recordes"), "filtro", [[true, "Peças viradas"], [false, "Sem girar"]], recordesGirar, (v) => { recordesGirar = v; mostrarRecordes(); });
  $("abrir-menu").onclick = () => { gaveta(true); document.querySelector("#navegacao [aria-current]").focus(); };
  $("cortina").onclick = () => gaveta(false);
  $("navegacao").onclick = (e) => { if (e.target.closest("a")) gaveta(false); };
  addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("gaveta")) { gaveta(false); $("abrir-menu").focus(); } });
  addEventListener("hashchange", () => { if (partida) encerrar(); mostrarPagina(true); });
  addEventListener("popstate", () => {
    saindo = false; if (history.state?.partida) return;
    if (partida) encerrar();
    if (destino && document.body.dataset.pagina !== destino) location.hash = destino;
    destino = null;
  });
  if (history.state?.partida) history.back(); // a página foi recarregada no meio de uma partida
  $("limpar-historico").onclick = () => confirmar("Limpar histórico?", "A lista de partidas terminadas será apagada. Seus recordes continuam salvos.", "Limpar", () => gravar("historico", []));
  $("descartar-sim").onclick = () => { aoConfirmar?.(); aoConfirmar = null; $("d-descartar").close(); atualizarMenu(); mostrarPagina(true); };
}

// ---- partida
function medidas() {
  // no celular em pé, a barra lateral vira uma barra de ações embaixo
  const lat = $("lateral").getBoundingClientRect(), fim = $("fim"), embaixo = lat.top > innerHeight / 2;
  const dir = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--d")) || 0; // recorte da tela
  return { esq: embaixo ? 0 : lat.right, dir, topo: $("barra").getBoundingClientRect().bottom, base: !fim.hidden ? innerHeight - fim.getBoundingClientRect().top + 8 : embaixo ? innerHeight - lat.top : 0 };
}
function iniciar(doZero) {
  som.acordar();
  const { cena, n, girar } = pref, eFoto = cena === "foto"; if (eFoto && !foto) return;
  let salvo = eFoto || doZero ? null : ler(chaveJogo(cena, n, girar));
  if (salvo && !(Number.isInteger(salvo.semente) && Number.isFinite(salvo.tempo))) salvo = null;
  const semente = salvo?.semente ?? Math.floor(Math.random() * 2 ** 31), nivel = salvo?.nivel ?? pref.nivel;
  const def = CENAS.find((c) => c.id === cena), imagem = eFoto ? foto.canvas : pintarCena(def, LARG * 1.5);
  const larg = eFoto ? foto.larg : LARG, alt = eFoto ? foto.alt : ALT; let { cols, linhas } = TAMANHOS.find((t) => t.n === n);
  if (alt > larg) [cols, linhas] = [linhas, cols];
  const jogo = new Jogo(cortar({ cols, linhas, larg, alt, semente }), { semente, girar });
  if (salvo && !jogo.importar(salvo.pecas)) salvo = null;
  robo = new Robo(jogo.corte.n, nivel, semente);
  sessao = { cena, n, girar, nivel, semente, eFoto, imagem, alt: eFoto ? "Sua foto" : def.alt, roboAvisou: false, placar: "" };
  // a partida é um passo no histórico do navegador: o botão Voltar do aparelho volta ao menu
  if (!history.state?.partida) history.pushState({ partida: true }, "");
  document.body.dataset.tela = "partida"; document.body.classList.remove("terminou"); $("fim").hidden = true;
  gaveta(false); $("qual-nome").textContent = nomeCena(cena); $("qual-info").textContent = `${n} peças, ${girar ? "viradas" : "sem girar"}`;
  $("partida").classList.toggle("solo", !robo.ativo); document.querySelector("#d-ajuda .so-girar").hidden = !girar;
  partida = new Partida({ canvas: $("mesa"), jogo, imagem, avisar: evento, medidas });
  if (salvo) { partida.tempo = Math.max(0, salvo.tempo); partida.dicas = salvo.dicas | 0; partida.iniciada = true; sessao.roboAvisou = partida.tempo >= robo.total; }
  placar(); $("mesa").focus({ preventScroll: true });
  if (!ler("viu-ajuda")) { gravar("viu-ajuda", true); abrir("d-ajuda"); }
}
function salvar() {
  if (!partida?.iniciada || partida.acabou || sessao.eFoto || partida.preso || partida.dicaEmCurso) return;
  const { cena, n, girar, nivel, semente } = sessao;
  const ok = gravar(chaveJogo(cena, n, girar), { semente, nivel, tempo: partida.tempo, dicas: partida.dicas, pecas: partida.jogo.exportar() });
  if (!ok && !avisouFalha) { avisouFalha = true; avisar("Este navegador não está salvando seu progresso."); }
}
function evento(nome) {
  if (nome === "uniu") { som.tocar("unir"); const j = partida.jogo; falar(`${j.completo ? j.corte.n : j.unidas} de ${j.corte.n} peças unidas`); }
  if (nome === "mudou") salvar();
  if (nome === "fim") terminar();
}
function placar() {
  const n = partida.jogo.corte.n, meu = partida.jogo.unidas, dele = robo.unidasEm(partida.tempo), t = relogio(partida.tempo), sig = [meu, dele, t, !!partida.dicaEmCurso].join();
  if (sig === sessao.placar) return; sessao.placar = sig;
  $("tempo").textContent = t; $("voce-n").textContent = `${meu}/${n}`; $("voce-barra").style.width = `${(meu / n) * 100}%`;
  $("robo-n").textContent = `${dele}/${n}`; $("robo-barra").style.width = `${(dele / n) * 100}%`; $("dica").disabled = !!partida.dicaEmCurso;
  if (robo.ativo && !partida.acabou && !sessao.roboAvisou && partida.tempo >= robo.total) { sessao.roboAvisou = true; som.tocar("robo"); avisar(`O robô terminou em ${relogio(robo.total)}. Continue até o fim!`, 5000); }
}
function terminar() {
  const { cena, n, girar, eFoto } = sessao, t = partida.tempo, d = partida.dicas, partes = [`Seu tempo: ${relogio(t)}.`];
  let novo = false;
  if (!eFoto) { apagar(chaveJogo(cena, n, girar)); const rec = ler(chaveRecorde(cena, n, girar)); if (!d && (!rec || t < rec)) { novo = true; gravar(chaveRecorde(cena, n, girar), t); } }
  const venceu = robo.ativo && !d && t < robo.total;
  const guardou = gravar("historico", [{ quando: Date.now(), cena, n, girar, tempo: t, dicas: d, robo: robo.ativo ? robo.total : null, recorde: novo }, ...lerHistorico()].slice(0, MAX_HISTORICO));
  if (!guardou) avisar("Este navegador não está salvando o histórico.");
  if (robo.ativo) partes.push(`Robô: ${relogio(robo.total)}.`);
  if (d) partes.push(d === 1 ? "Você usou 1 dica." : `Você usou ${d} dicas.`); else if (novo) partes.push("É o seu recorde!");
  $("fim-titulo").textContent = venceu ? "Você venceu o robô!" : "Quebra-cabeça completo!"; $("fim-texto").textContent = partes.join(" ");
  $("fim").hidden = false; document.body.classList.add("terminou"); partida.arrumar(); som.tocar("fim");
  const p = partida; setTimeout(() => { if (partida === p) $("fim").focus({ preventScroll: true }); }, 600);
}
/** Sai da partida pelo histórico, para o botão Voltar não encontrar um passo sobrando. */
function sair() {
  if (saindo) return; // dois toques rápidos sairiam do site
  if (history.state?.partida) { saindo = true; history.back(); } else encerrar();
}
function encerrar() {
  for (const d of document.querySelectorAll("dialog[open]")) d.close();
  if (partida?.preso) partida.soltar(); salvar(); partida = null; $("aviso").classList.remove("on");
  document.body.dataset.tela = "menu"; document.body.classList.remove("terminou"); atualizarMenu(); mostrarPagina(false); $(document.body.dataset.pagina === "jogar" ? "comecar" : `t-${document.body.dataset.pagina}`).focus({ preventScroll: true });
}
function abrir(id) { if (!partida) return; if (partida.preso) partida.soltar(); partida.pausada = true; $(id).showModal(); }
function dica() { som.acordar(); partida?.pedirDica(); }

for (const d of document.querySelectorAll("dialog")) {
  d.addEventListener("close", () => { if (document.querySelector("dialog[open]")) return; if (partida) { partida.pausada = false; $("mesa").focus({ preventScroll: true }); } });
  d.querySelector("[data-fechar]").onclick = () => d.close();
}
$("voltar").onclick = sair; $("dica").onclick = dica; $("pausar").onclick = () => abrir("d-pausa");
$("ajuda").onclick = () => abrir("d-ajuda");
$("ver-tudo").onclick = () => partida?.verTudo();
$("ver").onclick = () => { if (!partida) return; $("ver-img").src = sessao.imagem.toDataURL("image/jpeg", 0.88); $("ver-img").alt = sessao.alt; abrir("d-ver"); };
const mostrarSom = () => $("som").setAttribute("aria-pressed", som.ligado);
$("som").onclick = () => { som.ligado = pref.som = !som.ligado; guardarPref(); mostrarSom(); som.acordar(); };
// Sem escolha gravada, o tema acompanha o do aparelho.
const escuroNoAparelho = matchMedia("(prefers-color-scheme: dark)");
function aplicarTema() {
  const tema = ["claro", "escuro"].includes(pref.tema) ? pref.tema : escuroNoAparelho.matches ? "escuro" : "claro";
  document.documentElement.dataset.tema = tema; $("tema").setAttribute("aria-pressed", tema === "escuro"); partida?.lerCores();
}
$("tema").onclick = () => { pref.tema = document.documentElement.dataset.tema === "escuro" ? "claro" : "escuro"; guardarPref(); aplicarTema(); };
escuroNoAparelho.addEventListener("change", aplicarTema);
$("fim-outro").onclick = () => { destino = "jogar"; sair(); }; $("fim-repetir").onclick = () => iniciar(true);
ligarEntrada($("mesa"), () => partida, { falar, acao: (a) => (a === "voltar" ? sair() : dica()) });
addEventListener("resize", () => partida?.arrumar());
addEventListener("pagehide", salvar);
document.addEventListener("visibilitychange", () => { if (document.hidden) salvar(); ultimo = performance.now(); });

let ultimo = performance.now(), salvoEm = 0;
function laco(agora) {
  const dt = Math.min(1, Math.max(0, (agora - ultimo) / 1000)); ultimo = agora;
  if (partida) { partida.quadro(dt); placar(); if (agora - salvoEm > 5000) { salvoEm = agora; salvar(); } }
  requestAnimationFrame(laco);
}
iniciarHistorico(); montarMenu(); montarLateral(); mostrarSom(); aplicarTema(); ligarInstalacao(document.querySelectorAll(".instalar"), $("d-instalar")); atualizarMenu(); mostrarPagina(false); requestAnimationFrame(laco);
// Com ?depurar no endereço, o estado fica acessível no console e nos testes de navegador.
if (new URLSearchParams(location.search).has("depurar")) window.__qc = { get partida() { return partida; }, get robo() { return robo; } };
