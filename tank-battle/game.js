// --- Game State ---
const STATE = { MENU: 0, PLAYING: 1, PAUSED: 2, LEVEL_COMPLETE: 3, GAME_OVER: 4 };

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.renderer = new Renderer(this.canvas);
    this.map = new GameMap();
    this.state = STATE.MENU;

    this.player = null;
    this.enemies = [];
    this.playerBullets = [];
    this.enemyBullets = [];
    this.powerUps = [];
    this.explosions = []; // { x, y, radius, life, big }

    this.currentLevel = 0;
    this.score = 0;
    this.lives = 3;
    this.remainingEnemies = [];
    this.enemiesInLevel = 0;
    this.enemiesKilled = 0;
    this.spawnTimer = 0;
    this.maxOnScreen = 4;
    this.levelClearDelay = 0;

    this.hudEl = document.getElementById('hud');
    this.menuEl = document.getElementById('menu');
    this.msgEl = document.getElementById('message-overlay');
    this.btnStart = document.getElementById('btn-start');
    this.btnLevel = document.getElementById('btn-level');

    this.setupMenu();
    Input.init(this.canvas);
  }

  setupMenu() {
    this.btnStart.addEventListener('click', () => this.startGame());
    this.btnLevel.addEventListener('click', () => {
      this.currentLevel = (this.currentLevel + 1) % LEVELS.length;
      this.btnLevel.textContent = `LEVEL: ${this.currentLevel + 1}`;
    });
  }

  startGame() {
    this.score = 0;
    this.lives = 3;
    this.currentLevel = 0;
    this.startLevel();
  }

  startLevel() {
    this.map.loadLevel(this.currentLevel);
    PowerEffects.reset();

    // Place player at bottom center
    const basePx = this.map.basePos.col * CELL_SIZE + CELL_SIZE / 2;
    const basePy = this.map.basePos.row * CELL_SIZE + CELL_SIZE / 2;
    this.player = new Tank(basePx, basePy - CELL_SIZE, 'player');
    this.player.dirY = -1;

    this.enemies = [];
    this.playerBullets = [];
    this.enemyBullets = [];
    this.powerUps = [];
    this.explosions = [];

    // Set up enemy queue
    const level = LEVELS[this.currentLevel];
    this.remainingEnemies = [];
    level.enemies.forEach(e => {
      for (let i = 0; i < e.count; i++) {
        this.remainingEnemies.push(e.type);
      }
    });
    // Shuffle
    for (let i = this.remainingEnemies.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.remainingEnemies[i], this.remainingEnemies[j]] = [this.remainingEnemies[j], this.remainingEnemies[i]];
    }
    this.enemiesInLevel = this.remainingEnemies.length;
    this.enemiesKilled = 0;
    this.spawnTimer = 0;
    this.maxOnScreen = 3 + this.currentLevel;
    this.levelClearDelay = 0;

    // Spawn initial enemies
    for (let i = 0; i < 2; i++) this.spawnEnemy();

    this.state = STATE.PLAYING;
    this.menuEl.classList.add('hidden');
    this.msgEl.classList.add('hidden');
    this.updateHUD();
  }

  updateHUD() {
    const livesSpan = this.hudEl.querySelector('.lives');
    const scoreSpan = this.hudEl.querySelector('.score');
    const levelSpan = this.hudEl.querySelector('.level');
    const pwSpan = this.hudEl.querySelector('.powerups');

    livesSpan.textContent = `LIVES: ${'♥'.repeat(Math.max(0, this.lives))}`;
    scoreSpan.textContent = `SCORE: ${this.score}`;
    levelSpan.textContent = `LEVEL: ${this.currentLevel + 1}`;
    pwSpan.textContent = `POWER: ${PowerEffects.activeLabel()}`;
  }

  spawnEnemy() {
    if (this.remainingEnemies.length === 0) return;
    if (this.enemies.length >= this.maxOnScreen) return;
    if (PowerEffects.isFrozen()) return;

    const type = this.remainingEnemies.shift();
    const pos = this.map.getSpawnPos();
    const enemy = new Tank(pos.x, pos.y, type);
    // Randomize direction
    const dirs = [{dx:0,dy:1},{dx:0,dy:-1},{dx:1,dy:0},{dx:-1,dy:0}];
    const d = dirs[Math.floor(Math.random() * dirs.length)];
    enemy.dirX = d.dx;
    enemy.dirY = d.dy;
    enemy.turretAngle = Math.atan2(enemy.dirY, enemy.dirX);
    this.explosions.push({ x: pos.x, y: pos.y, radius: 10, life: 15, big: false });
    this.enemies.push(enemy);
  }

  update() {
    if (this.state !== STATE.PLAYING) return;

    // Pause
    if (Input.isPause()) {
      this.state = STATE.PAUSED;
      Input.clearPause();
      this.showMessage('PAUSED');
      return;
    }

    // Update player
    if (this.player && this.player.alive) {
      const { dx, dy } = Input.getMoveDir();
      this.player.move(dx, dy, this.map);
      this.player.setTurretAngle(Input.getAimAngle(this.player.x, this.player.y));

      if (Input.isFire() && this.player.canFire()) {
        const bullet = this.player.fire();
        this.playerBullets.push(bullet);
      }
      this.player.update();
      PowerEffects.update(this.player);
    }

    // Update enemies
    this.spawnTimer++;
    if (this.spawnTimer >= 120 && this.remainingEnemies.length > 0) {
      this.spawnTimer = 0;
      this.spawnEnemy();
    }

    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;

      // Simple AI
      if (!PowerEffects.isFrozen()) {
        // Random direction change
        if (Math.random() < 0.02) {
          const dirs = [{dx:0,dy:1},{dx:0,dy:-1},{dx:1,dy:0},{dx:-1,dy:0}];
          const d = dirs[Math.floor(Math.random() * dirs.length)];
          enemy.dirX = d.dx;
          enemy.dirY = d.dy;
          enemy.turretAngle = Math.atan2(enemy.dirY, enemy.dirX);
        }
        enemy.move(enemy.dirX, enemy.dirY, this.map);
      }

      // Enemy fires periodically
      if (enemy.canFire() && !PowerEffects.isFrozen() && Math.random() < 0.015) {
        // Aim somewhat toward player or random
        if (this.player && this.player.alive && Math.random() < 0.4) {
          enemy.turretAngle = Math.atan2(
            this.player.y - enemy.y, this.player.x - enemy.x
          );
        }
        const bullet = enemy.fire();
        this.enemyBullets.push(bullet);
      }
      enemy.update();
    }

    // Enemy AI — wall avoidance
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const testPos = {
        left: enemy.x + enemy.dirX * enemy.speed - enemy.width / 2,
        right: enemy.x + enemy.dirX * enemy.speed + enemy.width / 2,
        top: enemy.y + enemy.dirY * enemy.speed - enemy.height / 2,
        bottom: enemy.y + enemy.dirY * enemy.speed + enemy.height / 2
      };
      if (this.map.collidesWith(testPos, false)) {
        const dirs = [{dx:0,dy:1},{dx:0,dy:-1},{dx:1,dy:0},{dx:-1,dy:0}];
        const d = dirs[Math.floor(Math.random() * dirs.length)];
        enemy.dirX = d.dx;
        enemy.dirY = d.dy;
        enemy.turretAngle = Math.atan2(enemy.dirY, enemy.dirX);
      }
    }

    // Update bullets
    for (const b of this.playerBullets) {
      b.update();
      if (!b.alive) continue;
      const hit = this.map.bulletHitWall(b);
      if (hit) {
        b.alive = false;
        if (hit === 'base') {
          this.onBaseDestroyed();
        }
      }
      // Check enemy hits
      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        if (this.rectsOverlap(b.getBounds(), enemy.getBounds())) {
          b.alive = false;
          const killed = enemy.takeDamage(1);
          this.explosions.push({ x: enemy.x, y: enemy.y, radius: 0, life: 20, big: killed });
          if (killed) {
            this.score += enemy.points;
            this.enemiesKilled++;
            // Maybe drop power-up
            if (Math.random() < 0.25) {
              const pwType = randomPowerUpType();
              this.powerUps.push(new PowerUpInstance(enemy.x, enemy.y, pwType));
            }
          }
          break;
        }
      }
    }

    for (const b of this.enemyBullets) {
      b.update();
      if (!b.alive) continue;
      const hit = this.map.bulletHitWall(b);
      if (hit) {
        b.alive = false;
        if (hit === 'base') this.onBaseDestroyed();
      }
      // Check player hit
      if (this.player && this.player.alive) {
        if (this.rectsOverlap(b.getBounds(), this.player.getBounds())) {
          b.alive = false;
          const killed = this.player.takeDamage(1);
          this.explosions.push({ x: this.player.x, y: this.player.y, radius: 0, life: 20, big: killed });
          if (killed) this.onPlayerKilled();
        }
      }
    }

    // Update power-ups
    for (const pw of this.powerUps) {
      if (!pw.alive) continue;
      pw.update();
      // Check player pickup
      if (this.player && this.player.alive) {
        if (this.rectsOverlap(pw.getBounds(), this.player.getBounds())) {
          pw.alive = false;
          const special = PowerEffects.apply(pw.type, this.player);
          if (special === 'life') {
            this.lives++;
          } else if (special === 'baseArmor') {
            this.map.reinforceBase();
          }
        }
      }
    }

    // Update explosions
    for (const exp of this.explosions) {
      exp.radius += 1.5;
      exp.life--;
    }
    this.explosions = this.explosions.filter(e => e.life > 0);

    // Clean up dead entities
    this.enemies = this.enemies.filter(e => e.alive);
    this.playerBullets = this.playerBullets.filter(b => b.alive);
    this.enemyBullets = this.enemyBullets.filter(b => b.alive);
    this.powerUps = this.powerUps.filter(p => p.alive);

    // Check level complete
    if (this.enemiesKilled >= this.enemiesInLevel && this.enemies.length === 0) {
      this.levelClearDelay++;
      if (this.levelClearDelay > 180) {
        this.onLevelComplete();
      }
    }

    this.updateHUD();
  }

  render() {
    this.renderer.clear();
    if (this.state === STATE.MENU) return;

    // Screen shake
    let shakeX = 0, shakeY = 0;
    const bigExp = this.explosions.find(e => e.big && e.life > 15);
    if (bigExp) {
      shakeX = (Math.random() - 0.5) * 6;
      shakeY = (Math.random() - 0.5) * 6;
    }

    this.renderer.ctx.save();
    this.renderer.ctx.translate(shakeX, shakeY);

    this.renderer.drawGrid(this.map);

    // Draw power-ups
    for (const pw of this.powerUps) {
      this.renderer.drawPowerUp(pw);
    }

    // Draw enemies
    for (const enemy of this.enemies) {
      this.renderer.drawTank(enemy);
    }

    // Draw player
    if (this.player && this.player.alive) {
      this.renderer.drawTank(this.player);
      this.renderer.drawShieldEffect(this.player);
    }

    // Draw bullets
    for (const b of this.playerBullets) this.renderer.drawBullet(b);
    for (const b of this.enemyBullets) this.renderer.drawBullet(b);

    // Draw forest overlay (hides tanks underneath)
    this.renderer.drawForests(this.map);

    // Draw explosions
    for (const exp of this.explosions) {
      this.renderer.drawExplosion(exp.x, exp.y, exp.radius);
    }

    this.renderer.ctx.restore();
  }

  onPlayerKilled() {
    this.lives--;
    this.updateHUD();
    if (this.lives <= 0) {
      this.state = STATE.GAME_OVER;
      this.showMessage('GAME OVER');
      setTimeout(() => this.showMenu(), 2500);
    } else {
      // Respawn player
      const bp = this.map.basePos;
      const basePx = bp.col * CELL_SIZE + CELL_SIZE / 2;
      const basePy = bp.row * CELL_SIZE + CELL_SIZE / 2;
      this.player = new Tank(basePx, basePy - CELL_SIZE, 'player');
      PowerEffects.reset();
      // Brief invincibility on respawn
      this.player.invincible = 120;
    }
  }

  onBaseDestroyed() {
    this.lives = 0;
    this.state = STATE.GAME_OVER;
    this.showMessage('BASE DESTROYED!\nGAME OVER');
    setTimeout(() => this.showMenu(), 2500);
  }

  onLevelComplete() {
    this.currentLevel++;
    if (this.currentLevel >= LEVELS.length) {
      this.state = STATE.GAME_OVER;
      this.showMessage(`YOU WIN!\nFINAL SCORE: ${this.score}`);
      setTimeout(() => this.showMenu(), 3000);
      this.currentLevel = 0;
    } else {
      this.state = STATE.LEVEL_COMPLETE;
      this.showMessage(`LEVEL ${this.currentLevel} COMPLETE!`);
      setTimeout(() => this.startLevel(), 2000);
    }
  }

  showMessage(text) {
    this.msgEl.textContent = text;
    this.msgEl.classList.remove('hidden');
  }

  hideMessage() {
    this.msgEl.classList.add('hidden');
  }

  showMenu() {
    this.state = STATE.MENU;
    this.menuEl.classList.remove('hidden');
    this.msgEl.classList.add('hidden');
    this.btnLevel.textContent = `LEVEL: ${this.currentLevel + 1}`;
    this.renderer.clear();
  }

  rectsOverlap(a, b) {
    return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
  }

  // Main loop
  loop() {
    this.update();
    this.render();

    // Handle unpause
    if (this.state === STATE.PAUSED && (Input.isPause() || Input.isFire())) {
      this.state = STATE.PLAYING;
      Input.clearPause();
      this.hideMessage();
    }

    requestAnimationFrame(() => this.loop());
  }

  run() {
    this.renderer.clear();
    this.loop();
  }
}

// Boot
const game = new Game();
game.run();
