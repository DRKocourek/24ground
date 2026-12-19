const SOUND_FILES = {
    atis_notification: "sfx/atis_notification.mp3",
    atc_online: "sfx/atc_online.mp3",
    atc_offline: "sfx/atc_offline.mp3",
    emergency_alert: "sfx/emergency_alert.mp3",
    error: "sfx/error.mp3",
    runway_warning: "sfx/runway_warning.mp3"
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
        //checks if the particular audio file is playing and if true stops and resets playback time
        const stopAudio = !audio.paused && !audio.ended && (audio.pause(), audio.currentTime=0);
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
