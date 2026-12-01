(function () {
  "use strict";

  var userName = (
    localStorage.getItem("siaplulusUserName") ||
    localStorage.getItem("siaplulusFullName") ||
    "Siswa SiapLulus"
  ).trim();
  var fullName = (
    localStorage.getItem("siaplulusFullName") ||
    userName
  ).trim();
  var initials = userName.split(/\s+/).filter(Boolean).slice(0, 2)
    .map(function (part) { return part.charAt(0).toUpperCase(); }).join("") || "S";

  document.querySelectorAll("[data-user-name]").forEach(function (element) {
    element.textContent = userName;
    element.title = userName;
  });
  document.querySelectorAll("[data-user-initials]").forEach(function (element) {
    element.textContent = initials;
  });

  var greetingName = document.querySelector("[data-siswa-name]");
  if (greetingName) greetingName.textContent = fullName.split(/\s+/)[0] || "Siswa";

  document.addEventListener("click", function (event) {
    var toggle = event.target.closest && event.target.closest(".app-user-menu-toggle");
    var menu = document.querySelector(".app-user-menu");
    if (toggle && menu) {
      event.stopPropagation();
      var open = menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    } else if (menu) {
      menu.classList.remove("open");
      var activeToggle = menu.querySelector(".app-user-menu-toggle");
      if (activeToggle) activeToggle.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      var menu = document.querySelector(".app-user-menu");
      var toggle = menu ? menu.querySelector(".app-user-menu-toggle") : null;
      if (menu) menu.classList.remove("open");
      if (toggle) {
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    }
  });

  document.querySelectorAll(".app-logout, .app-dropdown-logout").forEach(function (link) {
    link.addEventListener("click", function () {
      localStorage.removeItem("siaplulusRole");
    });
  });
})();
