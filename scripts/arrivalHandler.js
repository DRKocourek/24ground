let ArrivalToggle = false;
let ArrivalMenu = document.getElementById("arrivals_menu");
let ArrivalContent = document.getElementById("arr_content");


function toggleArrivalMenu() {
    if(ArrivalToggle) {
        ArrivalMenu.setAttribute("style", "display:none;");
        ArrivalToggle = false;
    } else {
        closePanels("arrivals_menu");
        ArrivalMenu.setAttribute("style", "");
        ArrivalToggle = true;
    }
}

async function handleArrivals() {
    await sleep(1000);

    try {
        document.querySelector('#arr_content').innerHTML = '';
    } catch(err) {
        console.error(err);
    }
    for (i = flightplans.length-1; i >= 0; i--) {
        flp = flightplans[i];
        
        if (document.querySelector(`[data-id="${flp.callsign}"]`) !== null && airport.value === flp.arriving) {
            let arr_row = document.createElement("div");
            arr_row.setAttribute("class", "arr_row");

            let arr_callsign = document.createElement("p");
            arr_callsign.textContent = flp.callsign;
            arr_callsign.setAttribute("class", "arr_callsign");

            let dep_airport = document.createElement("p");
            dep_airport.setAttribute("class", "arr_origin");
            dep_airport.textContent = flp.departing;
            
            let arr_type = document.createElement("p");
            arr_type.setAttribute("class", "arr_type");
            arr_type.textContent = flp.aircraft;

            arr_row.appendChild(arr_callsign);
            arr_row.appendChild(dep_airport);
            arr_row.appendChild(arr_type);
            ArrivalContent.appendChild(arr_row);
        }
    }
}