const zoomElement = document.getElementById("zoomable");
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 15;
const ZOOM_SENSITIVITY = 0.0016;
const ZOOM_EASE = 18;

let zoom = 3;
let targetZoom = zoom;
let panX = 0;
let panY = 0;
let zoomAnchorX = 0;
let zoomAnchorY = 0;
let zoomFrame = null;
let lastFrameTime = 0;
let zoomAnimationEnabled = true;
try {
  zoomAnimationEnabled = localStorage.getItem("zoomAnimation") !== "off";
} catch (err) {}

function repositionPlanes() {
  if (typeof last_message !== "undefined" && last_message) {
    positionPlanes(last_message);
  }
}

function updatePlaneLabelSizes() {
  const layer = document.getElementById("planes");
  if (!layer || layer.childElementCount === 0) return;
  let callBase = 12;
  let infoBase = 10;
  try {
    if (c_size === "small") {
      callBase = 9;
      infoBase = 7;
    } else if (c_size === "x_small") {
      callBase = 8;
      infoBase = 6;
    } else if (c_size === "big") {
      callBase = 14;
      infoBase = 12;
    }
  } catch (err) {}
  layer.querySelectorAll(".acft_info").forEach(el => {
    el.style.fontSize = (infoBase / zoom) + "px";
  });
  layer.querySelectorAll(".callsign, .callsign_white, .callsign_yellow").forEach(el => {
    el.style.fontSize = (callBase / (zoom * 0.85)) + "px";
  });
}

function applyView(updateLabels) {
  zoomElement.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
  if (updateLabels) {
    updatePlaneLabelSizes();
  }
}

function stopZoomAnimation() {
  if (zoomFrame !== null) {
    cancelAnimationFrame(zoomFrame);
    zoomFrame = null;
  }
  targetZoom = zoom;
}

function applyWheelZoom(newZoom, anchorX, anchorY) {
  stopZoomAnimation();
  const mapX = (anchorX - panX) / zoom;
  const mapY = (anchorY - panY) / zoom;
  zoom = newZoom;
  targetZoom = newZoom;
  panX = anchorX - mapX * newZoom;
  panY = anchorY - mapY * newZoom;
  applyView(true);
  repositionPlanes();
}

function setZoomAnimationEnabled(enabled) {
  zoomAnimationEnabled = !!enabled;
  try {
    localStorage.setItem("zoomAnimation", zoomAnimationEnabled ? "on" : "off");
  } catch (err) {}
  if (!zoomAnimationEnabled && zoomFrame !== null) {
    applyWheelZoom(targetZoom, zoomAnchorX, zoomAnchorY);
  }
}

function setView(centerX, centerY, newZoom) {
  stopZoomAnimation();
  zoom = newZoom;
  targetZoom = newZoom;
  panX = newZoom * centerX + (window.innerWidth / 2) * (1 - newZoom);
  panY = newZoom * centerY;
  applyView(true);
}

function zoomAnimationFrame(now) {
  const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
  lastFrameTime = now;
  const previousZoom = zoom;
  const easing = 1 - Math.exp(-dt * ZOOM_EASE);
  zoom += (targetZoom - zoom) * easing;
  if (Math.abs(targetZoom - zoom) < 0.0008) {
    zoom = targetZoom;
  }
  if (zoom !== previousZoom) {
    const mapX = (zoomAnchorX - panX) / previousZoom;
    const mapY = (zoomAnchorY - panY) / previousZoom;
    panX = zoomAnchorX - mapX * zoom;
    panY = zoomAnchorY - mapY * zoom;
    applyView(true);
  }
  if (zoom === targetZoom) {
    zoomFrame = null;
    repositionPlanes();
    return;
  }
  zoomFrame = requestAnimationFrame(zoomAnimationFrame);
}

document.addEventListener("wheel", function (e) {
  if (e.target.closest && e.target.closest(".panel, #cookie_Banner, #controllers, #top_bar")) {
    return;
  }
  e.preventDefault();
  let delta = e.deltaY;
  if (e.deltaMode === 1) {
    delta *= 16;
  } else if (e.deltaMode === 2) {
    delta *= window.innerHeight;
  }
  const factor = Math.exp(-delta * ZOOM_SENSITIVITY);
  const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, targetZoom * factor));
  if (!zoomAnimationEnabled) {
    applyWheelZoom(newZoom, e.clientX, e.clientY);
    return;
  }
  targetZoom = newZoom;
  zoomAnchorX = e.clientX;
  zoomAnchorY = e.clientY;
  if (zoomFrame === null) {
    lastFrameTime = performance.now();
    zoomFrame = requestAnimationFrame(zoomAnimationFrame);
  }
}, { passive: false });

setView(1200, -2100, zoom);
