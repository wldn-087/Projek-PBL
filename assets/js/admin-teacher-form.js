(function () {
  "use strict";

  if (localStorage.getItem("siaplulusRole") !== "admin") {
    window.location.href = "../login.html";
    return;
  }

  var form = document.getElementById("teacher-form");
  var errorElement = document.getElementById("teacher-form-error");
  var editParam = new URLSearchParams(window.location.search).get("edit");
  var hasEdit = editParam !== null;
  var editIndex = hasEdit ? Number(editParam) : -1;
  var teachers = [];

  function showError(message) {
    errorElement.hidden = false;
    errorElement.textContent = message;
  }

  function loadForm() {
    teachers = window.SiapLulusAdminTeachers.read();
    var validEdit = Number.isInteger(editIndex) && editIndex >= 0 && editIndex < teachers.length;
    document.getElementById("teacher-form-heading").textContent = validEdit ? "Edit Pengajar" : "Tambah Pengajar";
    form.querySelector('button[type="submit"]').disabled = hasEdit && !validEdit;
    if (hasEdit && !validEdit) {
      showError("Pengajar yang akan diedit tidak ditemukan. Kembali ke daftar dan pilih pengajar yang tersedia.");
      return;
    }
    if (!validEdit) return;

    var teacher = teachers[editIndex];
    document.getElementById("teacher-name").value = teacher.name;
    document.getElementById("teacher-subject").value = teacher.subject;
    document.getElementById("teacher-status").value = teacher.active ? "active" : "inactive";
  }

  function save(event) {
    event.preventDefault();
    errorElement.hidden = true;
    var name = document.getElementById("teacher-name").value.trim();
    var subject = document.getElementById("teacher-subject").value.trim();
    if (!name || !subject) {
      showError("Nama pengajar dan mata pelajaran wajib diisi.");
      return;
    }
    var teacher = {
      name: name,
      subject: subject,
      active: document.getElementById("teacher-status").value === "active"
    };
    if (hasEdit) teachers[editIndex] = teacher;
    else teachers.push(teacher);

    try {
      window.SiapLulusAdminTeachers.save(teachers);
    } catch (error) {
      showError("Data pengajar tidak dapat disimpan. " + error.message);
      console.error("Gagal menyimpan data pengajar:", error);
      return;
    }
    window.location.href = "dashboard.html#pengajar";
  }

  try {
    loadForm();
  } catch (error) {
    showError("Data pengajar tidak dapat dimuat. " + error.message);
    form.querySelector('button[type="submit"]').disabled = true;
    console.error("Gagal memuat data pengajar:", error);
  }
  form.addEventListener("submit", save);
})();
