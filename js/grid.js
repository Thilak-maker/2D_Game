window.CRYO_GRID = (function () {
  "use strict";

  class Grid {
    constructor(config) {
      this.rows = config.rows;
      this.columns = config.columns;
      this.originX = config.originX;
      this.originY = config.originY;
      this.cellSize = config.cellSize;
      this.cells = [];
      this.nodes = [];
      this.hoveredNode = null;
      this.init();
    }

    init() {
      for (let row = 0; row < this.rows; row += 1) {
        for (let col = 0; col < this.columns; col += 1) {
          this.cells.push({
            row,
            col,
            state: "inactive",
            enclosed: false,
            fracture: false
          });
        }
      }

      for (let row = 0; row <= this.rows; row += 1) {
        for (let col = 0; col <= this.columns; col += 1) {
          this.nodes.push({
            row,
            col,
            x: this.originX + col * this.cellSize,
            y: this.originY + row * this.cellSize
          });
        }
      }
    }

    getCell(col, row) {
      if (col < 0 || col >= this.columns || row < 0 || row >= this.rows) return null;
      return this.cells[row * this.columns + col];
    }

    getNode(col, row) {
      if (col < 0 || col > this.columns || row < 0 || row > this.rows) return null;
      return this.nodes[row * (this.columns + 1) + col];
    }

    nodeFromCanvasPoint(x, y, maxDistance) {
      let nearest = null;
      let nearestDistance = maxDistance;
      for (const node of this.nodes) {
        const distance = Math.hypot(node.x - x, node.y - y);
        if (distance < nearestDistance) {
          nearest = node;
          nearestDistance = distance;
        }
      }
      return nearest;
    }

    cellFromCanvasPoint(x, y) {
      if (x < this.originX || y < this.originY) return null;
      const col = Math.floor((x - this.originX) / this.cellSize);
      const row = Math.floor((y - this.originY) / this.cellSize);
      return this.getCell(col, row);
    }

    resetTerritory() {
      for (const cell of this.cells) {
        cell.enclosed = false;
        cell.state = cell.fracture ? "fracture" : "inactive";
      }
    }

    setFractures(fractures) {
      for (const cell of this.cells) {
        cell.fracture = fractures.some((item) => item.col === cell.col && item.row === cell.row);
        cell.state = cell.fracture ? "fracture" : "inactive";
      }
    }

    draw(context, elapsed, selectedNode, path, hoveredCell) {
      context.save();

      context.fillStyle = "rgba(3, 14, 23, 0.88)";
      context.fillRect(this.originX - 18, this.originY - 18,
        this.columns * this.cellSize + 36, this.rows * this.cellSize + 36);

      context.font = "10px Segoe UI, Arial, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "bottom";
      context.fillStyle = "rgba(151, 221, 234, 0.72)";
      for (let col = 0; col < this.columns; col += 1) {
        context.fillText(String(col + 1).padStart(2, "0"),
          this.originX + (col + 0.5) * this.cellSize, this.originY - 21);
      }

      context.textAlign = "right";
      context.textBaseline = "middle";
      for (let row = 0; row < this.rows; row += 1) {
        context.fillText(String.fromCharCode(65 + row),
          this.originX - 23, this.originY + (row + 0.5) * this.cellSize);
      }

      for (const cell of this.cells) {
        const x = this.originX + cell.col * this.cellSize;
        const y = this.originY + cell.row * this.cellSize;
        context.fillStyle = cell.enclosed ? "rgba(95, 205, 220, 0.24)" : "rgba(12, 38, 50, 0.58)";
        context.fillRect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2);

        if (hoveredCell === cell && !cell.fracture) {
          context.fillStyle = "rgba(98, 231, 255, 0.13)";
          context.fillRect(x + 2, y + 2, this.cellSize - 4, this.cellSize - 4);
        }

        context.strokeStyle = "rgba(132, 219, 235, 0.16)";
        context.lineWidth = 1;
        context.strokeRect(x, y, this.cellSize, this.cellSize);

        if (cell.fracture) {
          this.drawFracture(context, x, y);
        }
        if (cell.enclosed) {
          const shimmer = 0.03 + 0.025 * Math.sin(elapsed * 2 + cell.col);
          context.fillStyle = "rgba(176, 246, 255," + shimmer + ")";
          context.fillRect(x + 5, y + 5, this.cellSize - 10, this.cellSize - 10);
        }
      }

      for (const node of this.nodes) {
        context.fillStyle = "rgba(157, 224, 236, 0.38)";
        context.beginPath();
        context.arc(node.x, node.y, 2.5, 0, Math.PI * 2);
        context.fill();
      }

      if (selectedNode) {
        context.strokeStyle = "#dffaff";
        context.lineWidth = 2;
        context.beginPath();
        context.arc(selectedNode.x, selectedNode.y, 10, 0, Math.PI * 2);
        context.stroke();
      }

      if (path.length > 0) {
        const pulse = 4.5 + 1.5 * Math.sin(elapsed * 5);
        const closed = path.length > 2 &&
          path[0].col === path[path.length - 1].col &&
          path[0].row === path[path.length - 1].row;
        context.strokeStyle = closed ? "#dffaff" : "#62e7ff";
        context.lineWidth = pulse;
        context.lineJoin = "round";
        context.shadowBlur = 14;
        context.shadowColor = "#62e7ff";
        context.beginPath();
        context.moveTo(path[0].x, path[0].y);
        for (let i = 1; i < path.length; i += 1) context.lineTo(path[i].x, path[i].y);
        context.stroke();
        if (closed) {
          context.fillStyle = "#dffaff";
          context.beginPath();
          context.arc(path[0].x, path[0].y, 6, 0, Math.PI * 2);
          context.fill();
        }
        context.shadowBlur = 0;
      }

      context.restore();
    }

    drawFracture(context, x, y) {
      context.save();
      context.strokeStyle = "rgba(241, 198, 109, 0.42)";
      context.lineWidth = 1;
      context.setLineDash([4, 4]);
      context.strokeRect(x + 3, y + 3, this.cellSize - 6, this.cellSize - 6);
      context.setLineDash([]);
      context.strokeStyle = "rgba(241, 198, 109, 0.78)";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x + 12, y + 58);
      context.lineTo(x + 27, y + 38);
      context.lineTo(x + 21, y + 25);
      context.lineTo(x + 47, y + 14);
      context.moveTo(x + 27, y + 38);
      context.lineTo(x + 54, y + 45);
      context.stroke();
      context.restore();
    }
  }

  return { Grid };
})();
