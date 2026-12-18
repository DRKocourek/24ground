let settings_menu = document.getElementById("settings_menu");
let settings_hidden = true;
const ifr_field = document.getElementById("IFR_format");
const callsign_color_field = document.getElementById("callsign_color");
const callsign_size_field = document.getElementById("callsign_size")


let color = "";
let c_size = "default";

function toggleSettings() {
    if(settings_hidden) {
        settings_hidden = false;
        settings_menu.style = "";
    } else {
        settings_hidden = true;
        settings_menu.style = "display: none;";
    }
}

if(localStorage.getItem("IFR_format") === null) {
    localStorage.setItem("IFR_format", "{callsign}, good day. Information {atis} is current. Cleared to {arriving} via {route}, expect runway {runway} for departure. Initial climb to {initial}ft, expect further climb to FL{cruising} {minutes} minutes after depature. Squawk {squawk}.");
}
ifr_field.value = localStorage.getItem("IFR_format");


function updateIFR() {
    localStorage.setItem("IFR_format", ifr_field.value);
    template = ifr_field.value;
}

if(localStorage.getItem("callsign_color") === null) {
    localStorage.setItem("callsign_color", "default");
}
if(localStorage.getItem("callsign_size") === null) {
    localStorage.setItem("callsign_size", "default");
}

callsign_color_field.value = localStorage.getItem("callsign_color");
callsign_size_field.value = localStorage.getItem("callsign_size");


updateColor();

function updateColor() {
    if(callsign_color_field.value === "default") {
        color = "";
        localStorage.setItem("callsign_color", "default");
    } else if(callsign_color_field.value === "white") {
        color = "_white";
        localStorage.setItem("callsign_color", "white");
    } else {
        color = "_yellow";
        localStorage.setItem("callsign_color", "yellow");
    }
}
function updateSize() {
    if(callsign_size_field.value === "default") {
        c_size = "default";
        localStorage.setItem("callsign_size", "default");
    } else if(callsign_size_field.value === "small") {
        c_size = "small";
        localStorage.setItem("callsign_size", "small");
    }else if(callsign_size_field.value === "big") {
        c_size = "big";
    } else {
        c_size = "x_small";
        localStorage.setItem("callsign_size", "x_small");
    }
}