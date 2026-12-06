let selectedAcft;
let previousElement = null;
let ifrCallsign = document.getElementById('ifr_callsign');
let flpCallsign = document.getElementById('flp_callsign');

function selectAcft(acft) {
    selectedAcft = acft;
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