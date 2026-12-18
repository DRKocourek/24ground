let isPanning = false;
let startX = 0;
let startY = 0;
let dragStartPanX = 0;
let dragStartPanY = 0;
let latestMouseX = 0;
let latestMouseY = 0;
let panFrame = null;

function flushPan() {
  panFrame = null;
  if (!isPanning) return;
  panX = dragStartPanX + (latestMouseX - startX) / zoom;
  panY = dragStartPanY + (latestMouseY - startY) / zoom;
  applyView();
}

document.addEventListener("contextmenu", e => e.preventDefault());

document.addEventListener("mousedown", e => {
  if (e.button !== 2) return;
  e.preventDefault();
  isPanning = true;
  startX = latestMouseX = e.clientX;
  startY = latestMouseY = e.clientY;
  dragStartPanX = panX;
  dragStartPanY = panY;
  stopZoomAnimation();
});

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
  panX = dragStartPanX + (latestMouseX - startX) / zoom;
  panY = dragStartPanY + (latestMouseY - startY) / zoom;
  isPanning = false;
  applyView();
});

window.addEventListener("blur", () => {
  isPanning = false;
  if (panFrame !== null) {
    cancelAnimationFrame(panFrame);
    panFrame = null;
  }
});
