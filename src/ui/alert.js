// Faixa de alerta da Defesa Civil e avisos educativos. Só altera o DOM quando necessário.
const el = () => document.getElementById("alert");
let last = "";
let remaining = 0;

export function showAlert(title, text, tone = "warn", seconds = 0) {
  const key = `${title}|${text}|${tone}`;
  if (key !== last) {
    last = key;
    el().querySelector("b").textContent = title;
    el().querySelector("span").textContent = text;
    el().className = `show ${tone}`;
    remaining = seconds;
  } else if (seconds > 0 && remaining <= 0) {
    remaining = seconds;
  }
}

export function updateAlert(dt) {
  if (remaining <= 0) return;
  remaining -= dt;
  if (remaining <= 0) hideAlert();
}

export function hideAlert() {
  last = "";
  remaining = 0;
  el().className = "";
}
