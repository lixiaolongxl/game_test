class GameMap {
  constructor() {
    this.grid = [];       // 13x13, values from TILE
    this.width = 13;
    this.height = 13;
    this.cellSize = CELL_SIZE;
    this.spawnPoints = [
      { x: 0, y: 0 }, { x: 6, y: 0 }, { x: 12, y: 0 }
    ];
    this.basePos = { row: 12, col: 6 };
    this.baseAlive = true;
  }

  loadLevel(levelIndex) {
    const level = LEVELS[levelIndex];
    // Deep copy grid
    this.grid = level.grid.map(row => [...row]);
    this.baseAlive = true;
  }

  getTile(row, col) {
    if (row < 0 || row >= this.height || col < 0 || col >= this.width) return TILE.STEEL;
    return this.grid[row][col];
  }

  getTileAtPixel(px, py) {
    const col = Math.floor(px / this.cellSize);
    const row = Math.floor(py / this.cellSize);
    return this.getTile(row, col);
  }

  // Check if a bounding box collides with any solid tiles
  collidesWith(bounds, isPlayer) {
    const left = Math.floor(bounds.left / this.cellSize);
    const right = Math.floor(bounds.right / this.cellSize);
    const top = Math.floor(bounds.top / this.cellSize);
    const bottom = Math.floor(bounds.bottom / this.cellSize);

    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        const tile = this.getTile(row, col);
        if (tile === TILE.BRICK || tile === TILE.STEEL) return true;
        if (tile === TILE.WATER && isPlayer) return true;
        if (tile === TILE.BASE) return true;
      }
    }
    return false;
  }

  // Check bullet collision with walls, return the affected tile info
  bulletHitWall(bullet) {
    const col = Math.floor(bullet.x / this.cellSize);
    const row = Math.floor(bullet.y / this.cellSize);
    const tile = this.getTile(row, col);

    if (tile === TILE.BRICK) {
      this.grid[row][col] = TILE.EMPTY;
      return 'brick';
    }
    if (tile === TILE.STEEL) {
      if (bullet.pierceSteel) {
        this.grid[row][col] = TILE.EMPTY;
        return 'steel_destroyed';
      }
      return 'steel';
    }
    if (tile === TILE.BASE) {
      this.baseAlive = false;
      this.grid[row][col] = TILE.EMPTY;
      return 'base';
    }
    return null;
  }

  // Reinforce base — surround with steel
  reinforceBase() {
    const { row, col } = this.basePos;
    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        if (r === row && c === col) continue; // keep base tile
        if (this.getTile(r, c) === TILE.BRICK || this.getTile(r, c) === TILE.EMPTY) {
          this.grid[r][c] = TILE.STEEL;
        }
      }
    }
  }

  // Find a free spawn point for enemy tank
  getSpawnPos() {
    // Try spawn points in random order
    const shuffled = [...this.spawnPoints].sort(() => Math.random() - 0.5);
    for (const sp of shuffled) {
      const cx = sp.x * this.cellSize + this.cellSize / 2;
      const cy = sp.y * this.cellSize + this.cellSize / 2;
      // Check if area is clear for spawning
      const bounds = { left: cx - 20, right: cx + 20, top: cy - 20, bottom: cy + 20 };
      if (!this.collidesWith(bounds, false)) {
        return { x: cx, y: cy };
      }
    }
    // Fallback: spawn at top center
    return { x: 6 * this.cellSize + this.cellSize / 2, y: this.cellSize / 2 };
  }
}
