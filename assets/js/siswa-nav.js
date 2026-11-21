/* Navigasi siswa bersama: sidebar desktop, bottom nav mobile, dan topbar. */
(function () {
  "use strict";

  var ICON = {
    dashboard: "bi-speedometer2",
    materi: "bi-book",
    latihan: "bi-ui-checks",
    diskusi: "bi-chat-dots",
    progress: "bi-bar-chart-line",
    logout: "bi-box-arrow-right"
  };

  var ITEMS = [
    { id: "dashboard", label: "Dashboard", href: "dashboard.html", ready: true },
    { id: "materi", label: "Materi", href: "materi.html", ready: false },
    { id: "latihan", label: "Latihan Soal", short: "Latihan", href: "latihan.html", ready: false },
    { id: "diskusi", label: "Diskusi", href: "diskusi.html", ready: false },
    { id: "progress", label: "Progress", href: "progress.html", ready: false }
  ];

  function icon(id) {
    return '<i class="app-icon bi ' + ICON[id] + '" aria-hidden="true"></i>';
  }

  function link(item, active, className, text) {
    var isActive = item.id === active;
    var attrs = 'class="' + className + (isActive ? " active" : "") + (item.ready ? "" : " is-soon") + '"';
    attrs += ' href="' + (item.ready ? item.href : "#") + '"';
    if (isActive) attrs += ' aria-current="page"';
    if (!item.ready) attrs += ' aria-disabled="true" title="Segera hadir"';
    return "<a " + attrs + ">" + icon(item.id) + '<span class="app-label">' + text + "</span></a>";
  }

  function build(active) {
    var sidebarLinks = ITEMS.map(function (item) {
      return link(item, active, "app-link", item.label);
    }).join("");
    var bottomLinks = ITEMS.map(function (item) {
      return link(item, active, "app-tab", item.short || item.label);
    }).join("");

    return '<aside class="app-sidebar" aria-label="Menu siswa">' +
      '<a class="app-brand" href="dashboard.html" aria-label="SiapLulus, ke dashboard">' +
        '<img class="app-brand-mark" src="../assets/Icon.png" alt="" aria-hidden="true"><span>SiapLulus</span></a>' +
      '<p class="app-nav-label">MENU UTAMA</p>' +
      '<nav class="app-links" aria-label="Navigasi utama">' + sidebarLinks + "</nav>" +
      '<div class="app-bottom">' +
        '<a class="app-logout" href="../login.html" aria-label="Keluar dari SiapLulus">' +
          icon("logout") + "<span>Keluar</span></a>" +
      "</div>" +
      "</aside>" +
      '<nav class="app-tabs" aria-label="Menu siswa">' + bottomLinks + "</nav>";
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function topbar(title) {
    var fullName = (
      localStorage.getItem("siaplulusUserName") ||
      localStorage.getItem("siaplulusFullName") ||
      "Siswa SiapLulus"
    ).trim();
    var initials = fullName.split(/\s+/).filter(Boolean).slice(0, 2)
      .map(function (part) { return part.charAt(0).toUpperCase(); }).join("") || "S";

    return '<header class="app-topbar">' +
      '<div class="app-crumb">SiapLulus <span>/</span> <strong>' + escapeHTML(title) + "</strong></div>" +
      '<div class="app-top-right">' +
        '<span class="app-avatar" aria-hidden="true">' + escapeHTML(initials) + "</span>" +
        '<span class="app-user-name" title="' + escapeHTML(fullName) + '">' + escapeHTML(fullName) + "</span>" +
        '<div class="app-user-menu">' +
          '<button class="app-user-menu-toggle" type="button" aria-label="Menu akun" aria-expanded="false" aria-controls="app-user-dropdown">' +
            '<span class="app-mobile-avatar" aria-hidden="true">' + escapeHTML(initials) + "</span>" +
            '<i class="app-dropdown-chevron bi bi-chevron-down" aria-hidden="true"></i>' +
          "</button>" +
          '<div class="app-user-dropdown" id="app-user-dropdown" role="menu">' +
            '<span class="app-dropdown-name">' + escapeHTML(fullName) + "</span>" +
            '<a class="app-dropdown-logout" href="../login.html" role="menuitem">' + icon("logout") + "<span>Keluar</span></a>" +
          "</div>" +
        "</div>" +
      "</div>" +
      "</header>";
  }

  var nav = document.getElementById("siswa-nav");
  if (nav) nav.outerHTML = build(nav.getAttribute("data-active"));

  var top = document.getElementById("siswa-topbar");
  if (top) top.outerHTML = topbar(top.getAttribute("data-title") || "");

  var greetingName = document.querySelector("[data-siswa-name]");
  if (greetingName) {
    var fullName = (
      localStorage.getItem("siaplulusUserName") ||
      localStorage.getItem("siaplulusFullName") ||
      "Siswa SiapLulus"
    ).trim();
    greetingName.textContent = fullName.split(/\s+/)[0] || "Siswa";
  }

  document.addEventListener("click", function (event) {
    var linkElement = event.target.closest && event.target.closest("a.is-soon");
    if (linkElement) event.preventDefault();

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
      var toggle = menu && menu.querySelector(".app-user-menu-toggle");
      if (menu) menu.classList.remove("open");
      if (toggle) {
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    }
  });
})();
