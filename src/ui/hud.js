import { rect } from "../render/draw.js";
import { TRASH_TYPES, drawTrashIcon } from "../entities/trash.js";

const $ = (id) => document.getElementById(id);

export function updateHUD(g) {
  const flood = Boolean(g.flood);
  const boss = Boolean(g.boss);
  $("seed-stat").hidden = flood || boss;
  $("res-stat").hidden = !flood;
  const bossStat = $("boss-stat");
  if (bossStat) {
    bossStat.hidden = !boss;
    if (boss) {
      const ammo = Object.values(g.trashCount).reduce((total, count) => total + count, 0);
      bossStat.querySelector("b").textContent = `${g.boss.hp}/${g.boss.maxHp} · ${ammo} lixo`;
    }
  }
  $("seeds").textContent = `${g.collected} / ${g.seedGoal}`;
  $("rescued").textContent = `${g.rescued} / ${g.rescueGoal}`;
  $("lives").textContent = g.lives;
  $("score").textContent = String(g.score).padStart(3, "0");
  $("goal-tip").textContent = boss
    ? "ATIRE LIXO"
    : flood
      ? `${g.rescueGoal} MORADORES`
      : `${g.seedGoal} SEMENTES`;
}

// Barra de restauração desenhada no canvas.
export function drawProgress(ctx, viewW, collected, seedGoal) {
  const barW = Math.min(230, viewW * 0.32);
  const x = viewW - barW - 22;
  const y = 90;
  rect(ctx, x, y, barW, 7, "#17352d35", 5);
  rect(ctx, x, y, barW * Math.min(1, collected / seedGoal), 7, "#8bbf50", 5);
  ctx.fillStyle = "#365c4b";
  ctx.font = "800 10px system-ui";
  ctx.textAlign = "right";
  ctx.fillText(`RESTAURAÇÃO URBANA: ${Math.round(Math.min(1, collected / seedGoal) * 100)}%`, viewW - 22, y - 7);
}

// Verde (ar limpo) -> amarelo -> vermelho (ar poluído).
export function airColor(air) {
  return air >= 60 ? "#6fbf5a" : air >= 30 ? "#e0b93a" : "#d9534f";
}

// Medidor de qualidade do ar (11.6).
export function drawAirMeter(ctx, viewW, air) {
  const barW = Math.min(230, viewW * 0.32);
  const x = viewW - barW - 22;
  const y = 120;
  rect(ctx, x, y, barW, 7, "#17352d35", 5);
  rect(ctx, x, y, barW * (air / 100), 7, airColor(air), 5);
  ctx.fillStyle = "#365c4b";
  ctx.font = "800 10px system-ui";
  ctx.textAlign = "right";
  ctx.fillText(`QUALIDADE DO AR · ${Math.round(air)}%`, viewW - 22, y - 7);
}

// Contagem por tipo de material reciclável.
export function drawTrashCounts(ctx, viewW, counts) {
  const types = Object.keys(TRASH_TYPES);
  const gap = 46;
  let x = viewW - 22 - gap * types.length + 12;
  const y = 150;
  ctx.font = "800 12px system-ui";
  ctx.textAlign = "left";
  for (const t of types) {
    drawTrashIcon(ctx, t, x, y, 0.7);
    ctx.fillStyle = "#365c4b";
    ctx.fillText(String(counts[t]), x + 11, y + 4);
    x += gap;
  }
}

export function drawBossHud(ctx, viewW, boss) {
  if (!boss) return;
  const barW = Math.min(300, viewW * 0.45);
  const x = (viewW - barW) / 2;
  const y = 82;
  rect(ctx, x, y, barW, 10, "#17352d35", 6);
  rect(ctx, x, y, barW * (boss.hp / boss.maxHp), 10, "#c94e3d", 6);
  ctx.fillStyle = "#17352d";
  ctx.font = "900 12px system-ui";
  ctx.textAlign = "center";
  ctx.fillText(`${boss.name.toUpperCase()} · ${boss.hp}/${boss.maxHp}`, viewW / 2, y - 8);
}
