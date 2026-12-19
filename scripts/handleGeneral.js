let flp_ws;
let flightplans;
let atis;
let controller_change;
let airport_change = true;
async function setupGeneralWS() {
  await serverPromise;
  flp_ws = new WebSocket(server_url + "/api/general");

    flp_ws.onopen = () => {
      console.log("General WebSocket open");
    };
    flp_ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === "FLIGHT_PLAN") {
        flightplans = message.data;
        handleArrivals();
      } else if (message.type === "ATIS") {
        atis = message.data;
        selectStation();
      } else if (message.type === "CONTROLLERS") {
        controller_change = message.data;
        handleControllers();
      }
    }
    flp_ws.onclose = () => {
      console.log("General websocket closed, reconnecting in 3 seconds...");
      setTimeout( () => {
        try {
          console.log("attempting reconnect general...");
          setupGeneralWS();
        } catch (err){}
      }, 3000);
    }


    flp_ws.onerror = (err) => {
      reject(err);
    };
  };

const flpPromise = setupGeneralWS();

function closePanels(exceptId) {
    const panelIds = [
        "IFR_menu",
        "station_menu",
        "flightplan_menu",
        "atis_menu",
        "atis_menu_GND",
        "arrivals_menu",
        "settings_menu"
    ];
    panelIds.forEach(id => {
        if (id === exceptId) return;
        const panel = document.getElementById(id);
        if (panel) panel.style.display = "none";
    });
    if (exceptId !== "IFR_menu") IFRToggle = false;
    if (exceptId !== "station_menu") selectionToggle = false;
    if (exceptId !== "flightplan_menu") flp_menu_toggle = false;
    if (exceptId !== "atis_menu" && exceptId !== "atis_menu_GND") atis_hidden = true;
    if (exceptId !== "arrivals_menu") ArrivalToggle = false;
    if (exceptId !== "settings_menu") settings_hidden = true;
}

function closePanel(id) {

}

function closePanel(id) {
    const panel = document.getElementById(id);
    if (panel) panel.style.display = "none";
    if (id === "IFR_menu") IFRToggle = false;
    if (id === "station_menu") selectionToggle = false;
    if (id === "flightplan_menu") flp_menu_toggle = false;
    if (id === "atis_menu" || id === "atis_menu_GND") atis_hidden = true;
    if (id === "arrivals_menu") ArrivalToggle = false;
    if (id === "settings_menu") settings_hidden = true;
}
