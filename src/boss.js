import { burst } from "./entities/particles.js";
import { sfx } from "./engine/audio.js";
import { updateHUD } from "./ui/hud.js";
import { say } from "./ui/toast.js";
import { rect, circle } from "./render/draw.js";

export function initBoss(g, L) {
  g.boss = null;
  if (!L.boss) return;
  g.boss = {
    ...L.boss,
    maxHp: L.boss.hp,
    x: L.boss.x,
    vx: 0,
    timer: L.boss.stompCooldown,
    hitCooldown: 0,
    stun: 0,
    attack: null,
    shockwaves: [],
    projectiles: [],
    trashRespawnTimer: 6,
    periodicTrashTimer: 5,
  };
}

export function updateBoss(g, dt, hit, win, attackPressed = false) {
  const b = g.boss;
  if (!b) return;
  const p = g.player;
  const ground = g.level.ground;
  b.timer -= dt;
  b.hitCooldown = Math.max(0, b.hitCooldown - dt);
  b.stun = Math.max(0, b.stun - dt);
  const arenaActive = p.x >= b.arenaStart - 100;

  if (arenaActive) {
    b.periodicTrashTimer -= dt;
    b.trashRespawnTimer = 6;
    if (b.periodicTrashTimer <= 0) {
      b.periodicTrashTimer = 5 + Math.random() * 4;
      const spawnPoints = [
        [2580, 559], [2700, 559], [2820, 559], [2960, 559],
        [3100, 559], [3290, 559], [3480, 559], [2685, 476],
        [2385, 396], [2580, 396], [2110, 476], [3050, 476],
      ];
      const collected = g.trash.filter((trash) => trash.got);
      const candidates = collected.length ? collected : g.trash;
      const amount = Math.random() < 0.35 ? 2 : 1;

      for (let i = 0; i < amount && i < candidates.length; i++) {
        const trash = candidates[(Math.floor(Math.random() * candidates.length) + i) % candidates.length];
        const point = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
        trash.x = Math.max(2450, Math.min(3500, point[0] + Math.round(Math.random() * 120 - 60)));
        trash.y = point[1] + (point[1] < 500 ? Math.round(Math.random() * 40 - 20) : 0);
        trash.got = false;
      }
      say("♻ Novos resíduos apareceram na arena!");
    }
  } else {
    b.periodicTrashTimer = 5;
  }

  if (attackPressed && b.projectiles.length < 8) {
    const ammoType = Object.keys(g.trashCount).find((type) => g.trashCount[type] > 0);
    if (ammoType) {
      g.trashCount[ammoType]--;
      b.projectiles.push({
        x: p.x + p.w / 2,
        y: p.y + 10,
        vx: p.face * 560,
        vy: -260,
        type: ammoType,
        life: 2.2,
      });
      g.score += 10;
      sfx.seed();
      updateHUD(g);
      say(`♻ Resíduo lançado: ${ammoType}!`);
    } else if (arenaActive) {
      say("Junte mais lixo reciclável antes de atacar.");
    }
  }

  if (arenaActive && b.stun <= 0) {
    const bossCenter = b.x + b.w / 2;
    const playerCenter = p.x + p.w / 2;
    b.vx = playerCenter < bossCenter ? -b.speed : b.speed;
    b.x += b.vx * dt;
    b.x = Math.max(b.arenaStart, Math.min(g.level.width - b.w - 30, b.x));
  } else {
    b.vx = 0;
  }

  if (arenaActive && b.timer <= 0) {
    b.timer = b.stompCooldown;
    b.attack = { kind: "stomp", time: 0.55 };
    say("⚠ Monstro preparando o pisão!");
  }
  if (b.attack) {
    b.attack.time -= dt;
    if (b.attack.kind === "stomp" && b.attack.time <= 0) {
      b.shockwaves.push({ x: b.x + b.w / 2, direction: -1, life: 1.2 });
      b.shockwaves.push({ x: b.x + b.w / 2, direction: 1, life: 1.2 });
      g.shake = 0.45;
      sfx.hit();
      b.attack = null;
    }
  }

  for (const w of b.shockwaves) {
    w.x += w.direction * 260 * dt;
    w.life -= dt;
    if (Math.abs(p.x + p.w / 2 - w.x) < 38 && p.y + p.h > ground - 42 && w.life > 0) hit();
  }
  b.shockwaves = b.shockwaves.filter((w) => w.life > 0);

  for (const projectile of b.projectiles) {
    projectile.vy += 780 * dt;
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
    projectile.life -= dt;

    const bossCenterX = b.x + b.w / 2;
    const bossTop = ground - b.h;
    if (
      projectile.life > 0 &&
      Math.abs(projectile.x - bossCenterX) < b.w / 2 &&
      projectile.y > bossTop &&
      projectile.y < ground &&
      b.hitCooldown <= 0
    ) {
      projectile.life = 0;
      b.hp--;
      b.hitCooldown = 0.75;
      b.stun = 0.65;
      g.score += 250;
      burst(g.particles, bossCenterX, bossTop + 70, "#d9534f", 16);
      sfx.seed();
      updateHUD(g);
      say(`♻ Poluição foi absorvida pelo ataque! Vida do monstro: ${b.hp}/${b.maxHp}`);
      if (b.hp <= 0) win();
    }
  }
  b.projectiles = b.projectiles.filter((projectile) => projectile.life > 0 && projectile.y < ground + 150);

  const bossTop = ground - b.h;
  const overlap =
    p.x + p.w - 8 > b.x &&
    p.x + 8 < b.x + b.w &&
    p.y + p.h > bossTop &&
    p.y < ground;

  if (overlap && b.hitCooldown <= 0) {
    hit();
  }
}

export function drawBoss(ctx, g) {
  const b = g.boss;
  if (!b) return;
  const camera = g.camera;
  const ground = g.level.ground;
  const x = b.x - camera;
  if (x < -180 || x > ctx.canvas.width / 2 + 180) return;

  ctx.save();
  ctx.translate(x + b.w / 2, ground);
  if (b.stun > 0) ctx.rotate(Math.sin(performance.now() * 0.03) * 0.04);
  ctx.fillStyle = "#4f5b52";
  ctx.beginPath();
  ctx.ellipse(0, -58, b.w * 0.54, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7d8d7a";
  ctx.beginPath();
  ctx.ellipse(-18, -112, 46, 62, -0.15, 0, Math.PI * 2);
  ctx.ellipse(30, -125, 38, 54, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d9534f";
  circle(ctx, -27, -76, 17, "#d9534f");
  ctx.fillStyle = "#e8b923";
  circle(ctx, 24, -96, 16, "#e8b923");
  ctx.fillStyle = "#3fa86b";
  circle(ctx, -5, -132, 18, "#3fa86b");
  ctx.fillStyle = "#17352d";
  circle(ctx, -18, -115, 7, "#17352d");
  circle(ctx, 18, -115, 7, "#17352d");
  ctx.fillStyle = "#fffdf0";
  circle(ctx, -16, -117, 2.5, "#fffdf0");
  circle(ctx, 20, -117, 2.5, "#fffdf0");
  ctx.strokeStyle = "#17352d";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -99, 22, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.fillStyle = "#3b82c4";
  ctx.fillRect(-b.w / 2 - 10, -76, 24, 28);
  ctx.fillRect(b.w / 2 - 14, -76, 24, 28);
  ctx.restore();

  const trashColors = { paper: "#3b82c4", plastic: "#d9534f", metal: "#e8b923", glass: "#3fa86b" };
  for (const projectile of b.projectiles) {
    circle(ctx, projectile.x - camera, projectile.y, 9, trashColors[projectile.type] ?? "#d9534f");
  }

  for (const w of b.shockwaves) {
    const sx = w.x - camera;
    ctx.fillStyle = "rgba(214, 193, 138, 0.8)";
    ctx.beginPath();
    ctx.moveTo(sx - 18, ground);
    ctx.lineTo(sx - 9, ground - 22);
    ctx.lineTo(sx + 9, ground - 22);
    ctx.lineTo(sx + 18, ground);
    ctx.fill();
  }
}
