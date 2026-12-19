import { soundsData } from "./db.js";
import { WeatherEffects } from "./weatherEffects.js";

// --- Mixer Logic & Audio Handling ---
const grid = document.getElementById("sounds-grid");
const audioPlayers = {};
const weatherEffects = new WeatherEffects();
let savedState = {};

try {
  savedState = JSON.parse(localStorage.getItem("focusMixerState")) || {};
} catch (err) {
  console.warn("Can't read focusMixerState from localStorage:", err);
}

function updateWeatherEffects() {
  const getActiveVolume = (soundId) => {
    const card = document.querySelector(`[data-sound-id="${soundId}"]`);
    return card?.classList.contains("active")
      ? Number(card.querySelector(".volume-slider").value)
      : 0;
  };

  weatherEffects.update({
    rain: getActiveVolume("rain"),
    beach: getActiveVolume("beach"),
    river: getActiveVolume("river"),
    forest: getActiveVolume("forest"),
    fire: getActiveVolume("fire"),
    keyboard: getActiveVolume("keyboard"),
    thunder: getActiveVolume("thunder"),
  });
}

function updateProgress(el) {
  const min = Number(el.min) || 0;
  const max = Number(el.max) || 100;
  const val = Number(el.value);
  const percent = ((val - min) / (max - min)) * 100;
  el.style.setProperty("--progress", `${percent}%`);
}

export function initMixer() {
  soundsData.forEach((sound) => {
    // Create Audio object with local path
    const audio = new Audio(sound.src);
    audio.loop = true;
    audio.preload = "none";
    audioPlayers[sound.id] = audio;

    // Restore user settings
    const userSetting = savedState[sound.id] || { vol: 0.5, active: false };
    audio.volume = userSetting.vol;

    // Create HTML Card
    const card = document.createElement("div");
    card.className = `sound-card ${userSetting.active ? "active" : ""}`;
    card.dataset.soundId = sound.id;

    // If icon is a file path, render as a masked div (colorable via CSS);
    // otherwise render as text (emoji)
    const isSvg = sound.icon.includes(".");
    const iconHtml = isSvg
      ? `<div class="card-icon" style="-webkit-mask: url('${sound.icon}') no-repeat center / contain; mask: url('${sound.icon}') no-repeat center / contain;"></div>`
      : `<span class="card-icon card-icon--emoji">${sound.icon}</span>`;

    card.innerHTML = `
            <button type="button" class="card-toggle" aria-pressed="${userSetting.active}">
              <div class="card-header">
                  <div class="icon-container">
                      ${iconHtml}
                  </div>
                  <span class="card-name">${sound.name}</span>
              </div>
            </button>
          
            <input type="range" aria-label="${sound.name} volume" class="volume-slider" min="0" max="1" step="0.01" value="${userSetting.vol}">
        `;

    const toggleBtn = card.querySelector(".card-toggle");
    const setCardActive = (active) => {
      card.classList.toggle("active", active);
      toggleBtn.setAttribute("aria-pressed", String(active));
    };

    // Handle Autoplay policy
    if (userSetting.active) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((error) => {
          console.log("Autoplay prevented. User interaction required.");
          setCardActive(false);
          updateWeatherEffects();
        });
      }
    }

    // Toggle Sound on Card Click
    card.addEventListener("click", (e) => {
      // Ignore click if target is the slider
      if (e.target.type === "range") return;

      const isActive = !card.classList.contains("active");
      setCardActive(isActive);
      if (isActive) {
        playAudio(audio, card);
      } else {
        audio.pause();
      }
      updateWeatherEffects();
      saveState();
    });

    // Handle Volume Slider
    const slider = card.querySelector("input");
    slider.addEventListener("input", (e) => {
      const vol = Number(e.target.value);
      audio.volume = vol;
      updateProgress(slider);
      if (vol > 0) {
        setCardActive(true);
        playAudio(audio, card);
      } else {
        setCardActive(false);
        audio.pause();
      }
      updateWeatherEffects();
      saveState();
    });

    // Stop bubbling
    slider.addEventListener("click", (e) => e.stopPropagation());
    updateProgress(slider);

    grid.appendChild(card);
  });
  updateWeatherEffects();
}

function setCardState(card, active) {
  card.classList.toggle("active", active);
  const toggleBtn = card.querySelector(".card-toggle");
  if (toggleBtn) toggleBtn.setAttribute("aria-pressed", String(active));
}

function getCard(soundId) {
  return grid.querySelector(`[data-sound-id="${soundId}"]`);
}

function saveState() {
  const state = {};
  soundsData.forEach((sound) => {
    const card = getCard(sound.id);
    if (!card) return;
    const slider = card.querySelector("input");

    state[sound.id] = {
      active: card.classList.contains("active"),
      vol: slider.value,
    };
  });
  try {
    localStorage.setItem("focusMixerState", JSON.stringify(state));
  } catch (err) {
    console.warn("Can't save focusMixerState to localStorage:", err);
  }
}

// --- Sound Preset Logic ---
const presetBtns = document.querySelectorAll(
  ".sound-variants .variant-btn:not(.variant-btn-reset)",
);
const resetSoundsBtn = document.querySelector(".variant-btn-reset");

const presets = {
  "Sunny Grove": { forest: 0.35, river: 0.2, bird: 0.25 },
  "Rainy Study": { river: 0.3, keyboard: 0.15 },
  "Thunderstorm and Fireplace": {
    rain: 0.25,
    thunder: 0.35,
    fire: 0.4,
  },
};
function playAudio(audio, card) {
  if (!audio.paused) return;

  const playPromise = audio.play();
  if (playPromise !== undefined) {
    playPromise.catch((err) => {
      console.warn("Audio play prevented:", err);
      setCardState(card, false);
      updateWeatherEffects();
      saveState();
    });
  }
}
function activatePreset(presetName) {
  const preset = presets[presetName];
  if (!preset) return;

  stopAllSounds(); // Stop all sounds first

  soundsData.forEach((sound) => {
    // Activate only sounds in the preset
    const card = getCard(sound.id);
    const audio = audioPlayers[sound.id];
    if (!card || !audio) return;

    if (Object.hasOwn(preset, sound.id)) {
      const volume = preset[sound.id];
      const slider = card.querySelector(".volume-slider");

      setCardState(card, true);
      slider.value = volume;
      audio.volume = volume;
      playAudio(audio, card);
      updateProgress(slider);
    }
  });
  updateWeatherEffects();
  saveState();
}

function stopAllSounds() {
  soundsData.forEach((sound) => {
    const card = getCard(sound.id);
    const audio = audioPlayers[sound.id];
    if (!card || !audio) return;
    setCardState(card, false);
    audio.pause();
    audio.currentTime = 0;
  });
  saveState();
}

presetBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    presetBtns.forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-pressed", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-pressed", "true");
    activatePreset(btn.textContent.trim());
  });
});

if (resetSoundsBtn) {
  resetSoundsBtn.addEventListener("click", () => {
    presetBtns.forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-pressed", "false");
    });
    stopAllSounds();

    soundsData.forEach((sound) => {
      const card = getCard(sound.id);
      if (!card) return;
      const slider = card.querySelector(".volume-slider");
      slider.value = 0;
      audioPlayers[sound.id].volume = 0;
      updateProgress(slider);
    });

    updateWeatherEffects();
    saveState();
  });
}
