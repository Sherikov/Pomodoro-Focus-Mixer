import { soundsData } from "./db.js";
// --- 4. Mixer Logic & Audio Handling ---
const grid = document.getElementById("sounds-grid");
const audioPlayers = {};

const savedState = JSON.parse(localStorage.getItem("focusMixerState")) || {}; // Load state from LocalStorage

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
    audioPlayers[sound.id] = audio;

    // Restore user settings
    const userSetting = savedState[sound.id] || { vol: 0.5, active: false };
    audio.volume = userSetting.vol;

    // Create HTML Card
    const card = document.createElement("div");
    card.className = `sound-card ${userSetting.active ? "active" : ""}`;

    // If icon is a file path, render as a masked div (colorable via CSS);
    // otherwise render as text (emoji)
    const isSvg = sound.icon.includes(".");
    const iconHtml = isSvg
      ? `<div class="card-icon" style="-webkit-mask: url('${sound.icon}') no-repeat center / contain; mask: url('${sound.icon}') no-repeat center / contain;"></div>`
      : `<span class="card-icon card-icon--emoji">${sound.icon}</span>`;

    card.innerHTML = `
            <div class="card-header">
                <div class="icon-container">
                    ${iconHtml}
                </div>
                <span class="card-name">${sound.name}</span>
            </div>
          
            <input type="range" class="volume-slider" min="0" max="1" step="0.01" value="${userSetting.vol}">
        `;

    // Handle Autoplay policy
    if (userSetting.active) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((error) => {
          console.log("Autoplay prevented. User interaction required.");
          card.classList.remove("active");
        });
      }
    }

    // Toggle Sound on Card Click
    card.addEventListener("click", (e) => {
      // Ignore click if target is the slider
      if (e.target.type === "range") return;

      const isActive = card.classList.toggle("active");
      if (isActive) {
        audio.play();
      } else {
        audio.pause();
      }
      saveState();
    });

    // Handle Volume Slider

    const slider = card.querySelector("input");
    slider.addEventListener("input", (e) => {
      const vol = e.target.value;
      audio.volume = vol;
      updateProgress(slider);
      saveState();
    });

    // Stop bubbling
    slider.addEventListener("click", (e) => e.stopPropagation());
    updateProgress(slider);

    grid.appendChild(card);
  });
}

function saveState() {
  const state = {};
  soundsData.forEach((sound) => {
    const index = soundsData.indexOf(sound);
    const card = document.querySelectorAll(".sound-card")[index];
    const slider = card.querySelector("input");

    state[sound.id] = {
      active: card.classList.contains("active"),
      vol: slider.value,
    };
  });
  localStorage.setItem("focusMixerState", JSON.stringify(state));
}

// --- 5. Sound Preset Logic ---
const presetBtns = document.querySelectorAll(".sound-variants .variant-btn");
const resetSoundsBtn = document.querySelector(".variant-btn-reset");

const presets = {
  "Sunny Grove": { forest: 0.35, river: 0.2 },
  "Rainy Study": { river: 0.3, keyboard: 0.15 },
  "Thunderstorm and Fireplace": {
    rain: 0.25,
    fire: 0.4,
  },
};

function activatePreset(presetName) {
  const preset = presets[presetName];
  if (!preset) return;

  // Stop all sounds first
  stopAllSounds();

  // Activate only sounds in the preset
  const cards = document.querySelectorAll(".sound-card");
  soundsData.forEach((sound, index) => {
    const card = cards[index];
    const audio = audioPlayers[sound.id];

    if (Object.hasOwn(preset, sound.id)) {
      const volume = preset[sound.id];
      const slider = card.querySelector(".volume-slider");

      card.classList.add("active");
      slider.value = volume;
      audio.volume = volume;
      audio.play();
      updateProgress(slider);
    }
  });
  saveState();
}

function stopAllSounds() {
  const cards = document.querySelectorAll(".sound-card");
  soundsData.forEach((sound, index) => {
    const card = cards[index];
    const audio = audioPlayers[sound.id];
    card.classList.remove("active");
    audio.pause();
    audio.currentTime = 0;
  });
  saveState();
}

presetBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    presetBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activatePreset(btn.textContent.trim());
  });
});

if (resetSoundsBtn) {
  resetSoundsBtn.addEventListener("click", () => {
    presetBtns.forEach((b) => b.classList.remove("active"));
    stopAllSounds();

    soundsData.forEach((sound, index) => {
      const slider = document.querySelectorAll(".volume-slider")[index];
      slider.value = 0;
      audioPlayers[sound.id].volume = 0;
      updateProgress(slider);
    });

    saveState();
  });
}
