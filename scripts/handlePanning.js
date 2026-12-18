let isPanning = false;
let lastMouseX = 0;
let lastMouseY = 0;
let latestMouseX = 0;
let latestMouseY = 0;
let panFrame = null;

function applyPanDelta(x, y) {
  panX += x - lastMouseX;
  panY += y - lastMouseY;
  lastMouseX = x;
  lastMouseY = y;
  applyView();
}

function flushPan() {
  panFrame = null;
  if (!isPanning) return;
  applyPanDelta(latestMouseX, latestMouseY);
}

document.addEventListener("contextmenu", e => e.preventDefault());

document.addEventListener("mousedown", e => {
  if (e.button !== 2) return;
  e.preventDefault();
  isPanning = true;
  startPan(e.clientX, e.clientY);
  stopZoomAnimation();
});

function startPan(x, y) {
  lastMouseX = latestMouseX = x;
  lastMouseY = latestMouseY = y;
}

document.addEventListener("mousemove", e => {
  if (!isPanning) return;
  latestMouseX = e.clientX;
  latestMouseY = e.clientY;
  if (panFrame === null) {
    panFrame = requestAnimationFrame(flushPan);
  }
});

document.addEventListener("mouseup", e => {
  if (e.button !== 2 || !isPanning) return;
  latestMouseX = e.clientX;
  latestMouseY = e.clientY;
  if (panFrame !== null) {
    cancelAnimationFrame(panFrame);
    panFrame = null;
  }
  applyPanDelta(latestMouseX, latestMouseY);
  isPanning = false;
});

window.addEventListener("blur", () => {
  isPanning = false;
  if (panFrame !== null) {
    cancelAnimationFrame(panFrame);
    panFrame = null;
  }
});
