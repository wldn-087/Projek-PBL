const authForm = document.querySelector("#auth-form");
const isRegistration = Boolean(document.querySelector("#fullname"));
const password = document.querySelector("#password");
const confirmPassword = document.querySelector("#confirm-password");
const strengthMeter = document.querySelector(".password-strength");

function showAlert(message) {
  window.alert(message);
}

document.querySelectorAll("[data-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.toggle);
    const isVisible = input.type === "text";
    input.type = isVisible ? "password" : "text";
    button.dataset.state = isVisible ? "hidden" : "visible";
    const icon = button.querySelector("i");
    icon.classList.toggle("bi-eye-slash-fill", isVisible);
    icon.classList.toggle("bi-eye-fill", !isVisible);
    button.setAttribute("aria-pressed", String(!isVisible));
    button.setAttribute(
      "aria-label",
      `${isVisible ? "Tampilkan" : "Sembunyikan"} ${input.labels[0].textContent.toLowerCase()}`
    );
  });
});

if (isRegistration) {
  const updateConfirmation = () => {
    confirmPassword.setCustomValidity(
      confirmPassword.value && confirmPassword.value !== password.value
        ? "Konfirmasi kata sandi tidak sama."
        : ""
    );
  };

  const updateStrength = () => {
    const value = password.value;
    if (!value) {
      delete strengthMeter.dataset.strength;
      return;
    }

    const score = [
      value.length >= 8,
      /[A-Z]/.test(value) && /[a-z]/.test(value),
      /\d/.test(value) || /[^A-Za-z0-9]/.test(value)
    ].filter(Boolean).length;

    strengthMeter.dataset.strength = score < 2 ? "weak" : score === 2 ? "medium" : "strong";
  };

  password.addEventListener("input", () => {
    updateStrength();
    updateConfirmation();
  });
  confirmPassword.addEventListener("input", updateConfirmation);
}

authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (isRegistration) {
    var fullNameInput = document.querySelector("#fullname");
    if (fullNameInput) {
      localStorage.setItem("siaplulusFullName", fullNameInput.value.trim());
      localStorage.setItem("siaplulusUserName", fullNameInput.value.trim());
    }
    const levelInput = document.querySelector("#level");
    if (levelInput) localStorage.setItem("siaplulusLevel", levelInput.value);
  }
  window.location.href = isRegistration ? "login.html" : "siswa/dashboard.html";
});

document.querySelector("#forgot-link")?.addEventListener("click", () => {
  showAlert("Fitur pemulihan kata sandi belum tersedia.");
});
