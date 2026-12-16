const closeModal = document.querySelector("#closeModal");
const modal = document.querySelector("#modal");
const increaseBtn = document.querySelector(".increase");
const decreaseBtn = document.querySelector(".decrease");
const modalInput = document.querySelector("#modal-input");
const acceptBtn = document.querySelector(".accept-btn");
const cancelBtn = document.querySelector(".cancel-btn");
const appRoot = document.querySelector(".app-container");

document.addEventListener("open-custom-time-modal", () => {
  appRoot.inert = true;
  modal.classList.remove("hidden");
});

function close() {
  modal.classList.add("hidden");
  appRoot.inert = false;
}
closeModal.addEventListener("click", close);

modal.addEventListener("click", (event) => {
  if (event.target === modal) {
    close();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.classList.contains("hidden")) {
    close();
  }
});

increaseBtn.addEventListener("click", () => {
  let val = parseInt(modalInput.value) || 25;
  modalInput.value = val + 5;
});

decreaseBtn.addEventListener("click", () => {
  let val = parseInt(modalInput.value) || 25;
  if (val > 5) {
    modalInput.value = val - 5;
  }
});

cancelBtn.addEventListener("click", close);
acceptBtn.addEventListener("click", (event) => {
  event.preventDefault();

  const mins = Number(modalInput.value);
  if (!Number.isFinite(mins) || mins < 5) {
    modalInput.setCustomValidity("Enter a duration of at least 5 minutes.");
    modalInput.reportValidity();
    return;
  }

  modalInput.setCustomValidity("");
  document.dispatchEvent(
    new CustomEvent("custom-time-accepted", { detail: mins }),
  );
  close();
});

modalInput.addEventListener("input", () => {
  modalInput.setCustomValidity("");
});
