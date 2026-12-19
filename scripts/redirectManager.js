legacy = localStorage.getItem("legacy") === "true"?true:false;

if(legacy === null) {
    if(window.location.pathname === "/" ) {
        localStorage.setItem("legacy", false);
        legacy = false;
    }
    if(window.location.pathname === "/legacy") {
        localStorage.setItem("legacy", true);
        legacy = true;
    }
}   

function checkRedirect() {
    legacy = localStorage.getItem("legacy") === "true"?true:false;
    if(legacy && window.location.pathname === "/" ) {
        window.location.pathname = "/legacy";
    }
    if(!legacy && window.location.pathname === "/legacy") {
        window.location.pathname = "/";
    }
}
checkRedirect();