// Calm, slow-drifting PS3 XMB ribbon wave with automatic soft color transitions
const SOFT_PALETTES = [
  {
    top: [5, 8, 18],
    bottom: [12, 28, 56],
    wave1: [76, 138, 214, 0.16],
    wave2: [138, 186, 232, 0.09],
    wave3: [48, 102, 184, 0.13]
  },
  {
    top: [5, 11, 22],
    bottom: [11, 44, 66],
    wave1: [56, 156, 186, 0.15],
    wave2: [126, 204, 214, 0.09],
    wave3: [36, 116, 152, 0.12]
  },
  {
    top: [8, 7, 20],
    bottom: [26, 20, 58],
    wave1: [112, 118, 214, 0.15],
    wave2: [168, 162, 232, 0.09],
    wave3: [76, 82, 174, 0.12]
  },
  {
    top: [6, 14, 18],
    bottom: [12, 42, 46],
    wave1: [64, 168, 154, 0.14],
    wave2: [132, 208, 192, 0.08],
    wave3: [42, 124, 118, 0.11]
  },
  {
    top: [12, 9, 16],
    bottom: [38, 24, 44],
    wave1: [148, 108, 178, 0.14],
    wave2: [196, 164, 214, 0.08],
    wave3: [104, 74, 138, 0.11]
  }
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutSine(t) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function lerpRgb(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t))
  ];
}

function lerpRgba(c1, c2, t) {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  const a = lerp(c1[3], c2[3], t).toFixed(3);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export class XmbWaveEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.t = 0;
    this.colorClock = 0;
    this.cycleDuration = 28; // seconds per smooth color transition
    this.paletteIdx = 0;
    this.motes = [];
    this.lastTimestamp = null;

    this.onResize();
    this.initMotes();
    window.addEventListener('resize', () => this.onResize());
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  onResize() {
    this.w = this.canvas.width = window.innerWidth;
    this.h = this.canvas.height = window.innerHeight;
  }

  initMotes() {
    this.motes = Array.from({ length: 24 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.4 + 0.4,
      vx: (Math.random() - 0.5) * 0.08,
      vy: -Math.random() * 0.09 - 0.02,
      a: Math.random() * 0.28 + 0.08
    }));
  }

  getBlendedPalette() {
    const count = SOFT_PALETTES.length;
    const progress = this.colorClock / this.cycleDuration;
    const idxA = Math.floor(progress) % count;
    const idxB = (idxA + 1) % count;
    const rawFrac = progress - Math.floor(progress);
    const blend = easeInOutSine(rawFrac);

    const a = SOFT_PALETTES[idxA];
    const b = SOFT_PALETTES[idxB];

    return {
      top: lerpRgb(a.top, b.top, blend),
      bottom: lerpRgb(a.bottom, b.bottom, blend),
      wave1: lerpRgba(a.wave1, b.wave1, blend),
      wave2: lerpRgba(a.wave2, b.wave2, blend),
      wave3: lerpRgba(a.wave3, b.wave3, blend)
    };
  }

  drawWave(phase, amp, freq, yRatio, color, bandHeight) {
    const { ctx, w, h, t } = this;
    const centerY = h * yRatio;

    ctx.beginPath();
    ctx.moveTo(0, h);

    for (let x = 0; x <= w; x += 18) {
      const y =
        centerY +
        Math.sin(x * freq + t + phase) * amp +
        Math.cos(x * (freq * 0.48) - t * 0.55 + phase) * (amp * 0.38);
      ctx.lineTo(x, y);
    }

    for (let x = w; x >= 0; x -= 18) {
      const y =
        centerY +
        Math.sin(x * freq + t + phase + 0.32) * amp +
        Math.cos(x * (freq * 0.48) - t * 0.55 + phase) * (amp * 0.38) +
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

  loop(timestamp) {
    if (this.lastTimestamp === null) {
      this.lastTimestamp = timestamp;
    }
    const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.1);
    this.lastTimestamp = timestamp;

    // Slow, calm PS3-like wave drift
    this.t += dt * 0.18;
    this.colorClock += dt;

    const pal = this.getBlendedPalette();
    const bg = this.ctx.createLinearGradient(0, 0, this.w * 0.35, this.h);
    bg.addColorStop(0, `rgb(${pal.top[0]}, ${pal.top[1]}, ${pal.top[2]})`);
    bg.addColorStop(1, `rgb(${pal.bottom[0]}, ${pal.bottom[1]}, ${pal.bottom[2]})`);
    this.ctx.fillStyle = bg;
    this.ctx.fillRect(0, 0, this.w, this.h);

    this.drawWave(0.0, 46, 0.0018, 0.53, pal.wave1, 86);
    this.drawWave(1.9, 34, 0.0023, 0.57, pal.wave2, 54);
    this.drawWave(3.7, 56, 0.0014, 0.49, pal.wave3, 110);

    this.drawMotes();
    requestAnimationFrame(this.loop);
  }
}
