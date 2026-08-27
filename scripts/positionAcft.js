let ws;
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
      deleteInactive(message);
      positionPlanes(message);
    }
    ws.onclose = () => {
      console.log("Acft data websocket closed, reconnecting in 3 seconds...");
      setTimeout( () => {   
        ws = new WebSocket(server_url.replace(/^https?:\/\//, "wss://") + "/api/acft-data"),
        3000
      });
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





function deleteInactive(message) {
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
  for(aircraft of previousCallsign) {
    if(!allAcft.includes(aircraft)){
      const elements = document.getElementsByClassName(aircraft);
      if (elements.length > 1) {
        elements[0].remove();
        elements[0].remove();

      }
    }
  }
  previousCallsign = allAcft;
}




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

  
  for (const planeId in planes) {
    const plane = planes[planeId];
    wind_text.textContent = plane.wind;
    //safely delete the non updated aircraft
    try {
    let delete_previous = document.getElementsByClassName(planeId)[0].remove();
    delete_previous = document.getElementsByClassName(planeId)[0].remove();  
  } catch(err) {}
  //create and place the elements onto the map
    let coordinates = worldToMap(plane.position.x, plane.position.y);
    const img = document.createElement('img');
    let acft_width = getWidthByICAO(plane.aircraftType);
    img.width = acft_width;
    img.style.position = "absolute";
    if (acft_width <= 6) {
      img.style.top= `${coordinates.y + (20 -acft_width)*0.4}px`;
      img.style.left = `${coordinates.x + (20-acft_width)*.75}px`;
    } else if(acft_width <= 8) {
      img.style.top= `${coordinates.y + (20 -acft_width)*0.4}px`;
      img.style.left = `${coordinates.x + (20-acft_width)*.7}px`;
    } else if(acft_width <= 10) {
      img.style.top= `${coordinates.y + (20 -acft_width)*0.4}px`;
      img.style.left = `${coordinates.x + (20-acft_width)*.7}px`;
    } else {
      img.style.top= `${coordinates.y + (20 -acft_width)*.3}px`;
      img.style.left = `${coordinates.x + (20-acft_width)}px`;
    }

    img.style.transform = `rotate(${plane.heading}deg)`;
    img.style.filter = "filter: brightness(0) saturate(100%) invert(99%) sepia(39%) saturate(0%) hue-rotate(233deg) brightness(115%) contrast(100%);";
    img.setAttribute("class", planeId + " aircraft");
    img.dataset.id = planeId;
    const callsign = document.createElement("p");
    callsign.style = "font-size: " + 10 / (zoom *0.7) + "px;";

    flp = flightplans.findLast(fp => fp.robloxName === plane.playerName);

    if (flp) {
      callsign.textContent = flp.callsign;
      callsign.setAttribute("onclick", "selectAcft('" + flp.callsign + "');");

    } else {
      callsign.textContent = planeId;
      callsign.setAttribute("onclick", 'selectAcft("' + planeId + '");');
    }
    if (callsign.textContent === selectedAcft) {
      callsign.setAttribute("id", "selected" + color);
    }
    if(plane.isEmergencyOccuring) {
      callsign.style.color = "red";
      if(!emergencies.includes(planeId)) {
        emergencies += planeId
        emergency_sfx = new Audio("sfx/emergency_alert.wav");
        emergency_sfx.play();
      }
    }
  
    callsign.style.position = "absolute";
    callsign.style.top = `${coordinates.y + (30 / zoom)}px`;
    callsign.style.left = `${coordinates.x + (30 / zoom)}px`;
    if(zoom <= 1) {
      callsign.style.top = `${coordinates.y}px`;
      callsign.style.left = `${coordinates.x}px`;
    }
    callsign.setAttribute("class", planeId + " callsign" + color);

    img.src = getIconByICAO(plane.aircraftType);

    let planediv = document.getElementById("planes");
    planediv.appendChild(img);
    planediv.appendChild(callsign);
  }
  //after finished positioning aircraft align the aircraft more precisely
  //moveAcft();
}

