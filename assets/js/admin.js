(function () {
  "use strict";

  if (localStorage.getItem("siaplulusRole") !== "admin") {
    window.location.href = "../login.html";
    return;
  }

  var TEACHER_KEY = "siaplulusTeachers";
  var items = [
    { id: "dashboard", label: "Dashboard", icon: "bi-speedometer2" },
    { id: "materi", label: "Materi", icon: "bi-book" },
    { id: "soal", label: "Soal", icon: "bi-ui-checks" },
    { id: "progress", label: "Progress", icon: "bi-bar-chart-line" },
    { id: "pengajar", label: "Pengajar", icon: "bi-person-badge" }
  ];

  function currentPanel() {
    return location.hash.replace("#", "") || "dashboard";
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function renderNavigation() {
    var active = currentPanel();
    var desktop = document.getElementById("admin-nav");
    var mobile = document.getElementById("admin-tabs");

    desktop.innerHTML = items.map(function (item) {
      return '<a class="app-link ' + (item.id === active ? "active" : "") + '" href="#' + item.id + '">' +
        '<i class="app-icon bi ' + item.icon + '" aria-hidden="true"></i><span>' + item.label + "</span></a>";
    }).join("");

    mobile.innerHTML = items.map(function (item) {
      return '<a class="app-tab ' + (item.id === active ? "active" : "") + '" href="#' + item.id + '">' +
        '<i class="app-icon bi ' + item.icon + '" aria-hidden="true"></i><span class="app-label">' + item.label + "</span></a>";
    }).join("");
  }

  function renderPanel() {
    var active = currentPanel();
    var valid = items.some(function (entry) { return entry.id === active; });
    if (!valid) active = "dashboard";
    document.querySelectorAll("[data-panel]").forEach(function (panel) {
      var visible = panel.dataset.panel === active;
      panel.hidden = !visible;
    });
    var item = items.find(function (entry) { return entry.id === active; });
    document.getElementById("admin-page-title").textContent = item ? item.label : "Dashboard";
    renderNavigation();
  }

  function seedTeachers() {
    return [
      { name: "Hana Puspita, S.Pd.", subject: "Bahasa Inggris", active: true },
      { name: "Budi Santoso, M.Pd.", subject: "Matematika", active: true },
      { name: "Rina Kartika, S.Pd.", subject: "IPA", active: true },
      { name: "Dimas Prasetyo, S.Pd.", subject: "IPS", active: true },
      { name: "Sinta Maharani, S.Pd.", subject: "Bahasa Indonesia", active: true },
      { name: "Arif Nugraha, S.Pd.", subject: "Matematika", active: true },
      { name: "Yuni Astuti, S.Pd.", subject: "IPA", active: true },
      { name: "Fajar Ramadhan, S.Pd.", subject: "Bahasa Inggris", active: true },
      { name: "Maya Putri, S.Pd.", subject: "IPS", active: true },
      { name: "Eko Wibowo, S.Pd.", subject: "Matematika", active: false },
      { name: "Linda Kusuma, S.Pd.", subject: "Bahasa Indonesia", active: true },
      { name: "Andi Saputra, S.Pd.", subject: "IPA", active: true }
    ];
  }

  function readTeachers() {
    try {
      var saved = JSON.parse(localStorage.getItem(TEACHER_KEY));
      return Array.isArray(saved) ? saved : seedTeachers();
    } catch (error) {
      return seedTeachers();
    }
  }

  function renderTeachers() {
    var teachers = readTeachers();
    var teacherRows = teachers.map(function (teacher) {
      return "<tr>" +
        '<td class="px-4 fw-semibold">' + escapeHTML(teacher.name) + "</td>" +
        "<td>" + escapeHTML(teacher.subject) + "</td>" +
        "<td><span class=\"badge " + (teacher.active ? "text-bg-success" : "text-bg-secondary") + "\">" +
        (teacher.active ? "Aktif" : "Nonaktif") + "</span></td>" +
        '<td class="text-end px-4"><button class="btn btn-sm btn-light" type="button" aria-label="Edit pengajar"><i class="bi bi-pencil"></i></button></td>' +
        "</tr>";
    }).join("");
    document.getElementById("teacher-list").innerHTML = teacherRows;
    document.getElementById("teacher-count").textContent = String(teachers.length);
  }

  function renderDashboardDate() {
    var date = new Date();
    var dateElement = document.getElementById("dashboard-date");
    dateElement.textContent = date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
    dateElement.dateTime = date.toISOString().slice(0, 10);
  }

  function initializeStudentTable() {
    var search = document.getElementById("student-search");
    var table = document.getElementById("student-table");
    var count = document.getElementById("student-count");
    var rows = Array.prototype.slice.call(table.tBodies[0].rows);

    function filterRows() {
      var query = search.value.trim().toLocaleLowerCase("id");
      var visibleCount = 0;
      rows.forEach(function (row) {
        var matches = row.cells[0].textContent.toLocaleLowerCase("id").indexOf(query) !== -1;
        row.hidden = !matches;
        if (matches) visibleCount++;
      });
      count.textContent = query
        ? "Menampilkan " + visibleCount + " siswa"
        : "Menampilkan " + visibleCount + " dari 1.248 siswa";
    }

    search.addEventListener("input", filterRows);
    document.getElementById("export-students").addEventListener("click", function () {
      var csvRows = [];
      Array.prototype.forEach.call(table.rows, function (row) {
        csvRows.push(Array.prototype.map.call(row.cells, function (cell) {
          return '"' + cell.textContent.trim().replace(/"/g, '""') + '"';
        }).join(","));
      });
      var file = new Blob(["\uFEFF" + csvRows.join("\r\n")], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(file);
      var link = document.createElement("a");
      link.href = url;
      link.download = "laporan-progress-siswa.csv";
      link.click();
      URL.revokeObjectURL(url);
    });
  }

  document.getElementById("teacher-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var name = document.getElementById("teacher-name").value.trim();
    var subject = document.getElementById("teacher-subject").value.trim();
    if (!name || !subject) return;
    var teachers = readTeachers();
    teachers.push({ name: name, subject: subject, active: true });
    localStorage.setItem(TEACHER_KEY, JSON.stringify(teachers));
    event.target.reset();
    bootstrap.Modal.getInstance(document.getElementById("teacherModal")).hide();
    renderTeachers();
  });

  document.querySelectorAll("[data-admin-toast]").forEach(function (button) {
    button.addEventListener("click", function () {
      document.getElementById("admin-toast-text").textContent = button.dataset.adminToast;
      bootstrap.Toast.getOrCreateInstance(document.getElementById("admin-toast")).show();
    });
  });

  document.querySelector(".app-logout").addEventListener("click", function () {
    localStorage.removeItem("siaplulusRole");
  });

  window.addEventListener("hashchange", renderPanel);
  renderDashboardDate();
  renderTeachers();
  initializeStudentTable();
  renderPanel();
})();
