// PS3 Fat XMB Silk Ribbon Wave & Particle Engine
const THEMES = [
  {
    name: 'PS3 Midnight',
    bgTop: '#060913',
    bgBottom: '#102447',
    ribbon1: 'rgba(95, 175, 255, 0.22)',
    ribbon2: 'rgba(165, 220, 255, 0.14)',
    ribbon3: 'rgba(55, 130, 240, 0.18)',
    glow: 'rgba(110, 190, 255, 0.55)'
  },
  {
    name: 'Classic XMB Blue',
    bgTop: '#041229',
    bgBottom: '#0c3b7a',
    ribbon1: 'rgba(80, 200, 255, 0.26)',
    ribbon2: 'rgba(200, 240, 255, 0.16)',
    ribbon3: 'rgba(40, 150, 255, 0.2)',
    glow: 'rgba(80, 205, 255, 0.6)'
  },
  {
    name: 'Emerald Wave',
    bgTop: '#041612',
    bgBottom: '#0a4638',
    ribbon1: 'rgba(65, 235, 180, 0.22)',
    ribbon2: 'rgba(190, 255, 230, 0.14)',
    ribbon3: 'rgba(30, 180, 135, 0.18)',
    glow: 'rgba(65, 235, 180, 0.5)'
  },
  {
    name: 'Crimson Velvet',
    bgTop: '#16050a',
    bgBottom: '#4a0e22',
    ribbon1: 'rgba(255, 105, 145, 0.22)',
    ribbon2: 'rgba(255, 200, 215, 0.13)',
    ribbon3: 'rgba(215, 55, 100, 0.18)',
    glow: 'rgba(255, 110, 150, 0.5)'
  },
  {
    name: 'Gold Anniversary',
    bgTop: '#141005',
    bgBottom: '#45350c',
    ribbon1: 'rgba(255, 210, 95, 0.22)',
    ribbon2: 'rgba(255, 245, 200, 0.14)',
    ribbon3: 'rgba(215, 165, 45, 0.18)',
    glow: 'rgba(255, 210, 95, 0.5)'
  }
];

export class XmbWaveEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.themeIndex = 0;
    this.time = 0;
    this.particles = [];
    this.resize();
    this.initParticles();
    window.addEventListener('resize', () => this.resize());
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  get currentTheme() {
    return THEMES[this.themeIndex];
  }

  nextTheme() {
    this.themeIndex = (this.themeIndex + 1) % THEMES.length;
    document.documentElement.style.setProperty('--accent-glow', this.currentTheme.glow);
    return this.currentTheme.name;
  }

  resize() {
    this.width = this.canvas.width = window.innerWidth;
    this.height = this.canvas.height = window.innerHeight;
  }

  initParticles() {
    this.particles = Array.from({ length: 42 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.8 + 0.5,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -Math.random() * 0.25 - 0.05,
      alpha: Math.random() * 0.55 + 0.15
    }));
  }

  drawRibbon(offsetPhase, amplitude, frequency, yCenterRatio, color, thickness) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const baseY = h * yCenterRatio;

    ctx.beginPath();
    ctx.moveTo(0, h);

    for (let x = 0; x <= w; x += 14) {
      const wave1 = Math.sin(x * frequency + this.time + offsetPhase) * amplitude;
      const wave2 = Math.cos(x * (frequency * 0.55) - this.time * 0.7 + offsetPhase) * (amplitude * 0.45);
      ctx.lineTo(x, baseY + wave1 + wave2);
    }

    for (let x = w; x >= 0; x -= 14) {
      const wave1 = Math.sin(x * frequency + this.time + offsetPhase + 0.35) * amplitude;
      const wave2 = Math.cos(x * (frequency * 0.55) - this.time * 0.7 + offsetPhase) * (amplitude * 0.45);
      ctx.lineTo(x, baseY + wave1 + wave2 + thickness);
    }

    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  drawParticles() {
    const ctx = this.ctx;
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;

      if (p.y < -10) {
        p.y = this.height + 10;
        p.x = Math.random() * this.width;
      }
      if (p.x < -10) p.x = this.width + 10;
      if (p.x > this.width + 10) p.x = -10;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
      ctx.fill();
    }
  }

  animate() {
    this.time += 0.0085;
    const theme = this.currentTheme;

    const grad = this.ctx.createLinearGradient(0, 0, this.width * 0.4, this.height);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(1, theme.bgBottom);
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, this.width, this.height);

    // Three layered silk ribbons inspired by PS3 Fat XMB
    this.drawRibbon(0.0, 56, 0.0021, 0.52, theme.ribbon1, 95);
    this.drawRibbon(1.9, 44, 0.0027, 0.56, theme.ribbon2, 65);
    this.drawRibbon(3.6, 68, 0.0016, 0.48, theme.ribbon3, 120);

    this.drawParticles();

    requestAnimationFrame(this.animate);
  }
}
