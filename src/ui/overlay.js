const $ = (id) => document.getElementById(id);

let defaultEyebrow = null;

// Título em duas linhas: a segunda fica em destaque.
// `eyebrow` (opcional) troca o texto pequeno do topo e esconde as dicas de controle (usado na história).
export function showOverlay([line1, line2], text, button, eyebrow) {
  $("overlay").style.display = "grid";
  const modal = $("overlay").querySelector(".modal");
  const eb = modal.querySelector(".eyebrow");
  defaultEyebrow ??= eb.textContent;
  eb.textContent = eyebrow ?? defaultEyebrow;
  modal.querySelector(".tips").style.display = eyebrow ? "none" : "";
  const h1 = modal.querySelector("h1");
  h1.replaceChildren(line1, document.createElement("br"), Object.assign(document.createElement("em"), { textContent: line2 }));
  modal.querySelector("p").textContent = text;
  $("action").textContent = button + "  →";
}

let defaultIntro = null;

// Texto do menu; sem argumento volta ao texto original do HTML.
export function setIntro(text) {
  const p = $("overlay").querySelector(".modal p");
  defaultIntro ??= p.textContent;
  p.textContent = text ?? defaultIntro;
}

export function hideOverlay() {
  $("overlay").style.display = "none";
}

export function onAction(fn) {
  $("action").addEventListener("click", fn);
}
