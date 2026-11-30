window.CRYO_CONFIG = Object.freeze({
  canvasWidth: 1280,
  canvasHeight: 720,
  targetFps: 60,
  maxDeltaSeconds: 0.05,
  grid: {
    rows: 7,
    columns: 9,
    targetArea: 24,
    originX: 430,
    originY: 120,
    cellSize: 78,
    valves: [
      { id: "V-1", col: 2, row: 1 },
      { id: "V-2", col: 6, row: 1 },
      { id: "V-3", col: 3, row: 5 },
      { id: "V-4", col: 7, row: 5 }
    ],
    wheels: [
      { id: "W-A", col: 0, row: 2 },
      { id: "W-B", col: 9, row: 1 },
      { id: "W-C", col: 4, row: 7 },
      { id: "W-D", col: 9, row: 6 }
    ],
    fractures: [
      { col: 4, row: 2 },
      { col: 5, row: 2 },
      { col: 5, row: 4 }
    ]
  },
  emp: { durationSeconds: 4, lockSeconds: 2.5 },
  colors: {
    navy: "#06111d",
    cyan: "#62e7ff",
    ice: "#d8f7ff",
    amber: "#f1c66d",
    frozen: "#76cbdf"
  }
});
