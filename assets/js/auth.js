const authForm = document.querySelector("#auth-form");
const notice = document.querySelector("#notice");
const isRegistration = Boolean(document.querySelector("#fullname"));
const password = document.querySelector("#password");
const confirmPassword = document.querySelector("#confirm-password");
const strengthMeter = document.querySelector(".password-strength");

function showNotice(message) {
  notice.textContent = message;
  notice.classList.add("is-visible");
}

document.querySelectorAll("[data-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.toggle);
    const isVisible = input.type === "text";
    input.type = isVisible ? "password" : "text";
    button.textContent = isVisible ? "Lihat" : "Sembunyikan";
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
  showNotice(
    isRegistration
      ? "Formulir valid, tetapi pendaftaran belum terhubung ke server. Data tidak disimpan."
      : "Login belum terhubung ke server. Data tidak dikirim atau disimpan."
  );
});

document.querySelector("#forgot-link")?.addEventListener("click", () => {
  showNotice("Fitur pemulihan kata sandi belum tersedia.");
});
