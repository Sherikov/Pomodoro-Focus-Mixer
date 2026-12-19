const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const random = (min, max) => min + Math.random() * (max - min);

function mixHex(from, to, amount) {
  const t = clamp(amount);
  const start = from.match(/[\da-f]{2}/gi).map((part) => parseInt(part, 16));
  const end = to.match(/[\da-f]{2}/gi).map((part) => parseInt(part, 16));
  return `#${start.map((value, index) => Math.round(value + (end[index] - value) * t).toString(16).padStart(2, "0")).join("")}`;
}

function getSkyColors({ rain, beach, river, forest, fire, keyboard }) {
  let top = "#F7F3EB";
  let middle = "#F3EDE1";
  let bottom = "#EBE3D4";

  if (forest > 0) {
    top = mixHex(top, "#E8F0DF", forest * 0.85);
    middle = mixHex(middle, "#DCE8D0", forest * 0.85);
    bottom = mixHex(bottom, "#CFDDC0", forest * 0.85);
  }
  if (keyboard > 0) {
    top = mixHex(top, "#F6EFE0", keyboard * 0.7);
    middle = mixHex(middle, "#EFE4CD", keyboard * 0.75);
    bottom = mixHex(bottom, "#E5D5B7", keyboard * 0.75);
  }
  if (fire > 0) {
    top = mixHex(top, "#F5E4D3", fire * 0.65);
    middle = mixHex(middle, "#EED0B5", fire * 0.8);
    bottom = mixHex(bottom, "#E2B088", fire * 0.92);
  }
  if (beach > 0) {
    top = mixHex(top, "#F3E8D7", beach * 0.35);
    middle = mixHex(middle, "#C8D9D9", beach * 0.5);
    bottom = mixHex(bottom, "#91B5BA", beach * 0.58);
  }
  if (river > 0) {
    top = mixHex(top, "#E2EBDD", river * 0.3);
    middle = mixHex(middle, "#BCD0C5", river * 0.42);
    bottom = mixHex(bottom, "#829F91", river * 0.48);
  }

  if (rain > 0 && rain <= 0.38) {
    const amount = (rain / 0.38) * 0.9;
    top = mixHex(top, "#D5DEE3", amount);
    middle = mixHex(middle, "#C8D3DA", amount);
    bottom = mixHex(bottom, "#BCC9D1", amount * 0.94);
  } else if (rain <= 0.72 && rain > 0.38) {
    const amount = (rain - 0.38) / 0.34;
    top = mixHex("#D5DEE3", "#6E808D", amount);
    middle = mixHex("#C8D3DA", "#5F717E", amount);
    bottom = mixHex("#BCC9D1", fire > 0 ? mixHex("#566774", "#8C6754", fire * 0.6) : "#566774", amount);
  } else if (rain > 0.72) {
    const amount = (rain - 0.72) / 0.28;
    top = mixHex("#6E808D", "#26333D", amount);
    middle = mixHex("#5F717E", "#1F2B34", amount);
    bottom = mixHex("#566774", fire > 0 ? mixHex("#1B252E", "#593A2B", fire * 0.65) : "#1B252E", amount);
  }

  return { top, middle, bottom };
}

export class WeatherEffects {
  constructor() {
    this.canvas = document.querySelector(".weather-canvas");
    this.context = this.canvas.getContext("2d");
    this.app = document.querySelector(".app-container");
    this.sounds = { rain: 0, beach: 0, river: 0, forest: 0, fire: 0, keyboard: 0, thunder: 0 };
    this.rain = [];
    this.splashes = [];
    this.leaves = [];
    this.embers = [];
    this.keyPresses = [];
    this.riverGlints = [];
    this.riverRipples = [];
    this.lightningAlpha = 0;
    this.nextKeypressAt = 0;
    this.nextRiverRippleAt = 0;
    this.animationFrame = 0;
    this.width = 0;
    this.height = 0;
    this.pixelRatio = 1;
    this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    this.resize = this.resize.bind(this);
    this.draw = this.draw.bind(this);
    window.addEventListener("resize", this.resize);
    this.resize();
  }

  resize() {
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * this.pixelRatio);
    this.canvas.height = Math.round(this.height * this.pixelRatio);
    this.context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    this.rain = [];
    this.leaves = [];
    this.embers = [];
    this.riverGlints = [];
    if (this.hasActiveEffects()) this.start();
  }

  hasActiveEffects() {
    if (this.reducedMotionQuery.matches) return false;
    return Object.values(this.sounds).some((volume) => volume > 0) || this.keyPresses.length > 0;
  }

  update(sounds) {
    this.sounds = {
      rain: clamp(sounds.rain),
      beach: clamp(sounds.beach),
      river: clamp(sounds.river),
      forest: clamp(sounds.forest),
      fire: clamp(sounds.fire),
      keyboard: clamp(sounds.keyboard),
      thunder: clamp(sounds.thunder),
    };

    const colors = getSkyColors(this.sounds);
    const strongestVolume = Math.max(...Object.values(this.sounds));
    document.body.style.setProperty("--atmosphere-top", colors.top);
    document.body.style.setProperty("--atmosphere-mid", colors.middle);
    document.body.style.setProperty("--atmosphere-bottom", colors.bottom);
    this.app.style.setProperty("--app-bg-alpha", (1 - strongestVolume * 0.45).toFixed(2)); // changing opacity of app-container when volume > 45

    if (!this.hasActiveEffects()) {
      this.stop();
      return;
    }
    this.start();
  }

  start() {
    if (!this.animationFrame) {
      this.nextKeypressAt = performance.now() + 400;
      this.animationFrame = requestAnimationFrame(this.draw);
    }
  }

  stop() {
    if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
    this.animationFrame = 0;
    this.rain = [];
    this.splashes = [];
    this.leaves = [];
    this.embers = [];
    this.keyPresses = [];
    this.riverGlints = [];
    this.riverRipples = [];
    this.lightningAlpha = 0;
    this.context.clearRect(0, 0, this.width, this.height);
  }

  createRainDrop(randomY = true) {
    const volume = this.sounds.rain;
    return {
      x: random(-40, this.width + 80),
      y: randomY ? random(0, this.height) : -25,
      length: 12 + Math.random() * 16 + volume * 12,
      speed: 8 + Math.random() * 6 + volume * 9,
      width: 1.1 + volume * 0.45,
      opacity: (0.2 + Math.random() * 0.3) * (0.45 + volume * 0.55),
    };
  }

  spawnKeyRipple(now) {
    const labels = ["A", "S", "D", "F", "K", "O", "Tab", "Esc", "Space", "Shift", "{ }", "?", "?", "R"];
    const label = labels[Math.floor(Math.random() * labels.length)];
    const volume = this.sounds.keyboard;
    const scale = 0.88 + volume * 0.34;
    const waves = [0, 1, 2].map((index) => ({
      delay: index * 0.11,
      radius: 14 * scale,
      maxRadius: (58 + Math.random() * 34) * (0.75 + volume * 0.65) * (1 - index * 0.16),
      speed: (1.65 - index * 0.22) * (0.85 + volume * 0.4),
      alpha: (0.62 - index * 0.15) * (0.55 + volume * 0.45),
    }));
    const sparks = Array.from({ length: 6 }, (_, index) => ({
      angle: (index * Math.PI) / 3 + (Math.random() - 0.5) * 0.35,
      distance: 18 * scale,
      speed: 0.9 + Math.random() * 0.7 + volume * 0.6,
      alpha: 0.55 * (0.5 + volume * 0.5),
    }));

    this.keyPresses.push({
      x: random(46, Math.max(126, this.width - 46)),
      y: random(64, Math.max(184, this.height - 64)),
      label,
      wide: label === "Space" ? 2.1 : label === "Shift" ? 1.5 : label.length > 2 ? 1.3 : 1,
      scale,
      age: 0,
      maxAge: 1.35 + volume * 0.35,
      waves,
      sparks,
      lastTime: now,
    });
    if (this.keyPresses.length > 18) this.keyPresses.shift();
  }

  draw(now) {
    this.animationFrame = 0;
    const ctx = this.context;
    const { width, height } = this;
    const dt = Math.min(2, (now - (this.lastFrame || now)) / 16.67);
    this.lastFrame = now;
    const time = now / 1000;
    const { rain: rainVol, beach: beachVol, river: riverVol, forest: forestVol, fire: fireVol, keyboard: kbVol, thunder } = this.sounds;
    const isStormDark = rainVol >= 0.56;
    ctx.clearRect(0, 0, width, height);

    if (beachVol > 0) this.drawBeachWaves(time, dt, beachVol);
    if (riverVol > 0) this.drawRiverFlow(now, time, dt, riverVol);
    else { this.riverGlints = []; this.riverRipples = []; }

    // Forest canopy light, muted by heavy rain.
    if (forestVol > 0 && rainVol < 0.65) {
      const intensity = forestVol * (1 - rainVol) * 0.22;
      const glow = ctx.createRadialGradient(width * 0.85, 0, 10, width * 0.85, 0, width * 0.9);
      glow.addColorStop(0, `rgba(255, 244, 214, ${intensity * 1.4})`);
      glow.addColorStop(0.5, `rgba(222, 238, 201, ${intensity * 0.7})`);
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }

    // Keyboard sound adds a warm desk-lamp pool of light.
    if (kbVol > 0) {
      const lamp = ctx.createRadialGradient(width * 0.5, height * 0.34, 15, width * 0.5, height * 0.34, width * 0.65);
      lamp.addColorStop(0, `rgba(246, 206, 130, ${kbVol * (isStormDark ? 0.16 : 0.22)})`);
      lamp.addColorStop(1, "rgba(246, 206, 130, 0)");
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, width, height);
      if (now >= this.nextKeypressAt) {
        this.spawnKeyRipple(now);
        this.nextKeypressAt = now + random(420, 1050) / (0.7 + kbVol * 0.6);
      }
    }

    // Storm cloud wash and sheet lightning.
    if (rainVol > 0 || thunder > 0) {
      if (rainVol > 0) {
        const clouds = ctx.createLinearGradient(0, 0, 0, height * 0.42);
        clouds.addColorStop(0, `rgba(28, 39, 48, ${Math.min(0.65, rainVol * 0.58)})`);
        clouds.addColorStop(1, "rgba(28, 39, 48, 0)");
        ctx.fillStyle = clouds;
        ctx.fillRect(0, 0, width, height * 0.42);
      }

      const canLightning = thunder > 0 || rainVol >= 0.8;
      const lightningChance = thunder > 0 ? 0.0045 + thunder * 0.006 : 0.0045;
      if (canLightning && Math.random() < lightningChance) this.lightningAlpha = 0.28 * Math.max(rainVol, thunder);
      if (this.lightningAlpha > 0.005) {
        const flash = ctx.createLinearGradient(0, 0, 0, height * 0.65);
        flash.addColorStop(0, `rgba(225, 240, 255, ${this.lightningAlpha})`);
        flash.addColorStop(1, "rgba(225, 240, 255, 0)");
        ctx.fillStyle = flash;
        ctx.fillRect(0, 0, width, height);
        this.lightningAlpha *= 0.86;
      }
    } else {
      this.lightningAlpha = 0;
    }

    if (rainVol > 0) {
      const targetRain = Math.floor(22 + Math.pow(rainVol, 1.3) * 95);
      while (this.rain.length < targetRain) this.rain.push(this.createRainDrop());
      this.rain.length = targetRain;
      const windSlant = 1.6 + rainVol * 3.2;
      ctx.strokeStyle = isStormDark ? "#B8D8EE" : "#4A738C";
      ctx.lineCap = "round";
      this.rain.forEach((drop) => {
        ctx.globalAlpha = drop.opacity;
        ctx.lineWidth = drop.width;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - windSlant, drop.y + drop.length);
        ctx.stroke();
        ctx.globalAlpha = drop.opacity * 0.72;
        ctx.fillStyle = isStormDark ? "#D8ECFA" : "#AFC9D9";
        ctx.beginPath();
        ctx.ellipse(drop.x, drop.y, drop.width * 0.72, drop.width * 1.5, -0.18, 0, Math.PI * 2);
        ctx.fill();

        drop.x -= windSlant * 0.55 * dt;
        drop.y += drop.speed * dt;
        if (drop.y > height + 24) {
          if (Math.random() < 0.4) this.splashes.push({ x: drop.x, y: height - 4, radius: 1, maxRadius: 6 + Math.random() * 10 * rainVol, alpha: drop.opacity });
          Object.assign(drop, this.createRainDrop(false));
        }
      });

      this.splashes = this.splashes.filter((splash) => splash.alpha > 0.02 && splash.radius < splash.maxRadius);
      this.splashes.forEach((splash) => {
        ctx.globalAlpha = splash.alpha;
        ctx.lineWidth = 1;
        ctx.strokeStyle = isStormDark ? "#B8D8EE" : "#4A738C";
        ctx.beginPath();
        ctx.ellipse(splash.x, splash.y, splash.radius * 1.9, splash.radius * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
        splash.radius += 0.5 * dt;
        splash.alpha *= Math.pow(0.9, dt);
      });
    } else {
      this.rain = [];
      this.splashes = [];
    }

    // Wind carries leaves across the screen.
    if (forestVol > 0) {
      const targetLeaves = Math.floor(10 + forestVol * 22);
      while (this.leaves.length < targetLeaves) {
        this.leaves.push({
          x: Math.random() * width,
          y: Math.random() * height,
          size: 4.5 + Math.random() * 5.5,
          speedX: 0.5 + Math.random() * 1.3 + forestVol * 1.8,
          speedY: 0.25 + Math.random() * 0.55,
          angle: Math.random() * Math.PI * 2,
          spinSpeed: (Math.random() - 0.5) * 0.035,
          sway: Math.random() * 100,
          opacity: (0.28 + Math.random() * 0.35) * (0.4 + forestVol * 0.6),
          color: Math.random() > 0.45 ? "#52825D" : "#84A665",
        });
      }
      this.leaves.length = targetLeaves;
      this.leaves.forEach((leaf) => {
        leaf.x += (leaf.speedX + Math.sin(time * 1.3 + leaf.sway) * 0.55) * dt;
        leaf.y += (leaf.speedY + Math.cos(time * 1.5 + leaf.sway) * 0.35) * dt;
        leaf.angle += leaf.spinSpeed * dt;
        if (leaf.x > width + 20) leaf.x = -20;
        if (leaf.y > height + 20) leaf.y = -20;
        ctx.save();
        ctx.translate(leaf.x, leaf.y);
        ctx.rotate(leaf.angle);
        ctx.globalAlpha = leaf.opacity;
        ctx.fillStyle = isStormDark ? "#89BA96" : leaf.color;
        ctx.beginPath();
        ctx.moveTo(0, -leaf.size);
        ctx.quadraticCurveTo(leaf.size, 0, 0, leaf.size);
        ctx.quadraticCurveTo(-leaf.size, 0, 0, -leaf.size);
        ctx.fill();
        ctx.restore();
      });
    } else this.leaves = [];

    // Fire glows below the scene and sends up floating embers.
    if (fireVol > 0) {
      const pulse = 0.88 + 0.12 * Math.sin(time * 3.4);
      const alpha = fireVol * 0.36 * pulse;
      const hearth = ctx.createRadialGradient(width * 0.5, height * 1.05, 20, width * 0.5, height, height * 0.65);
      hearth.addColorStop(0, `rgba(232, 108, 52, ${alpha})`);
      hearth.addColorStop(0.55, `rgba(242, 165, 85, ${alpha * 0.45})`);
      hearth.addColorStop(1, "rgba(242, 165, 85, 0)");
      ctx.fillStyle = hearth;
      ctx.fillRect(0, 0, width, height);

      const targetEmbers = Math.floor(14 + fireVol * 28);
      while (this.embers.length < targetEmbers) {
        this.embers.push({ x: Math.random() * width, y: height + Math.random() * 40, radius: 1.5 + Math.random() * 2.6, speed: 0.65 + Math.random() * 1.35 + fireVol * 1.1, drift: Math.random() * 100, alpha: (0.35 + Math.random() * 0.45) * (0.4 + fireVol * 0.6), color: Math.random() > 0.4 ? "#D95B2B" : "#E89238" });
      }
      this.embers.length = targetEmbers;
      this.embers.forEach((ember) => {
        ember.y -= ember.speed * dt;
        ember.x += Math.sin(time * 2.1 + ember.drift) * 0.5 * dt;
        if (ember.y < -10) { ember.y = height + 10; ember.x = Math.random() * width; }
        ctx.save();
        ctx.globalAlpha = ember.alpha * (0.65 + 0.35 * Math.sin(time * 5 + ember.drift));
        ctx.fillStyle = isStormDark ? "#FFA666" : ember.color;
        ctx.shadowColor = "#E06331";
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.arc(ember.x, ember.y, ember.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    } else this.embers = [];

    this.drawKeyRipples(now, dt, isStormDark);
    ctx.globalAlpha = 1;

    if (this.hasActiveEffects()) this.animationFrame = requestAnimationFrame(this.draw);
  }

  drawBeachWaves(time, dt, volume) {
    const ctx = this.context;
    const { width, height } = this;
    const waves = [
      { level: 0.69, amplitude: 11, speed: 0.48, color: "rgba(66, 119, 132, 0.14)" },
      { level: 0.75, amplitude: 15, speed: 0.62, color: "rgba(75, 139, 151, 0.2)" },
      { level: 0.82, amplitude: 19, speed: 0.78, color: "rgba(101, 164, 171, 0.24)" },
      { level: 0.9, amplitude: 12, speed: 0.94, color: "rgba(210, 231, 224, 0.25)" },
    ];

    waves.forEach((wave, index) => {
      const baseY = height * wave.level;
      const amplitude = wave.amplitude * (0.6 + volume * 0.8);
      ctx.globalAlpha = volume;
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width + 12; x += 12) {
        const swell = Math.sin(x * 0.006 + time * wave.speed + index * 1.7) * amplitude;
        const ripple = Math.sin(x * 0.017 - time * (wave.speed * 1.55)) * amplitude * 0.28;
        ctx.lineTo(x, baseY + swell + ripple);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = wave.color;
      ctx.fill();

      ctx.beginPath();
      for (let x = 0; x <= width + 12; x += 12) {
        const swell = Math.sin(x * 0.006 + time * wave.speed + index * 1.7) * amplitude;
        const ripple = Math.sin(x * 0.017 - time * (wave.speed * 1.55)) * amplitude * 0.28;
        const y = baseY + swell + ripple;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(232, 246, 241, ${0.1 + volume * 0.2})`;
      ctx.lineWidth = 0.7 + volume * 1.1;
      ctx.stroke();
    });

    // Fine foam glints appear as the wave crests move.
    ctx.fillStyle = `rgba(240, 248, 242, ${0.18 + volume * 0.22})`;
    for (let index = 0; index < Math.floor(8 + volume * 18); index++) {
      const drift = (time * (18 + volume * 24) + index * 97) % (width + 40);
      const x = drift - 20;
      const y = height * (0.7 + ((index * 31) % 26) / 100)
        + Math.sin(x * 0.006 + time * 0.65 + index) * (8 + volume * 12);
      ctx.globalAlpha = volume * (0.35 + 0.45 * Math.sin(time * 2 + index * 1.7) ** 2);
      ctx.beginPath();
      ctx.ellipse(x, y, 2 + volume * 2, 0.7 + volume * 0.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawRiverFlow(now, time, dt, volume) {
    const ctx = this.context;
    const { width, height } = this;
    const streamColor = "#5F958C";

    // Narrow, winding current lines give the river a different motion from the broad sea waves.
    for (let band = 0; band < 7; band++) {
      const centerY = height * (0.24 + band * 0.105);
      const phase = band * 1.8;
      ctx.beginPath();
      for (let x = -20; x <= width + 20; x += 18) {
        const curve = Math.sin(x * 0.003 + time * (0.65 + volume * 0.55) + phase) * (8 + volume * 14)
          + Math.sin(x * 0.008 - time * 0.8 + phase) * 3;
        const y = centerY + curve;
        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.globalAlpha = 0.08 + volume * 0.13;
      ctx.strokeStyle = band % 2 ? "#A8CDC0" : streamColor;
      ctx.lineWidth = band % 2 ? 1.5 : 0.8;
      ctx.stroke();
    }

    const targetGlints = Math.floor(14 + volume * 30);
    while (this.riverGlints.length < targetGlints) {
      this.riverGlints.push({ x: Math.random() * width, y: Math.random() * height, size: random(1.2, 3.2), phase: Math.random() * Math.PI * 2, speed: random(0.45, 1.4) + volume });
    }
    this.riverGlints.length = targetGlints;
    this.riverGlints.forEach((glint) => {
      glint.x += glint.speed * dt;
      glint.y += Math.sin(time * 1.1 + glint.phase) * 0.25 * dt;
      if (glint.x > width + 8) { glint.x = -8; glint.y = Math.random() * height; }
      ctx.globalAlpha = (0.16 + volume * 0.32) * (0.35 + 0.65 * Math.sin(time * 2 + glint.phase) ** 2);
      ctx.fillStyle = "#E2F4E9";
      ctx.beginPath();
      ctx.ellipse(glint.x, glint.y, glint.size * 1.8, glint.size * 0.42, -0.08, 0, Math.PI * 2);
      ctx.fill();
    });

    if (now >= this.nextRiverRippleAt) {
      this.riverRipples.push({ x: random(0, width), y: random(0, height), radius: 1, alpha: 0.38 + volume * 0.28 });
      this.nextRiverRippleAt = now + random(650, 1500) / (0.7 + volume * 0.6);
    }
    this.riverRipples = this.riverRipples.filter((ripple) => ripple.radius < 20 && ripple.alpha > 0.015);
    this.riverRipples.forEach((ripple) => {
      ctx.globalAlpha = ripple.alpha;
      ctx.strokeStyle = "#D8EEE2";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(ripple.x, ripple.y, ripple.radius * 1.7, ripple.radius * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ripple.radius += (0.28 + volume * 0.18) * dt;
      ripple.alpha *= Math.pow(0.975, dt);
    });
    ctx.globalAlpha = 1;
  }

  drawKeyRipples(now, dt, isStormDark) {
    const ctx = this.context;
    const stroke = isStormDark ? "#F5C276" : "#B57B35";
    const secondary = isStormDark ? "#FFE0AD" : "#C86D3B";

    for (let index = this.keyPresses.length - 1; index >= 0; index--) {
      const key = this.keyPresses[index];
      const elapsed = Math.max(0, (now - key.lastTime) / 1000);
      key.lastTime = now;
      key.age += elapsed;
      const progress = key.age / key.maxAge;
      if (progress >= 1) { this.keyPresses.splice(index, 1); continue; }
      const fadeIn = Math.min(1, key.age / 0.07);
      const fadeOut = Math.max(0, 1 - Math.pow(Math.max(0, (progress - 0.38) / 0.62), 1.4));
      const alpha = fadeIn * fadeOut;
      const press = key.age < 0.11 ? key.age / 0.11 : key.age < 0.28 ? 1 - (key.age - 0.11) / 0.17 : 0;

      key.waves.forEach((wave, waveIndex) => {
        if (key.age < wave.delay) return;
        wave.radius += wave.speed * dt;
        const life = Math.max(0, 1 - wave.radius / wave.maxRadius);
        const ringAlpha = wave.alpha * life * fadeIn;
        if (ringAlpha <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = ringAlpha;
        ctx.strokeStyle = waveIndex === 0 ? stroke : secondary;
        ctx.lineWidth = (waveIndex === 0 ? 1.85 : 1.15) * (0.7 + 0.3 * life);
        ctx.beginPath();
        ctx.arc(key.x, key.y, wave.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      key.sparks.forEach((spark) => {
        spark.distance += spark.speed * dt;
        spark.alpha *= Math.pow(0.94, dt);
        if (spark.alpha <= 0.02) return;
        ctx.save();
        ctx.globalAlpha = spark.alpha * alpha;
        ctx.fillStyle = stroke;
        ctx.beginPath();
        ctx.arc(key.x + Math.cos(spark.angle) * spark.distance, key.y + Math.sin(spark.angle) * spark.distance, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      const height = 32 * key.scale;
      const width = height * key.wide;
      const bevel = 5.5 * key.scale;
      const topY = key.y - height / 2 + press * bevel * 0.78;
      const radius = 7 * key.scale;
      const topColor = isStormDark ? (press > 0.4 ? "rgba(68,84,98,.96)" : "rgba(52,66,78,.95)") : (press > 0.4 ? "rgba(255,246,228,.98)" : "rgba(255,252,245,.96)");
      ctx.save();
      ctx.globalAlpha = alpha * 0.88;
      ctx.fillStyle = isStormDark ? "rgba(10,15,20,.45)" : "rgba(110,88,60,.16)";
      ctx.beginPath(); ctx.roundRect(key.x - width / 2, key.y - height / 2 + bevel + 2, width, height, radius); ctx.fill();
      ctx.fillStyle = isStormDark ? "rgba(42,54,64,.92)" : "rgba(224,211,191,.94)";
      ctx.strokeStyle = stroke; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(key.x - width / 2, key.y - height / 2 + bevel, width, height, radius); ctx.fill(); ctx.stroke();
      ctx.fillStyle = topColor; ctx.strokeStyle = press > 0.4 ? secondary : stroke; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.roundRect(key.x - width / 2, topY, width, height, radius); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isStormDark ? "#FFE2B3" : "#5C4328";
      ctx.font = `600 ${Math.round((key.label.length > 2 ? 10 : 12.5) * key.scale)}px monospace`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(key.label, key.x, topY + height / 2 + 0.5);
      ctx.restore();
    }
  }
}
