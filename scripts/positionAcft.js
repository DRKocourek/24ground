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
  }
  //after finished positioning aircraft align the aircraft more precisely
  //moveAcft();
}

