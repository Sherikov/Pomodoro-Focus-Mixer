const closeModal = document.querySelector("#closeModal");
const modal = document.querySelector("#modal");
const increaseBtn = document.querySelector(".increase");
const decreaseBtn = document.querySelector(".decrease");
const modalInput = document.querySelector("#modal-input");
const acceptBtn = document.querySelector(".accept-btn");
const cancelBtn = document.querySelector(".cancel-btn");
const appRoot = document.querySelector(".app-container");
let previousFocus = null;

document.addEventListener("open-custom-time-modal", () => {
  previousFocus = document.activeElement;
  appRoot.inert = true;
  modal.classList.remove("hidden");
  modalInput.focus();
  modalInput.select();
});

function close() {
  modal.classList.add("hidden");
  appRoot.inert = false;
  if (previousFocus && typeof previousFocus.focus === "function") {
    previousFocus.focus();
    previousFocus = null;
  }
}
closeModal.addEventListener("click", close);

modal.addEventListener("click", (event) => { // close modal by clicking on screen around modal
  if (event.target === modal) {
    close();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.classList.contains("hidden")) { // close modal by pressing Ecs button
    close();
  }
});

increaseBtn.addEventListener("click", () => {
  let val = parseInt(modalInput.value) || 25;
  modalInput.value = Math.min(999, val + 5);
});

decreaseBtn.addEventListener("click", () => {
  let val = parseInt(modalInput.value) || 25;
  if (val > 5) {
    modalInput.value = val - 5;
  }
});

function submitCustomTime() {
  const mins = Number(modalInput.value);
  if (!Number.isFinite(mins) || mins < 5) {
    modalInput.setCustomValidity("Enter a duration of at least 5 minutes.");
    modalInput.reportValidity();
    return;
  }
  if (mins > 999) {
    modalInput.setCustomValidity("Enter a duration of 999 minutes or less.");
    modalInput.reportValidity();
    return;
  }

  modalInput.setCustomValidity("");
  document.dispatchEvent(
    new CustomEvent("custom-time-accepted", { detail: mins }),
  );
  close();
}


cancelBtn.addEventListener("click", close);   
acceptBtn.addEventListener("click", (event) => {  
  event.preventDefault();
  submitCustomTime();
});

modalInput.addEventListener("keydown", (event) => {  // submit input value by pressing Enter button
  if (event.key === "Enter") {
    event.preventDefault();
    submitCustomTime();
  }
});

modalInput.addEventListener("input", () => {
  modalInput.setCustomValidity("");
});
