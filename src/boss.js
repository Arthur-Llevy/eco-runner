import { burst } from "./entities/particles.js";
import { sfx } from "./engine/audio.js";
import { updateHUD } from "./ui/hud.js";
import { say } from "./ui/toast.js";
import { rect, circle } from "./render/draw.js";
import { createTrash, TRASH_TYPES } from "./entities/trash.js";

const MAX_ARENA_TRASH = 14;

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
    stompSide: 1,
    shockwaves: [],
    projectiles: [],
    periodicTrashTimer: 3,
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
    if (b.periodicTrashTimer <= 0) {
      b.periodicTrashTimer = 3.5 + Math.random() * 2.5;
      const spawnX = Math.max(
        b.arenaStart,
        Math.min(g.level.width - 80, p.x + Math.round(Math.random() * 700 - 350)),
      );
      const nearbyPlatforms = g.platforms.filter(
        (platform) => spawnX >= platform.x - 20 && spawnX <= platform.x + platform.w + 20,
      );
      const platform = nearbyPlatforms.length && Math.random() < 0.25
        ? nearbyPlatforms[Math.floor(Math.random() * nearbyPlatforms.length)]
        : null;
      const spawnY = platform ? platform.y - 28 : ground - 26;
      const collected = g.trash.filter((trash) => trash.got);
      const amount = Math.random() < 0.5 ? 2 : 1;

      for (let i = 0; i < amount; i++) {
        const x = Math.max(b.arenaStart, Math.min(g.level.width - 50, spawnX + i * 55));
        const type = Object.keys(TRASH_TYPES)[Math.floor(Math.random() * Object.keys(TRASH_TYPES).length)];
        const trash = collected.pop();
        if (trash) {
          trash.x = x;
          trash.y = spawnY;
          trash.got = false;
        } else if (g.trash.filter((item) => !item.got).length < MAX_ARENA_TRASH) {
          g.trash.push(createTrash({ x, y: spawnY, type }));
        }
      }
      updateHUD(g);
      say("♻ Resíduos surgiram perto de você!");
    }
  } else {
    b.periodicTrashTimer = 3;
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
    b.stompSide *= -1;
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

  // Colosso construído por blocos enormes de pedra e concreto.
  ctx.fillStyle = "#686b62";
  ctx.fillRect(-48, -88, 43, 88);
  ctx.fillRect(5, -92, 43, 92);
  ctx.fillStyle = "#77796f";
  ctx.fillRect(-70, -155, 140, 83);
  ctx.fillRect(-58, -170, 116, 32);
  ctx.fillRect(-92, -138, 36, 92);
  ctx.fillRect(56, -138, 36, 92);
  ctx.fillStyle = "#85877b";
  ctx.fillRect(-103, -72, 46, 38);
  ctx.fillRect(57, -72, 46, 38);
  ctx.fillStyle = "#595d55";
  ctx.fillRect(-30, -188, 60, 55);
  ctx.fillStyle = "#8b8d82";
  ctx.beginPath();
  ctx.moveTo(-28, -184);
  ctx.lineTo(-48, -168);
  ctx.lineTo(-38, -145);
  ctx.lineTo(38, -145);
  ctx.lineTo(48, -168);
  ctx.lineTo(28, -184);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#d95c42";
  circle(ctx, -18, -163, 6, "#d95c42");
  circle(ctx, 18, -163, 6, "#d95c42");
  ctx.fillStyle = "#252e29";
  ctx.fillRect(-24, -151, 48, 8);
  ctx.fillStyle = "#3b82c4";
  ctx.fillRect(-48, -116, 17, 24);
  ctx.fillStyle = "#d9534f";
  circle(ctx, 48, -118, 12, "#d9534f");
  ctx.fillStyle = "#3fa86b";
  circle(ctx, -8, -196, 10, "#3fa86b");
  ctx.strokeStyle = "#4a4d46";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-42, -138);
  ctx.lineTo(-24, -120);
  ctx.lineTo(-36, -96);
  ctx.moveTo(42, -138);
  ctx.lineTo(24, -120);
  ctx.lineTo(36, -96);
  ctx.stroke();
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
