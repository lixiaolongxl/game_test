class Renderer {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
    this.canvas = canvas;
  }

  clear() {
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(0, 0, 624, 624);
  }

  drawGrid(map) {
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const tile = map.grid[row][col];
        const x = col * CELL_SIZE;
        const y = row * CELL_SIZE;

        if (tile === TILE.BRICK) {
          this.ctx.fillStyle = '#8B4513';
          this.ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
          // Brick pattern lines
          this.ctx.strokeStyle = '#654321';
          this.ctx.lineWidth = 1;
          this.ctx.strokeRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4);
          this.ctx.beginPath();
          this.ctx.moveTo(x, y + CELL_SIZE / 2);
          this.ctx.lineTo(x + CELL_SIZE, y + CELL_SIZE / 2);
          this.ctx.moveTo(x + CELL_SIZE / 2, y);
          this.ctx.lineTo(x + CELL_SIZE / 2, y + CELL_SIZE / 2);
          this.ctx.stroke();
        } else if (tile === TILE.STEEL) {
          this.ctx.fillStyle = '#888';
          this.ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
          this.ctx.fillStyle = '#aaa';
          this.ctx.fillRect(x + 3, y + 3, CELL_SIZE - 6, CELL_SIZE - 6);
          this.ctx.fillStyle = '#666';
          this.ctx.fillRect(x + 8, y + 8, CELL_SIZE - 16, CELL_SIZE - 16);
        } else if (tile === TILE.WATER) {
          this.ctx.fillStyle = '#1a3a5c';
          this.ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
          // Water wave lines
          this.ctx.strokeStyle = '#2a5a8c';
          this.ctx.lineWidth = 1;
          const offset = (Date.now() / 500) % CELL_SIZE;
          for (let wy = offset - CELL_SIZE; wy < CELL_SIZE * 2; wy += 8) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, y + wy);
            for (let wx = 0; wx < CELL_SIZE; wx += 4) {
              this.ctx.lineTo(x + wx, y + wy + Math.sin((wx + wy) * 0.3) * 3);
            }
            this.ctx.stroke();
          }
        } else if (tile === TILE.BASE) {
          // Draw eagle/base symbol
          this.ctx.fillStyle = '#333';
          this.ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
          this.ctx.fillStyle = '#ffd700';
          this.ctx.font = '28px monospace';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText('🦅', x + CELL_SIZE / 2, y + CELL_SIZE / 2);
        }
      }
    }
  }

  // Draw forest overlay AFTER tanks, so they appear hidden
  drawForests(map) {
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        if (map.grid[row][col] === TILE.FOREST) {
          const x = col * CELL_SIZE;
          const y = row * CELL_SIZE;
          this.ctx.fillStyle = '#0a3a0a';
          this.ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
          // Tree dots using seeded positions (deterministic per cell)
          this.ctx.fillStyle = '#0d5a0d';
          const seed = row * 100 + col * 13;
          for (let i = 0; i < 8; i++) {
            const tx = x + 6 + ((seed * (i + 1) * 17 + i * 31) % (CELL_SIZE - 12));
            const ty = y + 6 + ((seed * (i + 1) * 23 + i * 41) % (CELL_SIZE - 12));
            this.ctx.beginPath();
            this.ctx.arc(tx, ty, 6, 0, Math.PI * 2);
            this.ctx.fill();
          }
        }
      }
    }
  }

  drawTank(tank) {
    if (!tank.alive) return;
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(tank.x, tank.y);

    // Body color
    let bodyColor, trackColor, turretColor;
    if (tank.type === 'player') {
      bodyColor = '#ffcc00';
      trackColor = '#996600';
      turretColor = '#ffdd44';
    } else {
      switch (tank.type) {
        case 'normal': bodyColor = '#cc4444'; trackColor = '#662222'; turretColor = '#ff6666'; break;
        case 'fast':   bodyColor = '#ff8844'; trackColor = '#884422'; turretColor = '#ffaa66'; break;
        case 'heavy':  bodyColor = '#44cc44'; trackColor = '#226622'; turretColor = '#66ff66'; break;
        case 'armored': bodyColor = '#8888cc'; trackColor = '#444466'; turretColor = '#aaaaff'; break;
        default: bodyColor = '#cc4444'; trackColor = '#662222'; turretColor = '#ff6666';
      }
    }

    // Tracks (two parallel rectangles)
    ctx.fillStyle = trackColor;
    ctx.fillRect(-19, -17, 38, 8);
    ctx.fillRect(-19, 9, 38, 8);

    // Tread marks
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    for (let i = -15; i < 15; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, -17);
      ctx.lineTo(i, -9);
      ctx.moveTo(i, 9);
      ctx.lineTo(i, 17);
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = bodyColor;
    ctx.fillRect(-15, -15, 30, 30);

    // Body center detail
    ctx.fillStyle = '#000';
    ctx.fillRect(-6, -6, 12, 12);

    // Turret (rotated)
    ctx.save();
    ctx.rotate(tank.turretAngle);
    ctx.fillStyle = turretColor;
    ctx.fillRect(-3, -3, 24, 6);
    ctx.fillRect(20, -6, 4, 12);
    ctx.restore();

    ctx.restore();
  }

  drawBullet(bullet) {
    if (!bullet.alive) return;
    const ctx = this.ctx;
    ctx.fillStyle = bullet.fromPlayer ? '#ffdd44' : '#ff4444';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
    // Glow
    ctx.fillStyle = bullet.fromPlayer ? 'rgba(255,221,68,0.3)' : 'rgba(255,68,68,0.3)';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius + 3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPowerUp(pw) {
    if (!pw.alive) return;
    const ctx = this.ctx;
    const info = POWERUP_TYPES[pw.type];
    if (!info) return;

    // Blink effect — flash when about to disappear
    if (pw.blink > 45 && Math.floor(pw.blink / 3) % 2 === 0) return;

    const { x, y } = pw;

    // Background
    ctx.fillStyle = '#000';
    ctx.fillRect(x - pw.width / 2, y - pw.height / 2, pw.width, pw.height);

    // Border with type color
    ctx.strokeStyle = info.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - pw.width / 2, y - pw.height / 2, pw.width, pw.height);

    // Symbol
    ctx.fillStyle = info.color;
    ctx.font = '18px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(info.symbol, x, y);
  }

  drawExplosion(x, y, radius) {
    const ctx = this.ctx;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.3, '#ff0');
    gradient.addColorStop(0.7, '#f60');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  drawShieldEffect(tank) {
    if (tank.invincible > 0) {
      const ctx = this.ctx;
      ctx.strokeStyle = `rgba(68,170,255,${0.5 + Math.sin(Date.now() / 100) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tank.x, tank.y, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
