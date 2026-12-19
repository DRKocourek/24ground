let selectedAcft;
let previousElement = null;
let ifrCallsign = document.getElementById('ifr_callsign');
let flpCallsign = document.getElementById('flp_callsign');
let windCallsign = document.getElementById('wind_callsign');
let airlineByCode = {};
let airlineByName = {};
const GENERIC_AIRLINE_WORDS = new Set(["air", "airways", "airlines", "airline", "cargo", "express", "wings", "lines", "jet", "blue", "pacific", "international"]);

function normalizeAirlineKey(text) {
    return String(text || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function addAirlineName(key, name) {
    if (key && name && !airlineByName[key]) airlineByName[key] = name;
}

function addAirlineAliases(airline) {
    [airline.icao, airline.name, airline.ptfs_name, airline.callsign].forEach(text => {
        if (!text) return;
        const full = normalizeAirlineKey(text);
        addAirlineName(full, airline.name);
        String(text).split(/[^A-Za-z0-9]+/).forEach(word => {
            const lower = word.toLowerCase();
            if (lower.length >= 4 && !GENERIC_AIRLINE_WORDS.has(lower)) addAirlineName(lower, airline.name);
        });
    });
}

function findAirlineName(text) {
    if (!text) return null;
    const trimmed = String(text).trim();
    if (!trimmed) return null;
    const letters = (trimmed.match(/^[A-Za-z]+/) || [""])[0].toUpperCase();
    if (letters.length === 3 && airlineByCode[letters]) return airlineByCode[letters];
    if (letters && airlineByName[letters.toLowerCase()]) return airlineByName[letters.toLowerCase()];
    const words = trimmed.split(/[^A-Za-z0-9]+/).filter(Boolean);
    let key = "";
    for (const word of words.slice(0, 3)) {
        key += word.toLowerCase();
        if (airlineByName[key]) return airlineByName[key];
        if (!/^[A-Za-z]+$/.test(word)) break;
    }
    return null;
}

function getFlightPlanFor(callsign) {
    if (typeof flightplans === "undefined" || !Array.isArray(flightplans)) return null;
    return flightplans.findLast(plan => plan.callsign === callsign) || null;
}

function getRobloxName(callsign, fp) {
    if (fp && fp.robloxName) return fp.robloxName;
    if (typeof last_message !== "undefined" && last_message && last_message.d) {
        const plane = last_message.d[callsign];
        if (plane && plane.playerName) return plane.playerName;
    }
    return "";
}

fetch("airlines.json")
    .then(res => res.json())
    .then(list => {
        list.forEach(airline => {
            if (!airline.icao || !airline.name) return;
            airlineByCode[airline.icao.toUpperCase()] = airline.name;
            addAirlineAliases(airline);
        });
        updateWindCallsign();
    })
    .catch(() => {});

function formatWindCallsign(callsign) {
    if (legacy) return;
    if (!callsign) return "";
    const fp = getFlightPlanFor(callsign);
    const name = findAirlineName(callsign) || findAirlineName(fp ? fp.realcallsign : "");
    const username = getRobloxName(callsign, fp);
    let text = callsign;
    if (name) text += " (" + name + ")";
    if (username) text += " [" + username + "]";
    return text;
}

function updateWindCallsign() {
    if (!selectedAcft) {
        windCallsign.textContent = "";
        windCallsign.style.display = "none";
        return;
    }
    windCallsign.textContent = formatWindCallsign(selectedAcft);
    windCallsign.style.display = "";
}

function selectAcft(acft) {
    selectedAcft = acft;
    updateWindCallsign();
    generateIFR();
    displayFlightplan();
    ifrCallsign.textContent = selectedAcft;
    flpCallsign.textContent = selectedAcft;
    let callsigns = document.getElementsByClassName("callsign" + color);
    let selectedElement;
    for (let i = 0; i < callsigns.length; i++) {
        if(callsigns[i].textContent === selectedAcft) {
            selectedElement = callsigns[i];
            break;
        }
    }

    selectedElement.setAttribute("id", "selected" + color);
    previousElement = selectedElement;
    positionPlanes(last_message);
}

function deselectAcft() {
    if (selectedAcft === undefined || selectedAcft === null) return;
    selectedAcft = undefined;
    document.querySelectorAll(".aircraft.selected").forEach(el => el.classList.remove("selected"));
    document.querySelectorAll('[id^="selected"]').forEach(el => el.removeAttribute("id"));
    ifrCallsign.textContent = "Select aircraft first!";
    flpCallsign.textContent = "Select aircraft first!";
    updateWindCallsign();
}

const mapClickArea = document.getElementById("main");
if (mapClickArea) {
    mapClickArea.addEventListener("click", e => {
        if (e.target.closest(".aircraft, .callsign, .acft_info")) return;
        deselectAcft();
    });
}