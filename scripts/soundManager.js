const SOUND_FILES = {
    atis_notification: "sfx/atis_notification.wav",
    atc_online: "sfx/atc_online.wav",
    atc_offline: "sfx/atc_offline.wav",
    emergency_alert: "sfx/emergency_alert.wav",
    error: "sfx/error.wav",
    runway_warning: "sfx/runway_warning.wav"
};

function isSoundEnabled(key) {
    try {
        return localStorage.getItem("sound_" + key) !== "off";
    } catch (err) {
        return true;
    }
}

function setSoundEnabled(key, enabled) {
    try {
        localStorage.setItem("sound_" + key, enabled ? "on" : "off");
    } catch (err) {}
}

function playSound(key, audio) {
    if (!audio || !isSoundEnabled(key)) return;
    try {
        const result = audio.play();
        if (result && result.catch) result.catch(() => {});
    } catch (err) {}
}

function previewSound(key) {
    const file = SOUND_FILES[key];
    if (!file) return;
    try {
        const audio = new Audio(file);
        const result = audio.play();
        if (result && result.catch) result.catch(() => {});
    } catch (err) {}
}
