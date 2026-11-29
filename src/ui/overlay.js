const $ = (id) => document.getElementById(id);

// Título em duas linhas: a segunda fica em destaque.
export function showOverlay([line1, line2], text, button, options = {}) {
  $("overlay").style.display = "grid";
  const modal = $("overlay").querySelector(".modal");
  const h1 = modal.querySelector("h1");
  h1.replaceChildren(line1, document.createElement("br"), Object.assign(document.createElement("em"), { textContent: line2 }));
  modal.querySelector("p").textContent = text;
  $("action").textContent = button + "  →";
  $("learn-more").hidden = !options.learnMore;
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
  hideLearnMore();
}

export function onAction(fn) {
  $("action").addEventListener("click", fn);
}

export function onLearnMore(fn) {
  $("learn-more").addEventListener("click", fn);
}

export function showLearnMore(title, paragraphs) {
  const modal = $("learn-modal");
  $("learn-title").textContent = title;
  const content = $("learn-content");
  content.replaceChildren(...paragraphs.map((paragraph) => {
    const p = document.createElement("p");
    p.textContent = paragraph;
    return p;
  }));
  modal.hidden = false;
}

export function hideLearnMore() {
  const modal = $("learn-modal");
  if (modal) modal.hidden = true;
}

export function onLearnMoreClose(fn) {
  $("learn-close").addEventListener("click", fn);
  $("learn-modal").addEventListener("click", (event) => {
    if (event.target === $("learn-modal")) fn();
  });
}
