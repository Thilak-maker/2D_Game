(function () {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const context = canvas.getContext("2d");
  const ui = {
    menu: document.getElementById("main-menu"),
    hud: document.getElementById("hud"),
    start: document.getElementById("start-button"),
    sound: document.getElementById("sound-button"),
    levelButton: document.getElementById("level-button"),
    instructions: document.getElementById("instructions-button"),
    settings: document.getElementById("settings-button"),
    menuButton: document.getElementById("menu-button"),
    modal: document.getElementById("modal"),
    modalTitle: document.getElementById("modal-title"),
    modalContent: document.getElementById("modal-content"),
    modalClose: document.getElementById("modal-close"),
    message: document.getElementById("game-message"),
    area: document.getElementById("hud-area"),
    target: document.getElementById("hud-target"),
    level: document.getElementById("hud-level"),
    emp: document.getElementById("hud-emp"),
    switchName: document.getElementById("hud-switch"),
    progress: document.getElementById("hud-progress")
  };

  const state = {
    phase: "loading",
    running: false,
    menuVisible: true,
    elapsed: 0,
    lastTimestamp: 0,
    soundEnabled: true,
    level: 1,
    currentArea: 0,
    targetArea: CRYO_CONFIG.grid.targetArea,
    empRemaining: 0,
    lockedSwitch: null
  };

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / CRYO_CONFIG.canvasWidth, rect.height / CRYO_CONFIG.canvasHeight);
    const displayWidth = CRYO_CONFIG.canvasWidth * scale;
    const displayHeight = CRYO_CONFIG.canvasHeight * scale;
    canvas.style.width = displayWidth + "px";
    canvas.style.height = displayHeight + "px";
  }

  function showModal(title, content) {
    ui.modalTitle.textContent = title;
    ui.modalContent.innerHTML = content;
    ui.modal.hidden = false;
  }

  function showMessage(text, duration = 1800) {
    ui.message.textContent = text;
    ui.message.classList.add("visible");
    window.clearTimeout(showMessage.timeout);
    showMessage.timeout = window.setTimeout(() => ui.message.classList.remove("visible"), duration);
  }

  function startGame() {
    state.phase = "playing";
    state.running = true;
    state.menuVisible = false;
    ui.menu.hidden = true;
    ui.hud.classList.add("visible");
    showMessage("PLANIMETER LINK ESTABLISHED");
  }

  function returnToMenu() {
    state.phase = "menu";
    state.running = false;
    state.menuVisible = true;
    ui.menu.hidden = false;
    ui.hud.classList.remove("visible");
  }

  function update(deltaSeconds) {
    state.elapsed += deltaSeconds;
    CRYO_ENVIRONMENT.update(deltaSeconds, canvas.width, canvas.height);
    if (state.empRemaining > 0) {
      state.empRemaining = Math.max(0, state.empRemaining - deltaSeconds);
      ui.emp.textContent = "LOCKED " + state.empRemaining.toFixed(1) + "s";
      ui.emp.className = "status-active";
    } else {
      ui.emp.textContent = "READY";
      ui.emp.className = "status-ready";
    }
  }

  function drawBackgroundPlaceholder() {
    CRYO_ENVIRONMENT.drawStorageFrame(context, canvas.width, canvas.height, state.elapsed);
    CRYO_ENVIRONMENT.drawParticles(context);
  }

  function render() {
    drawBackgroundPlaceholder();
  }

  function frame(timestamp) {
    if (!state.lastTimestamp) state.lastTimestamp = timestamp;
    const deltaSeconds = Math.min((timestamp - state.lastTimestamp) / 1000, CRYO_CONFIG.maxDeltaSeconds);
    state.lastTimestamp = timestamp;
    update(deltaSeconds);
    render();
    window.requestAnimationFrame(frame);
  }

  function updateHud() {
    ui.area.textContent = String(state.currentArea);
    ui.target.textContent = String(state.targetArea);
    ui.level.textContent = String(state.level).padStart(2, "0");
    ui.progress.style.width = state.targetArea ? Math.min(100, state.currentArea / state.targetArea * 100) + "%" : "0%";
  }

  ui.start.addEventListener("click", startGame);
  ui.menuButton.addEventListener("click", returnToMenu);
  ui.sound.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    ui.sound.textContent = "SOUND: " + (state.soundEnabled ? "ON" : "OFF");
  });
  ui.instructions.addEventListener("click", () => showModal("INSTRUCTIONS", "<p>Select boundary wheels and trace adjacent grid nodes. Close the boundary and enclose exactly <strong>24 cells</strong> while avoiding fracture obstacles.</p><p>Use mouse selection or the keyboard controls shown below.</p>"));
  ui.settings.addEventListener("click", () => showModal("SETTINGS", "<p>Use the sound control in the top-right corner. The interface scales automatically for responsive Windows and browser displays.</p>"));
  ui.levelButton.addEventListener("click", () => showModal("LEVEL SELECT", "<p>Level 01 — Cryogenic Vault<br><strong>Target area: 24 cells</strong></p>"));
  ui.modalClose.addEventListener("click", () => { ui.modal.hidden = true; });
  ui.modal.addEventListener("click", (event) => { if (event.target === ui.modal) ui.modal.hidden = true; });
  window.addEventListener("resize", resizeCanvas);

  ui.target.textContent = String(state.targetArea);
  state.phase = "menu";
  CRYO_ENVIRONMENT.init(canvas.width, canvas.height);
  resizeCanvas();
  updateHud();
  window.requestAnimationFrame(frame);
})();
