// --- Timer Logic ---
const progressBar = document.querySelector(".progress-bar");
const audio = new Audio("./sounds/timer.mp3");
const countPomodoro = document.querySelector("#counter-pomodoro");
const countBreak = document.querySelector("#counter-break");
const display = document.querySelector(".time");
const modeLabel = document.querySelector(".mode");
const toggleBtn = document.querySelector(".btn-start");
const toggleBtnContent = document.querySelector(".btn-start-content");
const resetBtn = document.querySelector(".btn-restart");
const modeBtns = document.querySelectorAll(".btn-timer");
const variantBtns = document.querySelectorAll(
  ".timer-section > .variant-btn-container .variant-btn",
);

const modes = {
  // Mode configurations
  Focus: { time: 25 },
  Break: { time: 10 },
};

let timerInterval = null;
let endTime = null;
let totalTime = 25 * 60;
let timeLeft = totalTime;
let isRunning = false;

audio.preload = "none";

let savedCounts = {};
try {
  savedCounts = JSON.parse(localStorage.getItem("Count") || "{}");
} catch (err) {
  console.warn("Can't read Count from LocalStorage:", err);
}

let pomodoroCount =
  Number(countPomodoro.textContent) || Number(savedCounts.focus) || 0;
let breakCount =
  Number(countBreak.textContent) || Number(savedCounts.break) || 0;

countPomodoro.textContent = pomodoroCount;
countBreak.textContent = breakCount;

// Helper to update ring progress (CSS conic-gradient via --p variable)
function setProgress(percent) {
  progressBar.style.setProperty("--p", percent);
  progressBar.setAttribute("aria-valuenow", Math.round(percent));
}

function setActiveVariant(activeBtn = null) {
  variantBtns.forEach((b) => b.classList.remove("active"));
  if (activeBtn) activeBtn.classList.add("active");
}

document.addEventListener("custom-time-accepted", (event) => {
  totalTime = event.detail * 60;
  const ownTimeBtn = [...variantBtns].find(
    (b) => b.textContent.trim() === "Own time",
  );
  setActiveVariant(ownTimeBtn);
  resetTimer();
});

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
    display.style.fontSize = "";
  }

  const percent = (timeLeft / totalTime) * 100; // Calculate percentage for ring
  setProgress(percent);

  document.title = `${display.innerText} - ${modeLabel.innerText}`; // Update browser tab title
}

function saveCount() {
  const count = {
    focus: countPomodoro.textContent,
    break: countBreak.textContent,
  };
  try {
    localStorage.setItem("Count", JSON.stringify(count));
  } catch (err) {
    console.warn("Can't save Count to LocalStorage:", err);
  }
}

function tick() {
  timeLeft = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
  updateDisplay();

  if (timeLeft === 0) {
    clearInterval(timerInterval);
    timerInterval = null;
    endTime = null;
    isRunning = false;
    toggleBtn.classList.remove("active");
    toggleBtnContent.innerText = "Start";

    const currentMode = modeLabel.innerText.trim().toUpperCase();
    if (currentMode === "FOCUS") {
      pomodoroCount++;
      countPomodoro.textContent = pomodoroCount;
    } else if (currentMode === "BREAK") {
      breakCount++;
      countBreak.textContent = breakCount;
    }
    saveCount();

    audio.volume = 0.75;
    audio.play().catch((err) => {
      console.warn("Can't load finish audio:", err);
    });
  }
}
function toggleTimer() {
  if (isRunning) {
    clearInterval(timerInterval);
    timerInterval = null;
    timeLeft = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
    endTime = null;
    isRunning = false;
    toggleBtn.classList.remove("active");
    toggleBtnContent.innerText = "Start";
    updateDisplay();
  } else {
    // Start / Resume
    if (timeLeft <= 0) timeLeft = totalTime;
    isRunning = true;
    endTime = Date.now() + timeLeft * 1000;
    toggleBtnContent.innerText = "Pause";
    toggleBtn.classList.add("active");

    timerInterval = setInterval(tick, 250);
  }
}

function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  endTime = null;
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
    modeBtns.forEach((b) => {
      b.classList.remove("active"); // Switch Active UI
      b.setAttribute("aria-pressed", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-pressed", "true");

    const modeName = btn.textContent.trim();
    const mode = modes[modeName];
    if (mode) {
      totalTime = mode.time * 60;
      modeLabel.innerText = modeName.toUpperCase();

      const matchingBtn = [...variantBtns].find(
        (b) => parseInt(b.textContent) === mode.time,
      );
      setActiveVariant(matchingBtn);
    }
    resetTimer();
  });
});

// Time variant buttons (15 min / 25 min / 45 min / Own time)
variantBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const text = btn.textContent.trim();
    if (text === "Own time") {
      document.dispatchEvent(new Event("open-custom-time-modal"));
      return;
    }

    setActiveVariant(btn);
    const mins = parseInt(text);
    if (!isNaN(mins)) {
      totalTime = mins * 60;
      resetTimer();
    }
  });
});

setProgress(100);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && isRunning) tick();
});
