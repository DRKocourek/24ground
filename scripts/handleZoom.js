const zoomElement = document.getElementById("zoomable");
let zoom = 3;
const ZOOM_SPEED = 0.1;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 15;

zoomElement.style.transform = `scale(${zoom})`;

document.addEventListener("wheel", function (e) {
  e.preventDefault();

  if (e.deltaY > 0) {
    zoom = Math.max(MIN_ZOOM, zoom - (ZOOM_SPEED * (zoom/0.2))); //(ZOOM_SPEED * (zoom/0.2)) makes the zooming feel smoother
  } else {
    zoom = Math.min(MAX_ZOOM, zoom + (ZOOM_SPEED * (zoom/0.2)));
  }
  //console.log(zoom);

  zoomElement.style.transform = `scale(${zoom})`;
  positionPlanes(last_message);
}, { passive: false });