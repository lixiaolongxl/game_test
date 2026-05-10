// --- Tank ---
class Tank {
  constructor(x, y, type) {
    this.x = x;           // pixel center position
    this.y = y;
    this.type = type;     // 'player', 'normal', 'fast', 'heavy', 'armored'
    this.width = 38;      // slightly smaller than cell for visual gap
    this.height = 38;
    this.dirX = 0;        // body direction (-1, 0, 1)
    this.dirY = -1;       // default facing up
    this.turretAngle = -Math.PI / 2; // radians, default up
    this.speed = this.getBaseSpeed();
    this.hp = this.getBaseHp();
    this.maxHp = this.hp;
    this.alive = true;
    this.cooldown = 0;    // frames until can fire again
    this.fireRate = this.type === 'player' ? 30 : 90;
    this.invincible = 0;  // invincibility frames remaining
    this.bulletPierce = false;  // can bullets pierce steel?
    this.bulletSpeed = 6;
    this.points = this.getPoints();
  }

  getBaseSpeed() {
    switch (this.type) {
      case 'player': return 2.5;
      case 'normal': return 1.0;
      case 'fast': return 2.0;
      case 'heavy': return 0.7;
      case 'armored': return 1.2;
      default: return 1.0;
    }
  }

  getBaseHp() {
    switch (this.type) {
      case 'player': return 1;
      case 'normal': return 1;
      case 'fast': return 1;
      case 'heavy': return 2;
      case 'armored': return 3;
      default: return 1;
    }
  }

  getPoints() {
    switch (this.type) {
      case 'normal': return 100;
      case 'fast': return 200;
      case 'heavy': return 300;
      case 'armored': return 400;
      default: return 0;
    }
  }

  update() {
    if (this.cooldown > 0) this.cooldown--;
    if (this.invincible > 0) this.invincible--;
  }

  getBounds() {
    return {
      left: this.x - this.width / 2,
      right: this.x + this.width / 2,
      top: this.y - this.height / 2,
      bottom: this.y + this.height / 2
    };
  }

  move(dx, dy, map) {
    if (dx === 0 && dy === 0) return;

    // Normalize diagonal movement
    if (dx !== 0 && dy !== 0) {
      dx *= 0.707;
      dy *= 0.707;
    }

    const newX = this.x + dx * this.speed;
    const newY = this.y + dy * this.speed;
    const b = this.getBounds();

    // Try X movement
    const testX = { left: newX - this.width / 2, right: newX + this.width / 2, top: b.top, bottom: b.bottom };
    if (!map.collidesWith(testX, this.type === 'player')) {
      this.x = newX;
    }

    // Try Y movement
    const updated = this.getBounds();
    const testY = { left: updated.left, right: updated.right, top: newY - this.height / 2, bottom: newY + this.height / 2 };
    if (!map.collidesWith(testY, this.type === 'player')) {
      this.y = newY;
    }

    // Update body direction
    if (dx !== 0) this.dirX = dx > 0 ? 1 : -1;
    else this.dirX = 0;
    if (dy !== 0) this.dirY = dy > 0 ? 1 : -1;
    else this.dirY = 0;

    // Clamp to canvas
    this.x = Math.max(this.width / 2, Math.min(624 - this.width / 2, this.x));
    this.y = Math.max(this.height / 2, Math.min(624 - this.height / 2, this.y));
  }

  setTurretAngle(angle) {
    this.turretAngle = angle;
  }

  canFire() {
    return this.cooldown <= 0;
  }

  fire() {
    this.cooldown = this.fireRate;
    const bx = this.x + Math.cos(this.turretAngle) * 22;
    const by = this.y + Math.sin(this.turretAngle) * 22;
    return new Bullet(bx, by, this.turretAngle, this.type === 'player', this.bulletSpeed, this.bulletPierce);
  }

  takeDamage(dmg) {
    if (this.invincible > 0) return false;
    this.hp -= dmg;
    if (this.hp <= 0) {
      this.alive = false;
      return true; // killed
    }
    return false;
  }
}

// --- Bullet ---
class Bullet {
  constructor(x, y, angle, fromPlayer, speed, pierceSteel) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.fromPlayer = fromPlayer;
    this.speed = speed || 6;
    this.pierceSteel = pierceSteel || false;
    this.alive = true;
    this.radius = 4;
  }

  update() {
    this.x += Math.cos(this.angle) * this.speed;
    this.y += Math.sin(this.angle) * this.speed;

    // Out of bounds
    if (this.x < 0 || this.x > 624 || this.y < 0 || this.y > 624) {
      this.alive = false;
    }
  }

  getBounds() {
    return {
      left: this.x - this.radius,
      right: this.x + this.radius,
      top: this.y - this.radius,
      bottom: this.y + this.radius
    };
  }
}

// --- PowerUp Instance ---
class PowerUpInstance {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type; // 'life', 'firepower', 'shield', 'freeze', 'baseArmor'
    this.alive = true;
    this.width = 28;
    this.height = 28;
    this.blink = 0; // blink timer for visual effect
  }

  update() {
    this.blink = (this.blink + 1) % 60;
  }

  getBounds() {
    return {
      left: this.x - this.width / 2,
      right: this.x + this.width / 2,
      top: this.y - this.height / 2,
      bottom: this.y + this.height / 2
    };
  }
}
