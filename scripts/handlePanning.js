const planes = document.getElementById("main");

let isPanning = false;
let startX = 0;
let startY = 0;
let panX = 1200;
let panY = -2100;

document.addEventListener("contextmenu", e => e.preventDefault());

planes.style.transform = `translate(${panX}px, ${panY}px)`;

document.addEventListener("mousedown", e => {
  if (e.button === 2) {
    isPanning = true;
    startX = e.clientX;
    startY = e.clientY;
  }
});

document.addEventListener("mouseup", e => {
  if (e.button === 2) {
    isPanning = false;
  }
});

document.addEventListener("mousemove", e => {
  if (!isPanning) return;

  const dx = e.clientX - startX;
  const dy = e.clientY - startY;

  planes.style.transform = `translate(${panX + (dx / zoom)}px, ${panY + (dy / zoom)}px)`;
});

document.addEventListener("mouseleave", () => {
  if (!isPanning) return;
  panX += (event.clientX - startX) / zoom;
  panY += (event.clientY - startY) / zoom;
  isPanning = false;
});

document.addEventListener("mouseup", e => {
  if (e.button !== 2) return;

  panX += (e.clientX - startX) / zoom;
  panY += (e.clientY - startY) / zoom;
  isPanning = false;
});