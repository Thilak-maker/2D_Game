window.CRYO_ENVIRONMENT = (function () {
  "use strict";

  const particles = [];
  let nextParticleId = 0;

  function seededParticle(width, height) {
    return {
      id: nextParticleId++,
      x: Math.random() * width,
      y: Math.random() * height,
      size: 0.5 + Math.random() * 2,
      speed: 5 + Math.random() * 14,
      drift: (Math.random() - 0.5) * 7,
      alpha: 0.15 + Math.random() * 0.45
    };
  }

  function init(width, height) {
    particles.length = 0;
    for (let i = 0; i < 85; i += 1) particles.push(seededParticle(width, height));
  }

  function update(deltaSeconds, width, height) {
    for (const particle of particles) {
      particle.y -= particle.speed * deltaSeconds;
      particle.x += particle.drift * deltaSeconds;
      if (particle.y < -5 || particle.x < -5 || particle.x > width + 5) {
        Object.assign(particle, seededParticle(width, height), {
          y: height + Math.random() * 30
        });
      }
    }
  }

  function drawStorageFrame(context, width, height, elapsed) {
    context.save();
    context.fillStyle = "#020710";
    context.fillRect(0, 0, width, height);

    const glow = context.createRadialGradient(width * 0.72, height * 0.38, 20, width * 0.72, height * 0.38, width * 0.48);
    glow.addColorStop(0, "rgba(77, 174, 197, 0.16)");
    glow.addColorStop(0.55, "rgba(12, 55, 72, 0.09)");
    glow.addColorStop(1, "rgba(2, 7, 16, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    context.strokeStyle = "rgba(110, 195, 211, 0.10)";
    context.lineWidth = 2;
    for (let x = 0; x <= width; x += 80) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x - 90, height);
      context.stroke();
    }

    context.fillStyle = "rgba(8, 25, 36, 0.96)";
    context.fillRect(width * 0.55, 100, width * 0.36, height - 220);
    context.strokeStyle = "rgba(126, 207, 220, 0.18)";
    context.strokeRect(width * 0.55, 100, width * 0.36, height - 220);

    for (let i = 0; i < 5; i += 1) {
      const panelX = width * 0.58 + i * width * 0.063;
      context.fillStyle = i % 2 ? "rgba(35, 82, 97, 0.22)" : "rgba(16, 51, 66, 0.28)";
      context.fillRect(panelX, 126, width * 0.048, height - 272);
      context.fillStyle = "rgba(143, 225, 237, 0.14)";
      context.fillRect(panelX + 8, 145, 3, 110);
    }

    context.fillStyle = "rgba(117, 203, 223, 0.07)";
    context.fillRect(0, height - 126, width, 126);
    context.strokeStyle = "rgba(117, 203, 223, 0.20)";
    context.beginPath();
    context.moveTo(0, height - 126);
    context.lineTo(width, height - 126);
    context.stroke();

    context.save();
    context.lineWidth = 1;
    for (let index = 0; index < 8; index += 1) {
      const x = index * width / 7;
      const drift = Math.sin(elapsed * 0.35 + index) * 5;
      context.strokeStyle = "rgba(151, 231, 244, 0.08)";
      context.beginPath();
      context.moveTo(x, height - 4);
      context.lineTo(x + 24 + drift, height - 34);
      context.lineTo(x + 12 + drift, height - 57);
      context.moveTo(x + 24 + drift, height - 34);
      context.lineTo(x + 43 + drift, height - 46);
      context.moveTo(x + 12 + drift, height - 57);
      context.lineTo(x + 2 + drift, height - 72);
      context.stroke();
    }

    const floorGlow = context.createLinearGradient(0, height - 126, 0, height);
    floorGlow.addColorStop(0, "rgba(91, 196, 218, 0)");
    floorGlow.addColorStop(1, "rgba(91, 196, 218, 0.12)");
    context.fillStyle = floorGlow;
    context.fillRect(0, height - 126, width, 126);
    context.restore();

    const pulse = 0.55 + 0.35 * Math.sin(elapsed * 1.8);
    context.shadowBlur = 24;
    context.shadowColor = "rgba(98, 231, 255, 0.7)";
    context.fillStyle = "rgba(98, 231, 255," + pulse * 0.12 + ")";
    context.fillRect(width * 0.55, 98, width * 0.36, 3);
    context.restore();
  }

  function drawParticles(context) {
    context.save();
    for (const particle of particles) {
      context.globalAlpha = particle.alpha;
      context.fillStyle = "#d8f7ff";
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  return { init, update, drawStorageFrame, drawParticles };
})();
