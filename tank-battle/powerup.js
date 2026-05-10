const POWERUP_TYPES = {
  life:      { color: '#ff4444', symbol: '♥', label: 'LIFE' },
  firepower: { color: '#ff8800', symbol: '★', label: 'FIRE' },
  shield:    { color: '#44aaff', symbol: '🛡', label: 'SHIELD' },
  freeze:    { color: '#88ffff', symbol: '❄', label: 'FREEZE' },
  baseArmor: { color: '#888888', symbol: '▣', label: 'ARMOR' }
};

// Active power-up effects on player
const PowerEffects = {
  shieldTimer: 0,    // frames of invincibility remaining
  freezeTimer: 0,    // frames of enemy freeze remaining
  firepower: false,  // enhanced bullets
  totalTime: 0,

  reset() {
    this.shieldTimer = 0;
    this.freezeTimer = 0;
    this.firepower = false;
    this.totalTime = 0;
  },

  apply(type, playerTank) {
    this.totalTime = 600; // 10 seconds base
    switch (type) {
      case 'life':
        return 'life'; // handled by game
      case 'firepower':
        this.firepower = true;
        playerTank.bulletPierce = true;
        playerTank.bulletSpeed = 10;
        break;
      case 'shield':
        this.shieldTimer = 600;
        playerTank.invincible = 600;
        break;
      case 'freeze':
        this.freezeTimer = 180; // 3 seconds
        break;
      case 'baseArmor':
        return 'baseArmor'; // handled by map
    }
    return null;
  },

  update(playerTank) {
    if (this.shieldTimer > 0) {
      this.shieldTimer--;
      if (this.shieldTimer <= 0 && playerTank) {
        playerTank.invincible = 0;
      }
    }
    if (this.freezeTimer > 0) {
      this.freezeTimer--;
    }
  },

  isFrozen() {
    return this.freezeTimer > 0;
  },

  activeLabel() {
    const parts = [];
    if (this.firepower) parts.push('FIRE');
    if (this.shieldTimer > 0) parts.push('SHIELD');
    if (this.freezeTimer > 0) parts.push('FREEZE');
    return parts.length > 0 ? parts.join(' ') : '-';
  }
};

// Random power-up type weighted by rarity
function randomPowerUpType() {
  const roll = Math.random();
  if (roll < 0.35) return 'firepower';
  if (roll < 0.60) return 'life';
  if (roll < 0.78) return 'shield';
  if (roll < 0.92) return 'freeze';
  return 'baseArmor';
}
