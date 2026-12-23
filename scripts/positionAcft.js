let ws;
let last_message;
async function setup() {
  await serverPromise;
  await flpPromise;
  return new Promise((resolve, reject) => {
    ws = new WebSocket(
      server_url.replace(/^https?:\/\//, "wss://") + "/api/acft-data"
    ); 

    ws.onopen = () => {
      console.log("Acft data WebSocket open");
    };
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      updateMotion(message);
      positionPlanes(message);
      last_message = message;
    }
    ws.onclose = () => {
      console.log("Acft data websocket closed, reconnecting in 3 seconds...");
      setTimeout( () => {   
        try{
          console.log("attempting reconnect flightdata...")
          setup();
        } catch(err) {
          console.error(err);
        }
      }, 3000);
    }


    ws.onerror = (err) => {
      reject(err);
    };
  });
}

const acftPromise = setup();


let emergencies = [];
const WORLD_MIN_X = -60000;
const WORLD_MAX_X =  60000;
const WORLD_MIN_Y = -60000;
const WORLD_MAX_Y =  60000;
const MAP_WIDTH  = 13500;
const MAP_HEIGHT = 13500;
const MAP_SIZE = 13500;
const WORLD_SIZE = 160000;

const SCALE = MAP_SIZE / WORLD_SIZE;

let previousCallsign = []
let STUDS_PER_SEC_PER_KT = 0.5442765;
let deadReckoningEnabled = true;
let planeElements = new Map();
const MAP_SCALE_X = 0.09169189771376439;
const MAP_SCALE_Y = 0.10923732569011675;
const MIN_PREDICT_KTS = 5;
const MIN_GROUND_PREDICT_KTS = 2;
const MAX_PREDICT_SEC = 5;
const CORRECTION_MS = 1200;
const MAX_CORRECTION_STUDS = 1500;
const HEADING_EASE = 10;
const motion = new Map();
const calibrationSamples = [];

function planeSpeed(plane) {
  const gs = plane.groundSpeed ?? plane.speed;
  return typeof gs === "number" ? gs : 0;
}

function predictedOffset(state, now) {
  if (!deadReckoningEnabled) return { x: 0, y: 0 };
  const elapsed = Math.min(Math.max((now - state.receivedAt) / 1000, 0), MAX_PREDICT_SEC);
  if (state.spd <= (state.ground ? MIN_GROUND_PREDICT_KTS : MIN_PREDICT_KTS)) return { x: 0, y: 0 };
  const dist = state.spd * STUDS_PER_SEC_PER_KT * elapsed * state.dir;
  const hdg = state.hdg * Math.PI / 180;
  return { x: Math.sin(hdg) * dist, y: -Math.cos(hdg) * dist };
}

function correctionFactor(state, now) {
  const t = (now - state.corrStart) / CORRECTION_MS;
  if (t >= 1) return 0;
  return 1 - t;
}

function drawnOffset(state, now) {
  const p = predictedOffset(state, now);
  const c = correctionFactor(state, now);
  return { x: p.x + state.corrX * c, y: p.y + state.corrY * c };
}

function shortestAngle(from, to) {
  return ((to - from + 540) % 360) - 180;
}

function updateMotion(message) {
  const now = performance.now();
  const planes = message.d || {};
  for (const planeId in planes) {
    const plane = planes[planeId];
    if (!plane.position) continue;
    const prev = motion.get(planeId);
    const state = {
      x: plane.position.x,
      y: plane.position.y,
      hdg: plane.heading || 0,
      spd: Math.abs(planeSpeed(plane)),
      receivedAt: now,
      corrX: 0,
      corrY: 0,
      corrStart: now,
      dispHdg: plane.heading || 0,
      ground: !!plane.isOnGround,
      dir: 1,
    };
    if (prev) {
      if (state.ground) {
        const mx = state.x - prev.x;
        const my = state.y - prev.y;
        const h = state.hdg * Math.PI / 180;
        if (Math.hypot(mx, my) > 0.5) {
          state.dir = (mx * Math.sin(h) - my * Math.cos(h)) < 0 ? -1 : 1;
        } else {
          state.dir = prev.dir;
        }
      }
      const off = drawnOffset(prev, now);
      const cx = prev.x + off.x - state.x;
      const cy = prev.y + off.y - state.y;
      if (deadReckoningEnabled && Math.hypot(cx, cy) < MAX_CORRECTION_STUDS) {
        state.corrX = cx;
        state.corrY = cy;
        state.dispHdg = prev.dispHdg;
      }
      recordCalibration(prev, state, plane);
    }
    motion.set(planeId, state);
  }
  for (const planeId of motion.keys()) {
    if (!(planeId in planes)) motion.delete(planeId);
  }
}

function recordCalibration(prev, state, plane) {
  if (plane.isOnGround || state.spd < 60) return;
  if (Math.abs(shortestAngle(prev.hdg, state.hdg)) > 1) return;
  const dt = (state.receivedAt - prev.receivedAt) / 1000;
  if (dt < 0.3 || dt > 3) return;
  const dist = Math.hypot(state.x - prev.x, state.y - prev.y);
  calibrationSamples.push(dist / dt / state.spd);
  if (calibrationSamples.length > 500) calibrationSamples.shift();
}

function drCalibration(apply) {
  if (calibrationSamples.length === 0) {
    console.log("No calibration samples yet (needs airborne planes flying straight).");
    return null;
  }
  const sorted = [...calibrationSamples].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  console.log(`studs/sec per knot: median ${median.toFixed(4)} from ${sorted.length} samples (current factor ${STUDS_PER_SEC_PER_KT})`);
  if (apply) STUDS_PER_SEC_PER_KT = median;
  return median;
}

function setDeadReckoning(enabled) {
  deadReckoningEnabled = !!enabled;
}

function applyMotionFrame() {
  const now = performance.now();
  const dt = Math.min((now - (applyMotionFrame.last || now)) / 1000, 0.1);
  applyMotionFrame.last = now;
  const ease = 1 - Math.exp(-dt * HEADING_EASE);
  for (const [planeId, els] of planeElements) {
    const state = motion.get(planeId);
    if (!state) continue;
    if (deadReckoningEnabled) {
      state.dispHdg += shortestAngle(state.dispHdg, state.hdg) * ease;
    } else {
      state.dispHdg = state.hdg;
    }
    const off = drawnOffset(state, now);
    const dx = off.x * MAP_SCALE_X;
    const dy = off.y * MAP_SCALE_Y;
    els.img.style.transform = `translate(${dx}px, ${dy}px) rotate(${state.dispHdg}deg)`;
    const t = `translate(${dx}px, ${dy}px)`;
    els.callsign.style.transform = t;
    els.info.style.transform = t;
  }
}

function motionLoop() {
  applyMotionFrame();
  requestAnimationFrame(motionLoop);
}
requestAnimationFrame(motionLoop);





/*function deleteInactive(message) {
  //check if the array is empty
  if (previousCallsign.length === 0) {
    for(const aircraft in message.d){
      previousCallsign.push(aircraft);
    }
    return;
  }
  //check for any new aircraft
  let allAcft = [];
  for(aircraft in message.d){
    if (!previousCallsign.includes(aircraft)) {
      previousCallsign.push(aircraft)
    }
    allAcft.push(aircraft);
  }
  for (const aircraft of previousCallsign) {
    if (!allAcft.includes(aircraft)) {
      document.querySelectorAll(`.${CSS.escape(aircraft)}`).forEach(el => el.remove());
    }
  }
  previousCallsign = allAcft;
}*/




function worldToMap(x, y) {
  const mapCenterX = MAP_WIDTH / 2;
  const mapCenterY = MAP_HEIGHT / 2;
  const scaleX = 0.09169189771376439; //0.09169189771376439 * 100
  const scaleY = 0.10923732569011675; // 0.10923732569011675 * 100
  
  return {
    x: x * scaleX,
    y: y * scaleY
  };
}

function positionPlanes(message) {
  const planes = message.d;
  planeElements = new Map();
  try {
    document.querySelector('#planes').innerHTML = '';
  } catch(err) {
    console.error(err);
  }
  
  for (const planeId in planes) {
    const plane = planes[planeId];
    wind_text.textContent = plane.wind;
    //safely delete the non updated aircraft
  //create and place the elements onto the map
    let coordinates = worldToMap(plane.position.x, plane.position.y);
    const img = document.createElement('img');
    let acft_width = getWidthByICAO(plane.aircraftType);
    img.width = acft_width;
    img.style.position = "absolute";
    if (acft_width <= 6) {
      img.style.top= `${coordinates.y + (acft_width)*1.5}px`;
      img.style.left = `${coordinates.x + (acft_width*3.2)}px`;
    } else if(acft_width <= 8) {
      img.style.top= `${coordinates.y + (acft_width)*0.7}px`;
      img.style.left = `${coordinates.x + (acft_width)*1.3}px`;
    } else if(acft_width <= 10) {
      img.style.top= `${coordinates.y + (acft_width)*0.4}px`;
      img.style.left = `${coordinates.x + (acft_width)*.9}px`;
    } else {
      img.style.top= `${coordinates.y + (20 -acft_width)*.5}px`;
      img.style.left = `${coordinates.x + (20-acft_width)*0.9}px`;
    }

    img.style.transform = `rotate(${plane.heading}deg)`;
    img.setAttribute("class", planeId + " aircraft");
    img.setAttribute("draggable", "false");
    img.dataset.id = planeId;
    const callsign = document.createElement("p");
    flp = flightplans.findLast(fp => fp.robloxName === plane.playerName);

    const aircraft_info = document.createElement("p");

    if(c_size === "default") {
      callsign.style = "font-size: " + 12 / (zoom *0.85) + "px;";
      aircraft_info.style = "font-size: " + 10 / (zoom) + "px;";
    } else if(c_size === "small") {
      callsign.style = "font-size: " + 9 / (zoom *0.85) + "px;";
      aircraft_info.style = "font-size: " + 7 / (zoom) + "px;";
    } else if(c_size === "x_small") {
      callsign.style = "font-size: " + 8 / (zoom *0.85) + "px;";
      aircraft_info.style = "font-size: " + 6 / (zoom) + "px;";
    } else {
      callsign.style = "font-size: " + 14 / (zoom *0.85) + "px;";
      aircraft_info.style = "font-size: " + 12 / (zoom) + "px;";
    }
    aircraft_info.setAttribute("class", planeId + " acft_info");



    if (flp) {
      callsign.textContent = flp.callsign;
      callsign.setAttribute("onclick", "selectAcft('" + flp.callsign + "');");
      img.setAttribute("onclick", "selectAcft('" + flp.callsign + "');");
      callsign.dataset.id = flp.callsign;
    } else {
      callsign.textContent = planeId;
      callsign.setAttribute("onclick", 'selectAcft("' + planeId + '");');
      img.setAttribute("onclick", 'selectAcft("' + planeId + '");');
    }
    if (callsign.textContent === selectedAcft) {
      callsign.setAttribute("id", "selected" + color);
      img.classList.add("selected");
    }
    if(plane.isEmergencyOccuring) {
      callsign.style.color = "red";
      if(!emergencies.includes(planeId)) {
        emergencies.push(planeId);
        emergency_sfx = new Audio("sfx/emergency_alert.mp3");
        playSound("emergency_alert", emergency_sfx);
      }
    }

    callsign.style.position = "absolute";
    
    if (!plane.isOnGround) {
      let plane_alt;
      if(plane.altitude <= 100) {
        plane_alt = plane.altitude;
      } else if (plane.altitude <= 1500){
        plane_alt = Math.round(plane.altitude / 10)*10;
      } else {
        plane_alt = Math.round(plane.altitude / 100)*100;

      }
      let plane_heading = plane.heading;
      if(plane.heading < 100) {
        plane_heading = "0" + plane.heading;
        if(plane.heading < 10) {
          plane_heading = "00" + plane.heading;
        }
      }
        aircraft_info.textContent = `${plane.speed}kts   ${plane_alt}'   ${plane_heading}°`;
    } else {
      if (flp) {
        aircraft_info.textContent = `${flp.arriving}  FL${flp.flightlevel}`
      }
    }

    if(zoom >= 3.9) {
      callsign.style.top = `${coordinates.y + (5)}px`;
      callsign.style.left = `${coordinates.x + (15)}px`;
      aircraft_info.style.top = `${coordinates.y + (10/zoom*0.8)}px`;
      aircraft_info.style.left = `${coordinates.x + (15)}px`;
    } else if (zoom >= 1) {
      callsign.style.top = `${coordinates.y + (5)}px`;
      callsign.style.left = `${coordinates.x + (15)}px`;
      aircraft_info.style.top = `${coordinates.y + (10/zoom*0.8)}px`;
      aircraft_info.style.left = `${coordinates.x + (15)}px`;
    } else {
      callsign.style.top = `${coordinates.y + (3 / zoom)}px`;
      callsign.style.left = `${coordinates.x + (3 / zoom)}px`;
      aircraft_info.style.top = `${coordinates.y + (10 / zoom*1.5) + 10}px`;
      aircraft_info.style.left = `${coordinates.x + (3 / zoom)}px`;
    }
    

    callsign.setAttribute("class", planeId + " callsign" + color);
    aircraft_info.setAttribute("class", planeId + " acft_info");

    img.src = getIconByICAO(plane.aircraftType);

    img.dataset.id = planeId;
    callsign.dataset.id = flp ? flp.callsign : planeId;
    aircraft_info.dataset.id = planeId; 

    let planediv = document.getElementById("planes");
    planediv.appendChild(img);
    planediv.appendChild(callsign);
    planediv.appendChild(aircraft_info);
    planeElements.set(planeId, { img, callsign, info: aircraft_info });
  }
  // apply the current predicted offset immediately so rebuilt planes don't flicker
  applyMotionFrame();
  //after finished positioning aircraft align the aircraft more precisely
  //moveAcft();
}

