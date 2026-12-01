(function () {
  "use strict";

  const authForm = document.querySelector("#auth-form");
  if (!authForm) return;

  const isRegistration = authForm.dataset.authMode === "register";
  const password = document.querySelector("#password");
  const confirmPassword = document.querySelector("#confirm-password");
  const strengthMeter = document.querySelector(".password-strength");

  if (!isRegistration) {
    const submitButton = authForm.querySelector('button[type="submit"]');
    const loadError = document.getElementById("data-load-error");
    submitButton.disabled = true;
    window.SiapLulusData.refresh()
      .then(function () {
        submitButton.disabled = false;
      })
      .catch(function (error) {
        loadError.hidden = false;
        loadError.textContent = "Data materi dan latihan gagal dimuat. Muat ulang halaman untuk mencoba lagi.";
        console.error("Gagal memuat data SiapLulus:", error);
      });
  }

  function togglePassword(button) {
    const input = document.getElementById(button.dataset.toggle);
    const isVisible = input.type === "text";
    input.type = isVisible ? "password" : "text";
    button.dataset.state = isVisible ? "hidden" : "visible";
    button.querySelector("i").classList.toggle("bi-eye-slash-fill", isVisible);
    button.querySelector("i").classList.toggle("bi-eye-fill", !isVisible);
    button.setAttribute("aria-pressed", String(!isVisible));
    button.setAttribute(
      "aria-label",
      `${isVisible ? "Tampilkan" : "Sembunyikan"} ${input.labels[0].textContent.toLowerCase()}`
    );
  }

  function updateConfirmation() {
    confirmPassword.setCustomValidity(
      confirmPassword.value && confirmPassword.value !== password.value
        ? "Konfirmasi kata sandi tidak sama."
        : ""
    );
  }

  function updateStrength() {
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
  }

  function register() {
    const fullName = document.querySelector("#fullname").value.trim();
    const userName = document.querySelector("#username").value.trim();
    localStorage.setItem("siaplulusFullName", fullName);
    localStorage.setItem("siaplulusUserName", userName);
    localStorage.setItem("siaplulusLevel", document.querySelector("#level").value);
    localStorage.setItem("siaplulusRole", "siswa");
    window.location.href = "login.html";
  }

  function login() {
    const identity = document.querySelector("#email").value.trim().toLocaleLowerCase("id");
    const isAdmin = ["admin", "admin@siaplulus.id"].includes(identity);
    const role = isAdmin ? "admin" : "siswa";
    const fullName = localStorage.getItem("siaplulusFullName") || "Seorang Siswa";
    const userName = localStorage.getItem("siaplulusUserName") || fullName;

    localStorage.setItem("siaplulusRole", role);
    localStorage.setItem("siaplulusUserName", isAdmin ? "Administrator" : fullName);
    window.location.href = isAdmin ? "admin/dashboard.html" : "siswa/dashboard.html";
  }

  document.querySelectorAll("[data-toggle]").forEach(function (button) {
    button.addEventListener("click", function () {
      togglePassword(button);
    });
  });

  if (isRegistration) {
    password.addEventListener("input", function () {
      updateStrength();
      updateConfirmation();
    });
    confirmPassword.addEventListener("input", updateConfirmation);
  }

  authForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (isRegistration) register();
    else login();
  });

  const forgotLink = document.querySelector("#forgot-link");
  if (forgotLink) {
    forgotLink.addEventListener("click", function () {
      window.alert("Fitur pemulihan kata sandi belum tersedia.");
    });
  }
})();
