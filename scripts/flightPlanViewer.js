const flp_menu = document.getElementById("flightplan_menu");
let flp_menu_toggle = false;
const acft_type_text = document.getElementById("acft_type");
const dep_apt_text = document.getElementById("dep_apt");
const arr_apt_text = document.getElementById("arr_apt");
const cruising_text = document.getElementById("cruise");
const flightrules_text = document.getElementById("flight_rules");
const route_text = document.getElementById("route");


let flightplan_error = document.getElementById("flightplan_error_text");

let error_sound = new Audio("sfx/error.wav");


async function displayFlightplan() {
    try {
        const flp = flightplans.findLast(fp => fp.callsign === selectedAcft);
        acft_type_text.textContent = flp.aircraft;
        dep_apt_text.textContent = flp.departing;
        arr_apt_text.textContent = flp.arriving;
        cruising_text.textContent = "FL" + flp.flightlevel;
        flightrules_text.textContent = flp.flightrules;
        route_text.textContent = flp.route;
    } catch(err) {
        IFRslot.textContent = "Flightplan not found for this aircraft!";
        acft_type_text.textContent = "???";
        dep_apt_text.textContent = "XXXX";
        arr_apt_text.textContent = "XXXX";
        cruising_text.textContent = "FLX";
        flightrules_text.textContent = "XFR";
        route_text.textContent = "N/A";
        playSound("error", error_sound);
        flightplan_error.style="";
        await sleep(6000);
        flightplan_error.style="display: none;";

    }
}

function toggleFlpMenu() {
    if(flp_menu_toggle) {
        flp_menu.style.display = "none";
        flp_menu_toggle = false;
    } else {
        closePanels("flightplan_menu");
        flp_menu.style = "";
        flp_menu_toggle = true;
    }
}