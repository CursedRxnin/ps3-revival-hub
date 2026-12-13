const PALETTES = [
  {
    name: 'Midnight',
    top: '#060913',
    bottom: '#0e2140',
    wave1: 'rgba(96, 165, 250, 0.20)',
    wave2: 'rgba(186, 230, 253, 0.12)',
    wave3: 'rgba(59, 130, 246, 0.16)',
    glow: 'rgba(96, 165, 250, 0.45)'
  },
  {
    name: 'Classic Blue',
    top: '#041126',
    bottom: '#0b3875',
    wave1: 'rgba(56, 189, 248, 0.24)',
    wave2: 'rgba(224, 242, 254, 0.14)',
    wave3: 'rgba(37, 99, 235, 0.18)',
    glow: 'rgba(56, 189, 248, 0.5)'
  },
  {
    name: 'Emerald',
    top: '#041410',
    bottom: '#083f32',
    wave1: 'rgba(52, 211, 153, 0.20)',
    wave2: 'rgba(209, 250, 229, 0.12)',
    wave3: 'rgba(16, 185, 129, 0.15)',
    glow: 'rgba(52, 211, 153, 0.42)'
  },
  {
    name: 'Crimson',
    top: '#14050a',
    bottom: '#3f0c1d',
    wave1: 'rgba(251, 113, 133, 0.20)',
    wave2: 'rgba(255, 228, 230, 0.11)',
    wave3: 'rgba(225, 29, 72, 0.16)',
    glow: 'rgba(251, 113, 133, 0.42)'
  }
];

export class XmbWaveEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.index = 0;
    this.t = 0;
    this.motes = [];
    this.onResize();
    this.initMotes();
    window.addEventListener('resize', () => this.onResize());
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  get current() {
    return PALETTES[this.index];
  }

  cyclePalette() {
    this.index = (this.index + 1) % PALETTES.length;
    document.documentElement.style.setProperty('--accent-glow', this.current.glow);
    return this.current.name;
  }

  onResize() {
    this.w = this.canvas.width = window.innerWidth;
    this.h = this.canvas.height = window.innerHeight;
  }

  initMotes() {
    this.motes = Array.from({ length: 28 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.5 + 0.5,
      vx: (Math.random() - 0.5) * 0.15,
      vy: -Math.random() * 0.18 - 0.04,
      a: Math.random() * 0.4 + 0.1
    }));
  }

  drawWave(phase, amp, freq, yRatio, color, bandHeight) {
    const { ctx, w, h, t } = this;
    const centerY = h * yRatio;

    ctx.beginPath();
    ctx.moveTo(0, h);

    for (let x = 0; x <= w; x += 16) {
      const y =
        centerY +
        Math.sin(x * freq + t + phase) * amp +
        Math.cos(x * (freq * 0.5) - t * 0.65 + phase) * (amp * 0.4);
      ctx.lineTo(x, y);
    }

    for (let x = w; x >= 0; x -= 16) {
      const y =
        centerY +
        Math.sin(x * freq + t + phase + 0.3) * amp +
        Math.cos(x * (freq * 0.5) - t * 0.65 + phase) * (amp * 0.4) +
        bandHeight;
      ctx.lineTo(x, y);
    }

    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  drawMotes() {
    const { ctx, motes, w, h } = this;
    for (const m of motes) {
      m.x += m.vx;
      m.y += m.vy;
      if (m.y < -10) {
        m.y = h + 10;
        m.x = Math.random() * w;
      }
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${m.a})`;
      ctx.fill();
    }
  }

  loop() {
    this.t += 0.0075;
    const p = this.current;

    const bg = this.ctx.createLinearGradient(0, 0, this.w * 0.35, this.h);
    bg.addColorStop(0, p.top);
    bg.addColorStop(1, p.bottom);
    this.ctx.fillStyle = bg;
    this.ctx.fillRect(0, 0, this.w, this.h);

    this.drawWave(0.0, 52, 0.002, 0.52, p.wave1, 90);
    this.drawWave(1.8, 40, 0.0026, 0.56, p.wave2, 58);
    this.drawWave(3.5, 64, 0.0015, 0.48, p.wave3, 115);

    this.drawMotes();
    requestAnimationFrame(this.loop);
  }
}
