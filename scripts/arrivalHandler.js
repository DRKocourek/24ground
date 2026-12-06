let ArrivalToggle = false;
let ArrivalMenu = document.getElementById("arrivals_menu");
let ArrivalContent = document.getElementById("arr_content");


function toggleArrivalMenu() {
    if(ArrivalToggle) {
        ArrivalMenu.setAttribute("style", "display:none;");
        ArrivalToggle = false;
    } else {
        ArrivalMenu.setAttribute("style", "");
        ArrivalToggle = true;
    }
}

async function handleArrivals() {
    console.log(airport.value);
    await sleep(1000);

    try {
        document.querySelector('#arr_content').innerHTML = '';
    } catch(err) {
        console.error(err);
    }
    for (i = flightplans.length-1; i >= 0; i--) {
        flp = flightplans[i];
        
        if (document.querySelector(`[data-id="${flp.callsign}"]`) !== null && airport.value === flp.arriving) {
            let arr_callsign = document.createElement("p");
            arr_callsign.textContent = flp.callsign;
            arr_callsign.setAttribute("class", "arr_callsign");

            let dep_airport = document.createElement("p");
            dep_airport.setAttribute("class", "arr_origin");
            dep_airport.textContent = flp.departing;
            dep_airport.style = "margin-left: " + (60 - (flp.callsign.length-6)*7) + "px;";  
            
            let arr_type = document.createElement("p");
            arr_type.setAttribute("class", "arr_type");
            arr_type.textContent = flp.aircraft;


            ArrivalContent.appendChild(arr_callsign);
            ArrivalContent.appendChild(dep_airport);
            ArrivalContent.appendChild(arr_type);
            ArrivalContent.appendChild(document.createElement("hr"));
        }
    }
}