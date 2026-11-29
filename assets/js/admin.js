(function () {
  "use strict";

  if (localStorage.getItem("siaplulusRole") !== "admin") {
    window.location.href = "../login.html";
    return;
  }

  var TEACHER_KEY = "siaplulusTeachers";
  var MATERIAL_KEY = "siaplulusMateriaData";
  var materialsData = null;
  var editingMaterialId = null;
  var sectionEditorCount = 0;
  var items = [
    { id: "dashboard", label: "Dashboard", icon: "bi-speedometer2" },
    { id: "materi", label: "Materi", icon: "bi-book" },
    { id: "soal", label: "Soal", icon: "bi-ui-checks" },
    { id: "progress", label: "Progress", icon: "bi-bar-chart-line" },
    { id: "pengajar", label: "Pengajar", icon: "bi-person-badge" }
  ];

  function currentPanel() {
    var panel = location.hash.slice(1).split("/")[0];
    return ["dashboard", "materi", "materi-form", "materi-review", "soal", "progress", "pengajar"].indexOf(panel) !== -1
      ? panel
      : "dashboard";
  }

  function materialRouteId() {
    var parts = location.hash.slice(1).split("/");
    if (parts.length < 2) return "";
    try {
      return decodeURIComponent(parts[1]);
    } catch (error) {
      return "";
    }
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function renderNavigation() {
    var active = currentPanel();
    var activeItem = active.indexOf("materi") === 0 ? "materi" : active;
    var desktop = document.getElementById("admin-nav");
    var mobile = document.getElementById("admin-tabs");

    desktop.innerHTML = items.map(function (item) {
      return '<a class="app-link ' + (item.id === activeItem ? "active" : "") + '" href="#' + item.id + '">' +
        '<i class="app-icon bi ' + item.icon + '" aria-hidden="true"></i><span>' + item.label + "</span></a>";
    }).join("");

    mobile.innerHTML = items.map(function (item) {
      return '<a class="app-tab ' + (item.id === activeItem ? "active" : "") + '" href="#' + item.id + '">' +
        '<i class="app-icon bi ' + item.icon + '" aria-hidden="true"></i><span class="app-label">' + item.label + "</span></a>";
    }).join("");
  }

  function renderPanel() {
    var active = currentPanel();
    document.querySelectorAll("[data-panel]").forEach(function (panel) {
      var visible = panel.dataset.panel === active;
      panel.hidden = !visible;
    });
    var item = items.find(function (entry) { return entry.id === active; });
    var title = active === "materi-form"
      ? (materialRouteId() ? "Edit Materi" : "Tambah Materi")
      : (active === "materi-review" ? "Review Materi" : (item ? item.label : "Dashboard"));
    document.getElementById("admin-page-title").textContent = title;
    renderNavigation();
    renderMaterialRoute();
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

  function getMaterialEntries(source) {
    var entries = [];
    (source || materialsData).subjects.forEach(function (subject) {
      subject.chapters.forEach(function (chapter) {
        chapter.topics.forEach(function (topic) {
          entries.push({
            subject: subject,
            chapter: chapter,
            topic: topic,
            status: topic.status || "published"
          });
        });
      });
    });
    return entries;
  }

  function findMaterial(id, source) {
    if (!id) return null;
    var entries = getMaterialEntries(source);
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].topic.id === id) return entries[i];
    }
    return null;
  }

  function statusInfo(status) {
    return {
      published: { label: "Terbit", badge: "text-bg-success" },
      review: { label: "Perlu tinjauan", badge: "text-bg-warning" },
      draft: { label: "Draft", badge: "text-bg-secondary" }
    }[status] || { label: "Terbit", badge: "text-bg-success" };
  }

  function levelNames(levels) {
    return (levels || []).map(function (level) {
      return { smp: "SMP", sma: "SMA / MA", smk: "SMK" }[level] || level;
    }).join(", ");
  }

  function renderMaterialList() {
    if (!materialsData) return;
    var entries = getMaterialEntries();
    var query = document.getElementById("material-search").value.trim().toLocaleLowerCase("id");
    var selectedStatus = document.getElementById("material-status-filter").value;
    var filtered = entries.filter(function (entry) {
      var searchable = [
        entry.topic.title,
        entry.subject.name,
        entry.chapter.name
      ].join(" ").toLocaleLowerCase("id");
      return (selectedStatus === "all" || entry.status === selectedStatus) && searchable.indexOf(query) !== -1;
    });

    document.getElementById("material-count").textContent = String(entries.length);
    document.getElementById("material-empty").hidden = filtered.length !== 0;
    document.getElementById("material-list").innerHTML = filtered.map(function (entry) {
      var id = encodeURIComponent(entry.topic.id);
      var safeId = escapeHTML(id);
      var status = statusInfo(entry.status);
      return "<tr>" +
        '<td class="px-4 fw-semibold">' + escapeHTML(entry.topic.title) + "</td>" +
        "<td>" + escapeHTML(entry.subject.name) + "</td>" +
        "<td>" + escapeHTML(entry.chapter.name) + "</td>" +
        "<td>" + escapeHTML(levelNames(entry.topic.levels)) + "</td>" +
        '<td><span class="badge rounded-pill ' + status.badge + '">' + status.label + "</span></td>" +
        '<td class="text-end px-4 text-nowrap">' +
        '<a class="btn btn-sm btn-outline-primary rounded-3 me-1" href="#materi-review/' + safeId + '" aria-label="Review ' + escapeHTML(entry.topic.title) + '"><i class="bi bi-eye" aria-hidden="true"></i></a>' +
        '<a class="btn btn-sm btn-outline-secondary rounded-3" href="#materi-form/' + safeId + '" aria-label="Edit ' + escapeHTML(entry.topic.title) + '"><i class="bi bi-pencil" aria-hidden="true"></i></a>' +
        "</td></tr>";
    }).join("");
  }

  function populateMaterialSubjects() {
    var select = document.getElementById("material-subject");
    select.innerHTML = materialsData.subjects.map(function (subject) {
      return '<option value="' + escapeHTML(subject.id) + '">' + escapeHTML(subject.name) + "</option>";
    }).join("");
  }

  function createSectionEditor(section) {
    sectionEditorCount++;
    var number = sectionEditorCount;
    var card = document.createElement("section");
    card.className = "card border rounded-3";

    var body = document.createElement("div");
    body.className = "card-body";

    var heading = document.createElement("div");
    heading.className = "d-flex align-items-center justify-content-between gap-2 mb-3";
    var title = document.createElement("h3");
    title.className = "h6 mb-0";
    title.textContent = "Bagian materi";
    var remove = document.createElement("button");
    remove.className = "btn btn-sm btn-outline-danger";
    remove.type = "button";
    remove.dataset.removeSection = "true";
    remove.textContent = "Hapus bagian";
    heading.appendChild(title);
    heading.appendChild(remove);
    body.appendChild(heading);

    var titleLabel = document.createElement("label");
    titleLabel.className = "form-label small fw-semibold";
    titleLabel.htmlFor = "material-section-title-" + number;
    titleLabel.textContent = "Judul bagian";
    var titleInput = document.createElement("input");
    titleInput.className = "form-control material-section-title mb-3";
    titleInput.id = titleLabel.htmlFor;
    titleInput.required = true;
    titleInput.maxLength = 140;
    titleInput.value = section.title || "";
    body.appendChild(titleLabel);
    body.appendChild(titleInput);

    var contentLabel = document.createElement("label");
    contentLabel.className = "form-label small fw-semibold";
    contentLabel.htmlFor = "material-section-content-" + number;
    contentLabel.textContent = "Paragraf (pisahkan paragraf dengan baris kosong)";
    var content = document.createElement("textarea");
    content.className = "form-control material-section-paragraphs mb-3";
    content.id = contentLabel.htmlFor;
    content.rows = 4;
    content.required = true;
    content.maxLength = 5000;
    content.value = (section.paragraphs || []).join("\n\n");
    body.appendChild(contentLabel);
    body.appendChild(content);

    var bulletsLabel = document.createElement("label");
    bulletsLabel.className = "form-label small fw-semibold";
    bulletsLabel.htmlFor = "material-section-bullets-" + number;
    bulletsLabel.textContent = "Poin-poin (opsional, satu poin per baris)";
    var bullets = document.createElement("textarea");
    bullets.className = "form-control material-section-bullets";
    bullets.id = bulletsLabel.htmlFor;
    bullets.rows = 2;
    bullets.maxLength = 2000;
    bullets.value = (section.bullets || []).join("\n");
    body.appendChild(bulletsLabel);
    body.appendChild(bullets);
    card.appendChild(body);
    return card;
  }

  function updateSectionRemoveButtons() {
    var buttons = document.querySelectorAll("#material-sections [data-remove-section]");
    Array.prototype.forEach.call(buttons, function (button) {
      button.disabled = buttons.length === 1;
    });
  }

  function addMaterialSection(section) {
    document.getElementById("material-sections").appendChild(createSectionEditor(section || {
      title: "",
      paragraphs: [""],
      bullets: []
    }));
    updateSectionRemoveButtons();
  }

  function prepareMaterialForm(id) {
    var form = document.getElementById("material-form");
    var entry = id ? findMaterial(id) : null;
    var error = document.getElementById("material-form-error");
    error.hidden = true;
    error.textContent = "";
    form.reset();
    editingMaterialId = entry ? entry.topic.id : null;
    form.querySelector('button[type="submit"]').disabled = Boolean(id && !entry);
    document.getElementById("material-form-heading").textContent = entry ? "Edit Materi" : "Tambah Materi";
    document.getElementById("material-subject").value = entry ? entry.subject.id : materialsData.subjects[0].id;
    document.getElementById("material-chapter").value = entry ? entry.chapter.name : "";
    document.getElementById("material-title").value = entry ? entry.topic.title : "";
    document.getElementById("material-duration").value = entry ? entry.topic.duration : "";
    document.getElementById("material-intro").value = entry ? entry.topic.intro : "";
    document.getElementById("material-summary").value = entry ? entry.topic.summary : "";
    document.getElementById("material-status").value = entry ? (entry.topic.status || "published") : "draft";
    var levels = document.getElementById("material-levels");
    Array.prototype.forEach.call(levels.options, function (option) {
      option.selected = entry ? entry.topic.levels.indexOf(option.value) !== -1 : false;
    });
    var container = document.getElementById("material-sections");
    container.replaceChildren();
    sectionEditorCount = 0;
    (entry ? entry.topic.sections : [{ title: "", paragraphs: [""], bullets: [] }]).forEach(addMaterialSection);
    if (id && !entry) {
      error.hidden = false;
      error.textContent = "Materi yang akan diedit tidak ditemukan. Kembali ke daftar dan pilih materi yang tersedia.";
    }
  }

  function renderMaterialReview(id) {
    var entry = findMaterial(id);
    var error = document.getElementById("material-review-error");
    if (!entry) {
      error.hidden = false;
      error.textContent = "Materi tidak ditemukan. Kembali ke daftar materi dan pilih materi yang tersedia.";
      return;
    }
    error.hidden = true;
    document.getElementById("material-review-title").textContent = entry.topic.title;
    document.getElementById("material-review-subject").textContent = entry.subject.name;
    document.getElementById("material-review-duration").textContent = entry.topic.duration;
    document.getElementById("material-review-levels").textContent = "Disarankan: " + levelNames(entry.topic.levels);
    document.getElementById("material-review-chapter").textContent = entry.chapter.name;
    document.getElementById("material-review-intro").textContent = entry.topic.intro;
    document.getElementById("material-review-summary").textContent = entry.topic.summary;
    var status = statusInfo(entry.status);
    var statusBadge = document.getElementById("material-review-status");
    statusBadge.className = "badge rounded-pill " + status.badge;
    statusBadge.textContent = status.label;
    var sections = document.getElementById("material-review-sections");
    sections.replaceChildren();
    entry.topic.sections.forEach(function (section) {
      var sectionElement = document.createElement("section");
      sectionElement.className = "mb-4";
      var heading = document.createElement("h2");
      heading.className = "h5 mb-2";
      heading.textContent = section.title;
      sectionElement.appendChild(heading);
      (section.paragraphs || []).forEach(function (paragraph) {
        var paragraphElement = document.createElement("p");
        paragraphElement.className = "text-secondary lh-lg mb-2";
        paragraphElement.textContent = paragraph;
        sectionElement.appendChild(paragraphElement);
      });
      if (section.bullets && section.bullets.length) {
        var list = document.createElement("ul");
        list.className = "text-secondary lh-lg";
        section.bullets.forEach(function (bullet) {
          var listItem = document.createElement("li");
          listItem.textContent = bullet;
          list.appendChild(listItem);
        });
        sectionElement.appendChild(list);
      }
      sections.appendChild(sectionElement);
    });
    document.getElementById("material-review-edit").onclick = function () {
      window.location.hash = "#materi-form/" + encodeURIComponent(entry.topic.id);
    };
  }

  function renderMaterialRoute() {
    if (!materialsData) return;
    var route = currentPanel();
    if (route === "materi") renderMaterialList();
    if (route === "materi-form") prepareMaterialForm(materialRouteId());
    if (route === "materi-review") renderMaterialReview(materialRouteId());
  }

  function slugify(value) {
    return value.toLocaleLowerCase("id")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function saveMaterial(event) {
    event.preventDefault();
    var formError = document.getElementById("material-form-error");
    var selectedLevels = Array.prototype.filter.call(
      document.getElementById("material-levels").options,
      function (option) { return option.selected; }
    ).map(function (option) { return option.value; });
    var sectionCards = document.querySelectorAll("#material-sections > section");
    var sections = Array.prototype.map.call(sectionCards, function (card) {
      var paragraphs = card.querySelector(".material-section-paragraphs").value
        .split(/\n\s*\n/)
        .map(function (paragraph) { return paragraph.trim(); })
        .filter(Boolean);
      var bullets = card.querySelector(".material-section-bullets").value
        .split(/\n/)
        .map(function (bullet) { return bullet.trim(); })
        .filter(Boolean);
      return {
        title: card.querySelector(".material-section-title").value.trim(),
        paragraphs: paragraphs,
        bullets: bullets
      };
    });
    if (!selectedLevels.length || !sections.length || sections.some(function (section) {
      return !section.title || !section.paragraphs.length;
    })) {
      formError.hidden = false;
      formError.textContent = "Pilih minimal satu jenjang dan pastikan setiap bagian memiliki judul serta paragraf.";
      return;
    }

    var candidate = JSON.parse(JSON.stringify(materialsData));
    var oldEntry = editingMaterialId ? findMaterial(editingMaterialId, candidate) : null;
    if (editingMaterialId && !oldEntry) {
      formError.hidden = false;
      formError.textContent = "Materi yang akan diperbarui tidak ditemukan. Muat ulang halaman lalu coba lagi.";
      return;
    }
    var subjectId = document.getElementById("material-subject").value;
    var subject = candidate.subjects.find(function (item) { return item.id === subjectId; });
    if (!subject) {
      formError.hidden = false;
      formError.textContent = "Mata pelajaran tidak valid. Pilih mata pelajaran yang tersedia.";
      return;
    }
    var chapterName = document.getElementById("material-chapter").value.trim();
    var topicId = editingMaterialId || slugify(document.getElementById("material-title").value);
    if (!topicId) topicId = "materi";
    var baseTopicId = topicId;
    var suffix = 2;
    while (getMaterialEntries(candidate).some(function (entry) {
      return entry.topic.id === topicId && topicId !== editingMaterialId;
    })) {
      topicId = baseTopicId + "-" + suffix++;
    }

    if (oldEntry) {
      oldEntry.chapter.topics = oldEntry.chapter.topics.filter(function (topic) {
        return topic.id !== editingMaterialId;
      });
      oldEntry.subject.chapters = oldEntry.subject.chapters.filter(function (item) {
        return item.topics.length > 0;
      });
    }
    var chapter = subject.chapters.find(function (item) {
      return item.name.toLocaleLowerCase("id") === chapterName.toLocaleLowerCase("id");
    });
    if (!chapter) {
      var chapterId = slugify(chapterName) || "bab";
      var baseChapterId = chapterId;
      var chapterSuffix = 2;
      while (subject.chapters.some(function (item) { return item.id === chapterId; })) {
        chapterId = baseChapterId + "-" + chapterSuffix++;
      }
      chapter = { id: chapterId, name: chapterName, topics: [] };
      subject.chapters.push(chapter);
    }
    var topic = {
      id: topicId,
      levels: selectedLevels,
      title: document.getElementById("material-title").value.trim(),
      duration: document.getElementById("material-duration").value.trim(),
      intro: document.getElementById("material-intro").value.trim(),
      sections: sections,
      summary: document.getElementById("material-summary").value.trim(),
      status: document.getElementById("material-status").value
    };
    chapter.topics.push(topic);

    try {
      localStorage.setItem(MATERIAL_KEY, JSON.stringify(candidate));
    } catch (error) {
      formError.hidden = false;
      formError.textContent = "Materi tidak dapat disimpan di penyimpanan browser. Periksa ruang penyimpanan lalu coba lagi.";
      console.error("Gagal menyimpan materi:", error);
      return;
    }
    materialsData = candidate;
    renderMaterialList();
    window.location.hash = "#materi-review/" + encodeURIComponent(topicId);
  }

  function initializeMaterials() {
    fetch("../data/materi.json")
      .then(function (response) {
        if (!response.ok) throw new Error("Permintaan data materi gagal: HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        var saved = localStorage.getItem(MATERIAL_KEY);
        if (saved) data = JSON.parse(saved);
        if (!data || !Array.isArray(data.subjects) || !data.subjects.length ||
            data.subjects.some(function (subject) {
              return !Array.isArray(subject.chapters) || subject.chapters.some(function (chapter) {
                return !Array.isArray(chapter.topics);
              });
            })) {
          throw new Error("Format data materi tidak valid.");
        }
        materialsData = data;
        populateMaterialSubjects();
        document.getElementById("material-search").addEventListener("input", renderMaterialList);
        document.getElementById("material-status-filter").addEventListener("change", renderMaterialList);
        document.getElementById("material-add-section").addEventListener("click", function () {
          addMaterialSection();
        });
        document.getElementById("material-sections").addEventListener("click", function (event) {
          var removeButton = event.target.closest("[data-remove-section]");
          if (!removeButton || removeButton.disabled) return;
          removeButton.closest("section").remove();
          updateSectionRemoveButtons();
        });
        document.getElementById("material-form").addEventListener("submit", saveMaterial);
        renderMaterialList();
        renderPanel();
      })
      .catch(function (error) {
        var message = "Data materi tidak dapat dimuat. " + error.message;
        var listError = document.getElementById("material-error");
        var formError = document.getElementById("material-form-error");
        var reviewError = document.getElementById("material-review-error");
        listError.hidden = false;
        listError.textContent = message;
        formError.hidden = false;
        formError.textContent = message;
        reviewError.hidden = false;
        reviewError.textContent = message;
        console.error("Gagal memuat data materi:", error);
      });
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
  initializeMaterials();
})();
