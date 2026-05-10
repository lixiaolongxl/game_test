// Input state tracker
const Input = {
  keys: {},
  mouseX: 312,
  mouseY: 312,
  mouseDown: false,
  canvas: null,

  init(canvas) {
    this.canvas = canvas;

    window.addEventListener('keydown', e => {
      this.keys[e.key] = true;
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', e => {
      this.keys[e.key] = false;
    });

    canvas.addEventListener('mousemove', e => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.mouseX = (e.clientX - rect.left) * scaleX;
      this.mouseY = (e.clientY - rect.top) * scaleY;
    });

    canvas.addEventListener('mousedown', e => {
      if (e.button === 0) this.mouseDown = true;
    });

    canvas.addEventListener('mouseup', e => {
      if (e.button === 0) this.mouseDown = false;
    });

    canvas.addEventListener('contextmenu', e => e.preventDefault());
  },

  // Movement direction from WASD/arrows
  getMoveDir() {
    let dx = 0, dy = 0;
    if (this.keys['w'] || this.keys['W'] || this.keys['ArrowUp']) dy = -1;
    if (this.keys['s'] || this.keys['S'] || this.keys['ArrowDown']) dy = 1;
    if (this.keys['a'] || this.keys['A'] || this.keys['ArrowLeft']) dx = -1;
    if (this.keys['d'] || this.keys['D'] || this.keys['ArrowRight']) dx = 1;
    return { dx, dy };
  },

  // Angle from tank center to mouse (radians)
  getAimAngle(tankX, tankY) {
    return Math.atan2(this.mouseY - tankY, this.mouseX - tankX);
  },

  isFire() {
    return this.mouseDown || this.keys[' '] || this.keys['j'] || this.keys['J'];
  },

  isPause() {
    return this.keys['p'] || this.keys['P'] || this.keys['Escape'];
  },

  // Clear pause key so it doesn't re-trigger immediately
  clearPause() {
    this.keys['p'] = false;
    this.keys['P'] = false;
    this.keys['Escape'] = false;
  }
};
