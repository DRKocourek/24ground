let settings_menu = document.getElementById("settings_menu");
let settings_hidden = true;
const ifr_field = document.getElementById("IFR_format");
const callsign_color_field = document.getElementById("callsign_color");
const callsign_size_field = document.getElementById("callsign_size")

let color = "";
let c_size = "default";

function toggleSettings() {
    if(settings_hidden) {
        closePanel("settings_menu");
        settings_hidden = false;
        settings_menu.style = "";
        syncSettingsUI();
    } else {
        settings_hidden = true;
        settings_menu.style = "display: none;";
    }
}

function openSettingsTab(tab) {
    document.querySelectorAll(".settings_pane").forEach(pane => {
        pane.style.display = pane.id === "settings_tab_" + tab ? "" : "none";
    });
    document.querySelectorAll(".settings_tab").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.tab === tab);
    });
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
        localStorage.setItem("callsign_size", "big");
    } else {
        c_size = "x_small";
        localStorage.setItem("callsign_size", "x_small");
    }
}

const SOUND_OPTIONS = [
    { key: "atis_notification", name: "ATIS notification", desc: "New ATIS received" },
    { key: "atc_online", name: "Controller online", desc: "A controller comes online" },
    { key: "atc_offline", name: "Controller offline", desc: "A controller goes offline" },
    { key: "emergency_alert", name: "Emergency alert", desc: "An aircraft reports an emergency" },
    { key: "error", name: "Flight plan error", desc: "No flight plan found" },
    { key: "runway_warning", name: "Runway warning", desc: "Runway warning alert" }
];

function buildSoundList() {
    const list = document.getElementById("sound_list");
    if (!list) return;
    list.innerHTML = "";
    SOUND_OPTIONS.forEach(sound => {
        const row = document.createElement("div");
        row.className = "setting_row";

        const info = document.createElement("div");
        info.className = "setting_info";
        const name = document.createElement("span");
        name.className = "setting_name";
        name.textContent = sound.name;
        const desc = document.createElement("span");
        desc.className = "setting_sub";
        desc.textContent = sound.desc;
        info.appendChild(name);
        info.appendChild(desc);

        const controls = document.createElement("div");
        controls.className = "sound_controls";

        const playBtn = document.createElement("button");
        playBtn.type = "button";
        playBtn.className = "mini_btn";
        playBtn.textContent = "Play";
        playBtn.addEventListener("click", () => previewSound(sound.key));

        const toggle = document.createElement("label");
        toggle.className = "switch";
        toggle.title = "Turn " + sound.name + " on or off";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.dataset.sound = sound.key;
        checkbox.checked = isSoundEnabled(sound.key);
        checkbox.addEventListener("change", () => {
            setSoundEnabled(sound.key, checkbox.checked);
        });
        const slider = document.createElement("span");
        slider.className = "slider";
        toggle.appendChild(checkbox);
        toggle.appendChild(slider);

        controls.appendChild(playBtn);
        controls.appendChild(toggle);
        row.appendChild(info);
        row.appendChild(controls);
        list.appendChild(row);
    });
}

const THEME_PRESETS = [
    { id: "teal", name: "Teal", topbar: "#146757", accent: "#3ecfa6", panel: "#060b0a", land: "#1f322e", text: "#e9f5f1" },
    { id: "ocean", name: "Ocean", topbar: "#154a73", accent: "#5bb8f5", panel: "#070c10", land: "#1d2c38", text: "#e8f2fa" },
    { id: "violet", name: "Violet", topbar: "#4f2a7a", accent: "#b58cf5", panel: "#0c0810", land: "#2a2338", text: "#f1eafa" },
    { id: "amber", name: "Amber", topbar: "#7a4a10", accent: "#f5b04f", panel: "#0d0a05", land: "#33291a", text: "#faf3e6" },
    { id: "crimson", name: "Crimson", topbar: "#7a2323", accent: "#f58078", panel: "#0f0707", land: "#332120", text: "#faeceb" },
    { id: "slate", name: "Slate", topbar: "#2c343a", accent: "#9fb8c9", panel: "#080a0c", land: "#242b30", text: "#eef3f6" }
];
const THEME_KEYS = ["topbar", "accent", "panel", "land", "text"];
const DEFAULT_CUSTOM_THEME = { topbar: "#146757", accent: "#3ecfa6", panel: "#060b0a", land: "#1f322e", text: "#e9f5f1" };
const DEFAULT_MAP_LAND = "#1f322e";
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function validHex(value, fallback) {
    return (typeof value === "string" && HEX_COLOR.test(value)) ? value.toLowerCase() : fallback;
}

function loadCustomTheme() {
    const theme = { ...DEFAULT_CUSTOM_THEME };
    try {
        const stored = JSON.parse(localStorage.getItem("customTheme") || "null");
        if (stored && typeof stored === "object") {
            THEME_KEYS.forEach(key => {
                theme[key] = validHex(stored[key], theme[key]);
            });
        }
    } catch (err) {}
    return theme;
}

function hexToRgb(hex) {
    const clean = validHex(hex, "#000000").slice(1);
    return {
        r: parseInt(clean.slice(0, 2), 16),
        g: parseInt(clean.slice(2, 4), 16),
        b: parseInt(clean.slice(4, 6), 16)
    };
}

function rgbToHex(r, g, b) {
    const clamp = value => Math.max(0, Math.min(255, Math.round(value)));
    return "#" + [r, g, b].map(value => clamp(value).toString(16).padStart(2, "0")).join("");
}

function mixHex(colorA, colorB, amount) {
    const a = hexToRgb(colorA);
    const b = hexToRgb(colorB);
    return rgbToHex(
        a.r + (b.r - a.r) * amount,
        a.g + (b.g - a.g) * amount,
        a.b + (b.b - a.b) * amount
    );
}

let customTheme = loadCustomTheme();
let currentThemeId = localStorage.getItem("theme") || "teal";
if (currentThemeId !== "custom" && !THEME_PRESETS.some(theme => theme.id === currentThemeId)) {
    currentThemeId = "teal";
}
let pickerTheme = {};
let mapTemplate = null;
let mapRequest = null;
let mapTimer = null;

function getPresetTheme(id) {
    return THEME_PRESETS.find(theme => theme.id === id) || THEME_PRESETS[0];
}

function applyMapColor(land) {
    if(legacy) return;
    const img = document.getElementById("background");
    if (!img) return;
    land = validHex(land, DEFAULT_MAP_LAND);
    if (land === DEFAULT_MAP_LAND) {
        if (!img.src.endsWith("/other/map_theme.svg")) {
            img.src = "other/map_theme.svg";
        }
        return;
    }
    clearTimeout(mapTimer);
    mapTimer = setTimeout(() => {
        const update = text => {
            if (!text) return;
            img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(text.split(DEFAULT_MAP_LAND).join(land));
        };
        if (mapTemplate) {
            update(mapTemplate);
            return;
        }
        if (!mapRequest && !legacy) {
            mapRequest = fetch("other/map_theme.svg")
                .then(response => response.ok ? response.text() : "")
                .catch(() => "");
        }
        mapRequest.then(text => {
            mapTemplate = text || null;
            mapRequest = null;
            update(text);
        });
    }, 80);
}

function applyThemeColors(theme) {
    if(legacy) return;
    const rootStyle = document.documentElement.style;
    const tealRgb = hexToRgb(theme.topbar);
    const accentRgb = hexToRgb(theme.accent);
    const muted = mixHex(mixHex(theme.panel, theme.text, 0.62), theme.accent, 0.10);
    const dim = mixHex(mixHex(theme.panel, theme.text, 0.42), theme.accent, 0.08);
    const soft = mixHex(mixHex(theme.panel, theme.text, 0.72), theme.accent, 0.14);

    rootStyle.setProperty("--teal", theme.topbar);
    rootStyle.setProperty("--teal-rgb", `${tealRgb.r}, ${tealRgb.g}, ${tealRgb.b}`);
    rootStyle.setProperty("--teal-hi", mixHex(theme.topbar, "#ffffff", 0.14));
    rootStyle.setProperty("--teal-deep", mixHex(theme.topbar, "#000000", 0.30));
    rootStyle.setProperty("--teal-deep-hi", mixHex(theme.topbar, "#000000", 0.42));
    rootStyle.setProperty("--teal-border", mixHex(theme.topbar, "#ffffff", 0.12));
    rootStyle.setProperty("--teal-border-hi", mixHex(theme.topbar, "#ffffff", 0.24));
    rootStyle.setProperty("--accent", theme.accent);
    rootStyle.setProperty("--accent-rgb", `${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}`);
    rootStyle.setProperty("--panel", theme.panel);
    rootStyle.setProperty("--panel-2", mixHex(theme.panel, "#ffffff", 0.05));
    rootStyle.setProperty("--text", theme.text);
    rootStyle.setProperty("--muted", muted);
    rootStyle.setProperty("--dim", dim);
    rootStyle.setProperty("--soft", soft);
    rootStyle.setProperty("--title", mixHex(theme.accent, "#ffffff", 0.32));
    rootStyle.setProperty("--badge-text", mixHex(theme.accent, "#ffffff", 0.55));
    rootStyle.setProperty("--text-soft", mixHex(theme.text, theme.accent, 0.12));
    rootStyle.setProperty("--select-arrow", "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23" + theme.accent.slice(1) + "' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")");
    applyMapColor(theme.land);
}

function updateThemeCards() {
    document.querySelectorAll(".theme_card").forEach(card => {
        card.classList.toggle("active", card.dataset.theme === currentThemeId);
    });
    const swatchTop = document.getElementById("custom_sw_topbar");
    const swatchAccent = document.getElementById("custom_sw_accent");
    const swatchLand = document.getElementById("custom_sw_land");
    if (swatchTop) swatchTop.style.background = customTheme.topbar;
    if (swatchAccent) swatchAccent.style.background = customTheme.accent;
    if (swatchLand) swatchLand.style.background = customTheme.land;
}

function fillThemePickers(theme) {
    pickerTheme = { ...theme };
    THEME_KEYS.forEach(key => {
        const input = document.getElementById("theme_" + key);
        if (input) input.value = validHex(theme[key], DEFAULT_CUSTOM_THEME[key]);
    });
}

function buildThemeGrid() {
    const grid = document.getElementById("theme_grid");
    if (!grid) return;
    grid.innerHTML = "";
    const addCard = (id, name, colors) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "theme_card";
        card.dataset.theme = id;
        card.addEventListener("click", () => selectTheme(id));
        const swatch = document.createElement("span");
        swatch.className = "theme_swatch";
        [colors.topbar, colors.accent, colors.land].forEach((colorValue, index) => {
            const part = document.createElement("i");
            if (id === "custom") {
                part.id = "custom_sw_" + ["topbar", "accent", "land"][index];
            }
            part.style.background = colorValue;
            swatch.appendChild(part);
        });
        const label = document.createElement("span");
        label.className = "theme_name";
        label.textContent = name;
        card.appendChild(swatch);
        card.appendChild(label);
        grid.appendChild(card);
    };
    THEME_PRESETS.forEach(theme => addCard(theme.id, theme.name, theme));
    addCard("custom", "Custom", customTheme);
    updateThemeCards();
}

function selectTheme(id) {
    if (id === "custom") {
        currentThemeId = "custom";
        applyThemeColors(customTheme);
        fillThemePickers(customTheme);
    } else {
        const preset = getPresetTheme(id);
        currentThemeId = preset.id;
        applyThemeColors(preset);
        fillThemePickers(preset);
    }
    try {
        localStorage.setItem("theme", currentThemeId);
    } catch (err) {}
    updateThemeCards();
}

function updateCustomThemeColor() {
    THEME_KEYS.forEach(key => {
        const input = document.getElementById("theme_" + key);
        if (!input) return;
        pickerTheme[key] = validHex(input.value, pickerTheme[key] || DEFAULT_CUSTOM_THEME[key]);
    });
    customTheme = { ...pickerTheme };
    try {
        localStorage.setItem("customTheme", JSON.stringify(customTheme));
    } catch (err) {}
    currentThemeId = "custom";
    try {
        localStorage.setItem("theme", "custom");
    } catch (err) {}
    applyThemeColors(customTheme);
    updateThemeCards();
}

function updateZoomAnimation(enabled) {
    if (typeof setZoomAnimationEnabled === "function") {
        setZoomAnimationEnabled(enabled);
    }
}

function syncSettingsUI() {
    document.querySelectorAll('#sound_list input[data-sound]').forEach(box => {
        box.checked = isSoundEnabled(box.dataset.sound);
    });
    const zoomToggle = document.getElementById("zoom_animation_toggle");
    if (zoomToggle) {
        zoomToggle.checked = typeof zoomAnimationEnabled !== "undefined" ? zoomAnimationEnabled : true;
    }
    const activeTheme = currentThemeId === "custom" ? customTheme : getPresetTheme(currentThemeId);
    if (currentThemeId !== "custom" && !THEME_KEYS.every(key => pickerTheme[key] === activeTheme[key])) {
        fillThemePickers(activeTheme);
    }
    updateThemeCards();
}

buildSoundList();
buildThemeGrid();
if (currentThemeId === "custom") {
    fillThemePickers(customTheme);
    applyThemeColors(customTheme);
} else {
    const preset = getPresetTheme(currentThemeId);
    fillThemePickers(preset);
    applyThemeColors(preset);
}
const zoomToggleInit = document.getElementById("zoom_animation_toggle");
if (zoomToggleInit) {
    zoomToggleInit.checked = typeof zoomAnimationEnabled !== "undefined" ? zoomAnimationEnabled : true;
}
