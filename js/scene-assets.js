/**
 * Procedural scene assets for Ambivalence (static draw — animation hooks come later).
 * Coordinates are normalized within each asset's width/height unless noted.
 */
const SceneAssets = (function () {
  const RIVER_MINT = "#c1ffd7";

  const TREE_STYLES = {
    1: { canopy: "#808d65", trunk: "#6d5f3e", kind: "star" },
    2: { canopy: "#a8996b", trunk: "#796f4a", kind: "star" },
    3: { canopy: "#b59372", trunk: "#746f41", kind: "star" },
    4: { fill: "#b8a078", kind: "stump" },
  };

  /** Six-point canopy with slightly concave edges between vertices. */
  function drawStarCanopy(ctx, cx, cy, outerR, fill, concavity) {
    const inset = concavity == null ? 0.42 : concavity;
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      pts.push({ x: cx + Math.cos(a) * outerR, y: cy + Math.sin(a) * outerR });
    }
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < 6; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % 6];
      const mx = (p0.x + p1.x) / 2;
      const my = (p0.y + p1.y) / 2;
      const cpx = cx + (mx - cx) * inset;
      const cpy = cy + (my - cy) * inset;
      ctx.quadraticCurveTo(cpx, cpy, p1.x, p1.y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawDeadStump(ctx, w, h) {
    const style = TREE_STYLES[4];
    const padX = w * 0.28;
    const baseY = h * 0.92;
    const topY = h * 0.22;
    const left = padX;
    const right = w - padX;
    const cx = w / 2;

    ctx.fillStyle = style.fill;
    ctx.beginPath();
    ctx.moveTo(left, baseY);
    ctx.lineTo(right, baseY);
    ctx.lineTo(right, h * 0.52);
    ctx.lineTo(w * 0.72, topY);
    ctx.lineTo(cx + w * 0.04, h * 0.38);
    ctx.lineTo(cx + w * 0.14, topY * 0.85);
    ctx.lineTo(cx - w * 0.02, h * 0.18);
    ctx.lineTo(cx - w * 0.16, h * 0.42);
    ctx.lineTo(w * 0.26, h * 0.48);
    ctx.lineTo(left, h * 0.55);
    ctx.closePath();
    ctx.fill();
  }

  function drawTree(ctx, w, h, state) {
    const s = Math.max(1, Math.min(4, state | 0));
    const style = TREE_STYLES[s];
    if (style.kind === "stump") {
      drawDeadStump(ctx, w, h);
      return;
    }

    const canopyCy = h * 0.38;
    const trunkW = w * 0.22;
    const trunkH = h * 0.38;
    const trunkX = (w - trunkW) / 2;
    const trunkY = h - trunkH;

    ctx.fillStyle = style.trunk;
    ctx.fillRect(trunkX, trunkY, trunkW, trunkH);
    drawStarCanopy(ctx, w / 2, canopyCy, Math.min(w, h) * 0.44, style.canopy, 0.4);
  }

  /**
   * River ribbon variants: state 1 = fullest, 4 = driest (thinner / shorter).
   * Built from a shared S-curve spine with per-state width scales.
   */
  const RIVER_SPINE = [
    { x: 0.0, y: 0.94 },
    { x: 0.18, y: 0.82 },
    { x: 0.32, y: 0.78 },
    { x: 0.48, y: 0.62 },
    { x: 0.62, y: 0.58 },
    { x: 0.78, y: 0.28 },
    { x: 0.94, y: 0.12 },
  ];

  const RIVER_STATE = {
    1: { widthScale: 1, xEnd: 1, yShift: 0, waves: 1 },
    2: { widthScale: 0.78, xEnd: 0.96, yShift: 0.04, waves: 1 },
    3: { widthScale: 0.55, xEnd: 0.88, yShift: 0.08, waves: 0.85 },
    4: { widthScale: 0.32, xEnd: 0.72, yShift: 0.14, waves: 0.65 },
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function spinePoint(t, w, h, cfg) {
    const n = RIVER_SPINE.length - 1;
    const seg = Math.min(n - 1, Math.floor(t * n));
    const local = t * n - seg;
    const a = RIVER_SPINE[seg];
    const b = RIVER_SPINE[seg + 1];
    const x = lerp(a.x, b.x, local) * w * cfg.xEnd;
    const y = (lerp(a.y, b.y, local) + cfg.yShift) * h;
  return { x, y };
  }

  function drawRiver(ctx, w, h, state) {
    const s = Math.max(1, Math.min(4, state | 0));
    const cfg = RIVER_STATE[s];
    const steps = 48;
    const maxHalf = h * 0.11 * cfg.widthScale;

    const topPts = [];
    const botPts = [];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = spinePoint(t, w, h, cfg);
      const wave =
        Math.sin(t * Math.PI * 2.2 * cfg.waves) * maxHalf * 0.12 * (0.4 + t);
      const half =
        maxHalf *
        (s === 4 ? Math.pow(t, 0.85) * 0.35 + t * 0.65 : 0.25 + 0.75 * Math.min(1, t * 1.6));
      const nx = -Math.sin(t * Math.PI * 0.9);
      const ny = Math.cos(t * Math.PI * 0.9);
      const len = Math.hypot(nx, ny) || 1;
      const ox = (nx / len) * half;
      const oy = (ny / len) * half;
      topPts.push({ x: p.x + ox + wave * 0.3, y: p.y + oy - wave });
      botPts.push({ x: p.x - ox - wave * 0.3, y: p.y - oy + wave });
    }

    ctx.fillStyle = RIVER_MINT;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(topPts[0].x, topPts[0].y);
    for (let i = 1; i < topPts.length; i++) {
      const prev = topPts[i - 1];
      const cur = topPts[i];
      const cpx = (prev.x + cur.x) / 2;
      const cpy = (prev.y + cur.y) / 2;
      ctx.quadraticCurveTo(prev.x, prev.y, cpx, cpy);
    }
    const endTop = topPts[topPts.length - 1];
    const endBot = botPts[botPts.length - 1];
    ctx.lineTo(endTop.x + w * 0.02, endTop.y - h * 0.02);
    ctx.lineTo(endBot.x + w * 0.02, endBot.y + h * 0.03);
    for (let i = botPts.length - 1; i >= 0; i--) {
      const cur = botPts[i];
      if (i === 0) {
        ctx.lineTo(0, h);
      } else {
        const prev = botPts[i - 1];
        const cpx = (prev.x + cur.x) / 2;
        const cpy = (prev.y + cur.y) / 2;
        ctx.quadraticCurveTo(cur.x, cur.y, cpx, cpy);
      }
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawHouse(ctx, w, h) {
    const bodySize = Math.min(w, h) * 0.52;
    const bodyX = (w - bodySize) / 2;
    const bodyY = h - bodySize;
    const roofW = bodySize * 1.38;
    const roofH = bodySize * 0.62;
    const roofX = (w - roofW) / 2;
    const roofY = bodyY - roofH * 0.72;

    ctx.fillStyle = "#fdf2db";
    ctx.fillRect(bodyX, bodyY, bodySize, bodySize);

    ctx.fillStyle = "#5e5a57";
    ctx.beginPath();
    ctx.moveTo(roofX, bodyY);
    ctx.lineTo(w / 2, roofY);
    ctx.lineTo(roofX + roofW, bodyY);
    ctx.closePath();
    ctx.fill();
  }

  function drawSun(ctx, w, h) {
    const r = (Math.min(w, h) / 2) * 0.92;
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = "#ffe817";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTitleBanner(ctx, w, h) {
    ctx.fillStyle = "#999999";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.moveTo(w * 0.86, h);
    ctx.lineTo(w, h);
    ctx.lineTo(w, h * 0.38);
    ctx.closePath();
    ctx.fill();
  }

  /** Full-map backdrop (replaces game-background.svg): grass field only. */
  function drawGameBackground(ctx, w, h) {
    ctx.fillStyle = "#bde773";
    ctx.fillRect(0, 0, w, h);
  }

  function prepareCanvas(canvas, w, h) {
    const dpr = window.devicePixelRatio || 1;
    const bw = Math.max(1, Math.round(w));
    const bh = Math.max(1, Math.round(h));
    canvas.width = Math.round(bw * dpr);
    canvas.height = Math.round(bh * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, bw, bh);
    return { ctx, w: bw, h: bh };
  }

  function redrawCanvas(canvas, drawFn, stateOrOpts) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const { ctx, w, h } = prepareCanvas(canvas, rect.width, rect.height);
    drawFn(ctx, w, h, stateOrOpts);
  }

  function mountAutoCanvas(canvas, drawFn, getState) {
    const paint = function () {
      redrawCanvas(canvas, drawFn, getState ? getState() : undefined);
    };
    paint();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(paint);
      ro.observe(canvas);
    } else {
      window.addEventListener("resize", paint);
    }
    canvas._sceneAssetsRepaint = paint;
    return paint;
  }

  return {
    RIVER_MINT,
    TREE_STYLES,
    drawTree,
    drawRiver,
    drawHouse,
    drawSun,
    drawTitleBanner,
    drawGameBackground,
    redrawCanvas,
    mountAutoCanvas,
  };
})();