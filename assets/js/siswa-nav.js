/* Navigasi siswa bersama: sidebar desktop, bottom nav mobile, dan topbar. */
(function () {
  "use strict";

  var ICON = {
    dashboard: '<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',
    materi: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6"/>',
    latihan: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/>',
    diskusi: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    progress: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'
  };

  var ITEMS = [
    { id: "dashboard", label: "Dashboard", href: "dashboard.html", ready: true },
    { id: "materi", label: "Materi", href: "materi.html", ready: false },
    { id: "latihan", label: "Latihan Soal", short: "Latihan", href: "latihan.html", ready: false },
    { id: "diskusi", label: "Diskusi", href: "diskusi.html", ready: false },
    { id: "progress", label: "Progress", href: "progress.html", ready: false }
  ];

  function svg(id) {
    return '<svg class="su-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[id] + '</svg>';
  }

  function link(item, active, className, text) {
    var isActive = item.id === active;
    var attrs = 'class="' + className + (isActive ? " active" : "") + (item.ready ? "" : " is-soon") + '"';
    attrs += ' href="' + (item.ready ? item.href : "#") + '"';
    if (isActive) attrs += ' aria-current="page"';
    if (!item.ready) attrs += ' aria-disabled="true" title="Segera hadir"';
    return "<a " + attrs + ">" + svg(item.id) + '<span class="su-label">' + text + "</span></a>";
  }

  function build(active) {
    var sidebarLinks = ITEMS.map(function (item) {
      return link(item, active, "su-link", item.label);
    }).join("");
    var bottomLinks = ITEMS.map(function (item) {
      return link(item, active, "su-tab", item.short || item.label);
    }).join("");

    return '<aside class="su-sidebar" aria-label="Menu siswa">' +
      '<a class="su-brand" href="dashboard.html" aria-label="SiapLulus, ke dashboard">' +
        '<span class="su-brand-mark" aria-hidden="true">S</span><span>SiapLulus</span></a>' +
      '<p class="su-nav-label">MENU UTAMA</p>' +
      '<nav class="su-links" aria-label="Navigasi utama">' + sidebarLinks + "</nav>" +
      '<div class="su-bottom">' +
        '<a class="su-logout" href="../login.html" aria-label="Keluar dari SiapLulus">' +
          '<span aria-hidden="true">↪</span><span>Keluar</span></a>' +
      "</div>" +
      "</aside>" +
      '<nav class="su-tabs" aria-label="Menu siswa">' + bottomLinks + "</nav>";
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

    return '<header class="su-topbar">' +
      '<div class="su-crumb">SiapLulus <span>/</span> <strong>' + escapeHTML(title) + "</strong></div>" +
      '<div class="su-top-right"><span class="su-dot"></span><span class="su-top-text">Semangat belajarnya!</span>' +
        '<span class="su-avatar" aria-hidden="true">' + escapeHTML(initials) + "</span>" +
        '<span class="su-user-name" title="' + escapeHTML(fullName) + '">' + escapeHTML(fullName) + "</span>" +
        '<a class="su-mobile-logout" href="../login.html" aria-label="Keluar dari SiapLulus" title="Keluar">' +
          '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>' +
          "</svg>" +
        "</a>" +
      "</div>" +
      "</header>";
  }

  var nav = document.getElementById("siswa-nav");
  if (nav) nav.outerHTML = build(nav.getAttribute("data-active"));

  var top = document.getElementById("siswa-topbar");
  if (top) top.outerHTML = topbar(top.getAttribute("data-title") || "");

  document.addEventListener("click", function (event) {
    var linkElement = event.target.closest && event.target.closest("a.is-soon");
    if (linkElement) event.preventDefault();
  });
})();
