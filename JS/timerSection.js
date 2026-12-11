const progressBar = document.querySelector(".progress-bar");

// Helper to update ring progress (CSS conic-gradient via --p variable)
function setProgress(percent) {
  progressBar.style.setProperty("--p", percent);
  progressBar.setAttribute("aria-valuenow", Math.round(percent));
}

// --- 3. Timer Logic ---
let timerInterval = null;
let totalTime = 25 * 60;
let timeLeft = totalTime;
let isRunning = false;

const display = document.querySelector(".time");
const modeLabel = document.querySelector(".mode");
const toggleBtn = document.querySelector(".btn-start");
const toggleBtnContent = document.querySelector(".btn-start-content");
const resetBtn = document.querySelector(".btn-restart");
const modeBtns = document.querySelectorAll(".btn-timer");
const variantBtns = document.querySelectorAll(
  ".timer-section > .variant-btn-container .variant-btn",
);

document.addEventListener("custom-time-accepted", (event) => {
  totalTime = event.detail * 60;
  resetTimer();
});

// Mode configurations
const modes = {
  Focus: { time: 25 },
  "Short break": { time: 5 },
  "Long break": { time: 15 },
};

function updateDisplay() {
  const hasHours = totalTime >= 3600;
  if (hasHours) {
    const h = Math.floor(timeLeft / 3600);
    const m = Math.floor((timeLeft % 3600) / 60);
    const s = timeLeft % 60;
    display.innerText = `${h < 10 ? "0" : ""}${h}:${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
    display.style.fontSize = "36px";
  } else {
    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;
    display.innerText = `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
  }

  // Calculate percentage for ring
  const percent = (timeLeft / totalTime) * 100;
  setProgress(percent);

  // Update browser tab title
  document.title = `${display.innerText} - ${modeLabel.innerText}`;
}

function toggleTimer() {
  if (isRunning) {
    // Pause
    clearInterval(timerInterval);
    isRunning = false;
    toggleBtn.classList.remove("active");
    toggleBtnContent.innerText = "Start";
  } else {
    // Start
    isRunning = true;
    toggleBtnContent.innerText = "Pause";
    toggleBtn.classList.add("active");

    timerInterval = setInterval(() => {
      if (timeLeft > 0) {
        timeLeft--;
        updateDisplay();
      } else {
        // Time's up
        clearInterval(timerInterval);
        isRunning = false;
        toggleBtn.classList.remove("active");
        toggleBtnContent.innerText = "Start";
        alert("Focus Session Complete!");
      }
    }, 1000);
  }
}

function resetTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  toggleBtn.classList.remove("active");
  timeLeft = totalTime;
  toggleBtnContent.innerText = "Start";
  updateDisplay();
}

// Timer Event Listeners
toggleBtn.addEventListener("click", toggleTimer);
resetBtn.addEventListener("click", resetTimer);

// Mode buttons (Focus / Short / Long)
modeBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    // Switch Active UI
    modeBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const modeName = btn.textContent.trim();
    const mode = modes[modeName];
    if (mode) {
      totalTime = mode.time * 60;
      modeLabel.innerText = modeName.toUpperCase();
    }
    resetTimer();
  });
});

// Time variant buttons (15 min / 25 min / 45 min / Own time)
variantBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    // Switch Active UI
    variantBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const text = btn.textContent.trim();
    if (text === "Own time") {
      document.dispatchEvent(new Event("open-custom-time-modal"));
    } else {
      const mins = parseInt(text);
      if (!isNaN(mins)) {
        totalTime = mins * 60;
        resetTimer();
      }
    }
  });
});

setProgress(100);
