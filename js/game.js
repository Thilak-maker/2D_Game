(function () {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    const error = document.createElement("p");
    error.className = "fatal-error";
    error.setAttribute("role", "alert");
    error.textContent = "Cryogenic Vault requires a browser with 2D canvas support.";
    canvas.replaceWith(error);
    return;
  }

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
  let modalTrigger = null;

  const grid = new CRYO_GRID.Grid(CRYO_CONFIG.grid);
  grid.setFractures(CRYO_CONFIG.grid.fractures);

  const state = {
    phase: "menu",
    elapsed: 0,
    lastTimestamp: 0,
    soundEnabled: true,
    level: 1,
    currentArea: 0,
    targetArea: CRYO_CONFIG.grid.targetArea,
    empRemaining: 0,
    lockedSwitch: null,
    selectedNode: null,
    hoveredNode: null,
    hoveredCell: null,
    path: [],
    activeValve: null,
    activeWheel: null,
    valveHistory: [],
    lastClickAt: 0,
    completedTerritories: []
  };

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale = Math.min(rect.width / CRYO_CONFIG.canvasWidth, rect.height / CRYO_CONFIG.canvasHeight);
    canvas.style.width = (CRYO_CONFIG.canvasWidth * scale) + "px";
    canvas.style.height = (CRYO_CONFIG.canvasHeight * scale) + "px";
  }

  function showModal(title, content) {
    modalTrigger = document.activeElement;
    ui.modalTitle.textContent = title;
    ui.modalContent.innerHTML = content;
    ui.modal.hidden = false;
    ui.modalClose.focus();
  }

  function closeModal() {
    ui.modal.hidden = true;
    if (modalTrigger && modalTrigger.isConnected) modalTrigger.focus();
    modalTrigger = null;
  }

  function showMessage(text, duration = 1800) {
    ui.message.textContent = text;
    ui.message.classList.add("visible");
    window.clearTimeout(showMessage.timeout);
    showMessage.timeout = window.setTimeout(() => ui.message.classList.remove("visible"), duration);
  }

  function startGame() {
    state.phase = "playing";
    ui.menu.hidden = true;
    ui.hud.classList.add("visible");
    showMessage("PLANIMETER LINK ESTABLISHED");
  }

  function returnToMenu() {
    state.phase = "menu";
    ui.menu.hidden = false;
    ui.hud.classList.remove("visible");
  }

  function resetPuzzle() {
    state.path = [];
    state.selectedNode = null;
    state.activeValve = null;
    state.activeWheel = null;
    state.currentArea = 0;
    state.completedTerritories = [];
    state.valveHistory = [];
    state.empRemaining = 0;
    state.lockedSwitch = null;
    grid.resetTerritory();
    grid.setFractures(CRYO_CONFIG.grid.fractures);
    ui.switchName.textContent = "--";
    updateHud();
    showMessage("BOUNDARY RESET");
  }

  function update(deltaSeconds) {
    state.elapsed += deltaSeconds;
    CRYO_ENVIRONMENT.update(deltaSeconds, canvas.width, canvas.height);
    if (state.empRemaining > 0) {
      state.empRemaining = Math.max(0, state.empRemaining - deltaSeconds);
      ui.emp.textContent = "LOCKED " + state.empRemaining.toFixed(1) + "s";
      ui.emp.className = "status-active";
      if (state.empRemaining === 0) ui.switchName.textContent = "--";
    } else {
      ui.emp.textContent = "READY";
      ui.emp.className = "status-ready";
    }
  }

  function drawValves(context) {
    for (const valve of CRYO_CONFIG.grid.valves) {
      const node = grid.getNode(valve.col, valve.row);
      if (!node) continue;
      context.save();
      context.translate(node.x, node.y);
      context.strokeStyle = state.activeValve === valve.id ? "#dffaff" : "#62e7ff";
      context.fillStyle = "rgba(31, 102, 119, 0.92)";
      context.lineWidth = 3;
      context.beginPath();
      context.arc(0, 0, 17, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.beginPath();
      context.moveTo(-8, 0);
      context.lineTo(8, 0);
      context.moveTo(0, -8);
      context.lineTo(0, 8);
      context.stroke();
      if (state.activeValve === valve.id) {
        const pulseRadius = 25 + Math.sin(state.elapsed * 5) * 3;
        context.strokeStyle = "rgba(98, 231, 255, 0.52)";
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(0, 0, pulseRadius, 0, Math.PI * 2);
        context.stroke();
      }
      context.restore();
    }
  }

  function drawWheels(context) {
    for (const wheel of CRYO_CONFIG.grid.wheels) {
      const node = grid.getNode(wheel.col, wheel.row);
      if (!node) continue;
      context.save();
      context.translate(node.x, node.y);
      const isLocked = state.lockedSwitch === wheel.id && state.empRemaining > 0;
      context.strokeStyle = isLocked ? "#f1c66d" : state.activeWheel === wheel.id ? "#dffaff" : "#62e7ff";
      context.lineWidth = state.activeWheel === wheel.id || isLocked ? 5 : 3;
      context.beginPath();
      context.arc(0, 0, 21, 0, Math.PI * 2);
      context.stroke();
      if (isLocked) {
        context.globalAlpha = 0.55;
        context.beginPath();
        context.arc(0, 0, 27 + Math.sin(state.elapsed * 6) * 2, 0, Math.PI * 2);
        context.stroke();
        context.globalAlpha = 1;
      }
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
        context.beginPath();
        context.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
        context.lineTo(Math.cos(angle) * 18, Math.sin(angle) * 18);
        context.stroke();
      }
      context.restore();
    }
  }

  function render() {
    CRYO_ENVIRONMENT.drawStorageFrame(context, canvas.width, canvas.height, state.elapsed);
    CRYO_ENVIRONMENT.drawParticles(context);
    if (state.phase === "playing") {
      grid.draw(context, state.elapsed, state.hoveredNode, state.path, state.hoveredCell);
      if (state.currentArea === state.targetArea) {
        context.save();
        context.strokeStyle = "rgba(191, 248, 255, 0.75)";
        context.lineWidth = 3;
        context.setLineDash([12, 10]);
        context.lineDashOffset = -state.elapsed * 40;
        context.strokeRect(
          grid.originX - 28,
          grid.originY - 28,
          grid.columns * grid.cellSize + 56,
          grid.rows * grid.cellSize + 56
        );
        context.restore();
      }
      drawValves(context);
      drawWheels(context);
    }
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
    ui.progress.style.width = state.targetArea
      ? Math.min(100, state.currentArea / state.targetArea * 100) + "%"
      : "0%";
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height
    };
  }

  function isAdjacent(a, b) {
    return Math.abs(a.col - b.col) + Math.abs(a.row - b.row) === 1;
  }

  function segmentCrossesFracture(a, b) {
    if (a.row === b.row) {
      const col = Math.min(a.col, b.col);
      const row = a.row;
      for (const fracture of CRYO_CONFIG.grid.fractures) {
        if ((row - 1 === fracture.row || row === fracture.row) && fracture.col === col) return true;
      }
    } else {
      const col = a.col;
      const row = Math.min(a.row, b.row);
      for (const fracture of CRYO_CONFIG.grid.fractures) {
        if ((col - 1 === fracture.col || col === fracture.col) && fracture.row === row) return true;
      }
    }
    return false;
  }

  function selectGridNode(node) {
    if (!node) return false;
    if (isClosedBoundary()) {
      showMessage("BOUNDARY CLOSED — ENTER TO ENCLOSE");
      return false;
    }
    if (state.path.length === 0) {
      state.selectedNode = node;
      state.path.push(node);
      showMessage("TRACING FROM " + node.col + ":" + node.row);
      return true;
    }
    const last = state.path[state.path.length - 1];
    if (!isAdjacent(last, node)) {
      showMessage("INVALID CONNECTION — MOVE ONE NODE");
      return false;
    }
    if (segmentCrossesFracture(last, node)) {
      showMessage("BRITTLE FRACTURE — PATH BLOCKED");
      return false;
    }
    if (state.path.length >= 4 && node.col === state.path[0].col && node.row === state.path[0].row) {
      state.selectedNode = node;
      state.path.push(node);
      showMessage("CLOSED BOUNDARY — ENTER TO ENCLOSE");
      return true;
    }
    if (state.path.some((item) => item.col === node.col && item.row === node.row)) {
      showMessage("DUPLICATE NODE — CONTINUE OR CANCEL");
      return false;
    }
    state.selectedNode = node;
    state.path.push(node);
    return true;
  }

  function cancelPath() {
    state.path = [];
    state.selectedNode = null;
    showMessage("TRACE CANCELLED");
  }

  function isClosedBoundary() {
    if (state.path.length < 5) return false;
    const first = state.path[0];
    const last = state.path[state.path.length - 1];
    return first.col === last.col && first.row === last.row;
  }

  function pointInPolygon(x, y, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].col;
      const yi = polygon[i].row;
      const xj = polygon[j].col;
      const yj = polygon[j].row;
      const intersects = ((yi > y) !== (yj > y)) &&
        (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
      if (intersects) inside = !inside;
    }
    return inside;
  }

  function exactGridArea(polygon) {
    let twiceArea = 0;
    for (let index = 0; index < polygon.length; index += 1) {
      const current = polygon[index];
      const next = polygon[(index + 1) % polygon.length];
      twiceArea += current.col * next.row - next.col * current.row;
    }
    return Math.abs(twiceArea) / 2;
  }

  function confirmBoundary() {
    if (!isClosedBoundary()) {
      showMessage("BOUNDARY INCOMPLETE");
      return;
    }

    const polygon = state.path[state.path.length - 1].col === state.path[0].col &&
      state.path[state.path.length - 1].row === state.path[0].row
      ? state.path.slice(0, -1)
      : state.path;
    const enclosedKeys = [];

    const fractureConflict = grid.cells.some((cell) => {
      if (!cell.fracture) return false;
      return pointInPolygon(cell.col + 0.5, cell.row + 0.5, polygon);
    });
    if (fractureConflict) {
      showMessage("FRACTURE ENCOMPASSMENT — TRACE OUTSIDE CRACKS");
      return;
    }

    for (const cell of grid.cells) {
      if (cell.fracture) continue;
      const centerX = cell.col + 0.5;
      const centerY = cell.row + 0.5;
      if (pointInPolygon(centerX, centerY, polygon)) enclosedKeys.push(cell.col + ":" + cell.row);
    }

    const boundaryArea = exactGridArea(polygon);
    if (!Number.isInteger(boundaryArea) || boundaryArea !== enclosedKeys.length) {
      showMessage("GRID AREA VALIDATION FAILED");
      return;
    }

    const newCells = enclosedKeys
      .map((key) => {
        const [col, row] = key.split(":").map(Number);
        return grid.getCell(col, row);
      })
      .filter((cell) => cell && !cell.enclosed);

    if (newCells.length === 0) {
      showMessage("TERRITORY ALREADY CONTAINED");
      return;
    }

    if (state.currentArea + newCells.length > state.targetArea) {
      showMessage("AREA EXCEEDS TARGET — TRACE A SMALLER TERRITORY");
      return;
    }

    for (const cell of newCells) cell.enclosed = true;
    state.completedTerritories.push(newCells.map((cell) => cell.col + ":" + cell.row));
    state.path = [];
    state.selectedNode = null;
    updateArea(true);
  }

  function updateArea(validateTarget) {
    state.currentArea = grid.cells.filter((cell) => cell.enclosed && !cell.fracture).length;
    updateHud();
    if (validateTarget) {
      if (state.currentArea === state.targetArea) {
        showMessage("TARGET ACHIEVED — EXACT AREA " + state.targetArea);
      } else if (state.currentArea < state.targetArea) {
        showMessage("AREA " + state.currentArea + " / " + state.targetArea + " — ENCLOSE MORE");
      } else {
        showMessage("AREA EXCEEDS TARGET — RESET REQUIRED");
      }
    }
  }

  function selectValve(point) {
    for (const valve of CRYO_CONFIG.grid.valves) {
      const node = grid.getNode(valve.col, valve.row);
      if (node && Math.hypot(node.x - point.x, node.y - point.y) <= 24) {
        if (!selectGridNode(node)) return true;
        if (isClosedBoundary()) return true;
        state.activeValve = valve.id;
        state.valveHistory.push(valve.id);
        ui.switchName.textContent = valve.id;
        showMessage(valve.id + " PLANIMETER ACTIVE");
        return true;
      }
    }
    return false;
  }

  function selectWheel(point) {
    for (const wheel of CRYO_CONFIG.grid.wheels) {
      const node = grid.getNode(wheel.col, wheel.row);
      if (node && Math.hypot(node.x - point.x, node.y - point.y) <= 28) {
        if (state.lockedSwitch === wheel.id && state.empRemaining > 0) {
          showMessage(wheel.id + " LOCKED BY EMP");
          return true;
        }
        if (!selectGridNode(node)) return true;
        state.activeWheel = wheel.id;
        state.lockedSwitch = wheel.id;
        state.empRemaining = CRYO_CONFIG.emp.durationSeconds;
        ui.switchName.textContent = wheel.id;
        showMessage(wheel.id + " WHEEL ENGAGED");
        return true;
      }
    }
    return false;
  }

  canvas.addEventListener("mousemove", (event) => {
    if (state.phase !== "playing") return;
    const point = canvasPoint(event);
    state.hoveredNode = grid.nodeFromCanvasPoint(point.x, point.y, 24);
    state.hoveredCell = grid.cellFromCanvasPoint(point.x, point.y);
  });

  canvas.addEventListener("mouseleave", () => {
    state.hoveredNode = null;
    state.hoveredCell = null;
  });
  canvas.addEventListener("click", (event) => {
    if (state.phase !== "playing") return;
    const now = performance.now();
    if (now - state.lastClickAt < 120) return;
    state.lastClickAt = now;
    const point = canvasPoint(event);
    if (selectWheel(point)) return;
    if (selectValve(point)) return;
    const node = grid.nodeFromCanvasPoint(point.x, point.y, 24);
    selectGridNode(node);
  });

  window.addEventListener("keydown", (event) => {
    if (!ui.modal.hidden) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
      }
      return;
    }
    if (state.phase !== "playing") return;
    const key = event.key.toLowerCase();
    if (event.repeat && ["escape", "r", "enter"].includes(key)) return;
    if (key === "escape") cancelPath();
    if (key === "r") resetPuzzle();
    if (key === "enter") confirmBoundary();
    const movement = {
      w: [0, -1], arrowup: [0, -1],
      a: [-1, 0], arrowleft: [-1, 0],
      s: [0, 1], arrowdown: [0, 1],
      d: [1, 0], arrowright: [1, 0]
    }[key];
    if (movement) {
      event.preventDefault();
      const origin = state.path[state.path.length - 1] ||
        state.selectedNode || state.hoveredNode || grid.getNode(0, 0);
      const next = grid.getNode(origin.col + movement[0], origin.row + movement[1]);
      if (next) {
        if (state.path.length === 0) selectGridNode(origin);
        state.hoveredNode = next;
        selectGridNode(next);
      } else {
        showMessage("GRID EDGE — NO NODE");
      }
    }
  });

  ui.start.addEventListener("click", startGame);
  ui.menuButton.addEventListener("click", returnToMenu);
  ui.sound.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    ui.sound.textContent = "SOUND: " + (state.soundEnabled ? "ON" : "OFF");
  });
  ui.instructions.addEventListener("click", () => showModal("INSTRUCTIONS",
    "<p>Select a boundary wheel or valve, trace adjacent grid nodes, and close the cyan boundary.</p>" +
    "<p>Enclose exactly <strong>24 cells</strong>. Avoid amber fracture cracks. EMP pulses temporarily lock the newest switch.</p>"));
  ui.settings.addEventListener("click", () => showModal("SETTINGS",
    "<p>Mouse: select nodes and wheels.<br>Keyboard: WASD or arrow keys trace adjacent nodes, Enter confirms, Escape cancels, R resets.</p>"));
  ui.levelButton.addEventListener("click", () => showModal("LEVEL SELECT",
    "<p>Level 01 — Cryogenic Vault<br><strong>Target area: 24 cells</strong></p>"));
  ui.modalClose.addEventListener("click", closeModal);
  ui.modal.addEventListener("click", (event) => { if (event.target === ui.modal) closeModal(); });
  window.addEventListener("resize", resizeCanvas);

  CRYO_ENVIRONMENT.init(canvas.width, canvas.height);
  resizeCanvas();
  updateHud();
  window.requestAnimationFrame(frame);
})();
