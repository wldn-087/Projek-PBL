(function () {
  "use strict";

  if (localStorage.getItem("siaplulusRole") !== "admin") {
    window.location.href = "../login.html";
    return;
  }

  var TEACHER_KEY = "siaplulusTeachers";
  var MATERIAL_KEY = "siaplulusMateriaData";
  var QUIZ_KEY = "siaplulusLatihanData";
  var materialsData = null;
  var quizData = null;
  var items = [
    { id: "dashboard", label: "Dashboard", icon: "bi-speedometer2" },
    { id: "materi", label: "Materi", icon: "bi-book" },
    { id: "soal", label: "Soal", icon: "bi-ui-checks" },
    { id: "progress", label: "Progress", icon: "bi-bar-chart-line" },
    { id: "pengajar", label: "Pengajar", icon: "bi-person-badge" }
  ];

  function currentPanel() {
    var panel = location.hash.slice(1).split("/")[0];
    return ["dashboard", "materi", "materi-review", "soal", "soal-review", "progress", "pengajar"].indexOf(panel) !== -1
      ? panel
      : "dashboard";
  }

  function contentRouteId() {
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
    var activeItem = active.indexOf("materi") === 0
      ? "materi"
      : (active.indexOf("soal") === 0 ? "soal" : active);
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
    var title = active === "materi-review"
      ? "Review Materi"
      : (active === "soal-review" ? "Review Soal" : (item ? item.label : "Dashboard"));
    document.getElementById("admin-page-title").textContent = title;
    renderNavigation();
    renderContentRoute();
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

  function populateSubjectFilter(id) {
    var select = document.getElementById(id);
    materialsData.subjects.forEach(function (subject) {
      var option = document.createElement("option");
      option.value = subject.id;
      option.textContent = subject.name;
      select.appendChild(option);
    });
  }

  function renderMaterialList() {
    if (!materialsData) return;
    var entries = getMaterialEntries();
    var query = document.getElementById("material-search").value.trim().toLocaleLowerCase("id");
    var selectedSubject = document.getElementById("material-subject-filter").value;
    var selectedStatus = document.getElementById("material-status-filter").value;
    var filtered = entries.filter(function (entry) {
      var searchable = [
        entry.topic.title,
        entry.subject.name,
        entry.chapter.name
      ].join(" ").toLocaleLowerCase("id");
      return (selectedSubject === "all" || entry.subject.id === selectedSubject) &&
        (selectedStatus === "all" || entry.status === selectedStatus) &&
        searchable.indexOf(query) !== -1;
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
        '<a class="btn btn-sm btn-outline-secondary rounded-3" href="materi-form.html?edit=' + safeId + '" aria-label="Edit ' + escapeHTML(entry.topic.title) + '"><i class="bi bi-pencil" aria-hidden="true"></i></a>' +
        "</td></tr>";
    }).join("");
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
      window.location.href = "materi-form.html?edit=" + encodeURIComponent(entry.topic.id);
    };
  }

  function renderContentRoute() {
    if (!materialsData || !quizData) return;
    var route = currentPanel();
    if (route === "materi") renderMaterialList();
    if (route === "materi-review") renderMaterialReview(contentRouteId());
    if (route === "soal") renderQuestionList();
    if (route === "soal-review") renderQuestionReview(contentRouteId());
  }

  function getQuestionEntries() {
    return quizData.questions.map(function (question) {
      return {
        question: question,
        material: findMaterial(question.topicId),
        status: question.status || "published"
      };
    });
  }

  function findQuestion(id) {
    return quizData.questions.find(function (question) { return question.id === id; }) || null;
  }

  function renderQuestionList() {
    var entries = getQuestionEntries();
    var query = document.getElementById("question-search").value.trim().toLocaleLowerCase("id");
    var selectedSubject = document.getElementById("question-subject-filter").value;
    var selectedStatus = document.getElementById("question-status-filter").value;
    var filtered = entries.filter(function (entry) {
      var topicTitle = entry.material ? entry.material.topic.title : "";
      var subjectName = entry.material ? entry.material.subject.name : "";
      var searchable = (entry.question.prompt + " " + topicTitle + " " + subjectName).toLocaleLowerCase("id");
      return (selectedSubject === "all" || (entry.material && entry.material.subject.id === selectedSubject)) &&
        (selectedStatus === "all" || entry.status === selectedStatus) &&
        searchable.indexOf(query) !== -1;
    });

    document.getElementById("question-count").textContent = String(entries.length);
    document.getElementById("question-review-count").textContent = String(entries.filter(function (entry) {
      return entry.status === "review";
    }).length);
    document.getElementById("question-package-count").textContent = String(quizData.packages.length);
    document.getElementById("question-empty").hidden = filtered.length !== 0;
    document.getElementById("question-list").innerHTML = filtered.map(function (entry) {
      var id = escapeHTML(encodeURIComponent(entry.question.id));
      var status = statusInfo(entry.status);
      var topicTitle = entry.material ? entry.material.topic.title : "Submateri tidak ditemukan";
      var subjectName = entry.material ? entry.material.subject.name : "—";
      return "<tr>" +
        '<td class="px-4 fw-semibold">' + escapeHTML(entry.question.prompt) + "</td>" +
        "<td>" + escapeHTML(topicTitle) + "</td>" +
        "<td>" + escapeHTML(subjectName) + "</td>" +
        '<td><span class="badge rounded-pill ' + status.badge + '">' + status.label + "</span></td>" +
        '<td class="text-end px-4 text-nowrap">' +
        '<a class="btn btn-sm btn-outline-primary rounded-3 me-1" href="#soal-review/' + id + '" aria-label="Review soal"><i class="bi bi-eye" aria-hidden="true"></i></a>' +
        '<a class="btn btn-sm btn-outline-secondary rounded-3" href="soal-form.html?edit=' + id + '" aria-label="Edit soal"><i class="bi bi-pencil" aria-hidden="true"></i></a>' +
        "</td></tr>";
    }).join("");
  }

  function renderQuestionReview(id) {
    var question = findQuestion(id);
    var error = document.getElementById("question-review-error");
    if (!question) {
      error.hidden = false;
      error.textContent = "Soal tidak ditemukan. Kembali ke daftar dan pilih soal yang tersedia.";
      return;
    }
    error.hidden = true;
    var entry = findMaterial(question.topicId);
    document.getElementById("question-review-title").textContent = "Review Soal";
    document.getElementById("question-review-topic").textContent = entry
      ? entry.chapter.name + " · " + entry.topic.title
      : "Submateri tidak ditemukan";
    document.getElementById("question-review-subject").textContent = entry ? entry.subject.name : "Tidak diketahui";
    var status = statusInfo(question.status || "published");
    var statusBadge = document.getElementById("question-review-status");
    statusBadge.className = "badge rounded-pill " + status.badge;
    statusBadge.textContent = status.label;
    document.getElementById("question-review-prompt").textContent = question.prompt;
    var options = document.getElementById("question-review-options");
    options.replaceChildren();
    question.options.forEach(function (option) {
      var row = document.createElement("div");
      row.className = "border rounded-3 p-3 d-flex align-items-center justify-content-between gap-2";
      var text = document.createElement("span");
      text.textContent = option.text;
      row.appendChild(text);
      if (option.id === question.correctOptionId) {
        var correct = document.createElement("span");
        correct.className = "badge text-bg-success";
        correct.textContent = "Jawaban benar";
        row.appendChild(correct);
      }
      options.appendChild(row);
    });
    var answer = question.options.find(function (option) {
      return option.id === question.correctOptionId;
    });
    document.getElementById("question-review-answer").textContent = answer
      ? "Kunci jawaban: " + answer.text
      : "Kunci jawaban tidak valid.";
    document.getElementById("question-review-explanation").textContent = question.explanation;
    document.getElementById("question-review-edit").onclick = function () {
      window.location.href = "soal-form.html?edit=" + encodeURIComponent(question.id);
    };
  }

  function initializeContent() {
    Promise.all([
      fetch("../data/materi.json").then(function (response) {
        if (!response.ok) throw new Error("Permintaan data materi gagal: HTTP " + response.status);
        return response.json();
      }),
      fetch("../data/latihan.json").then(function (response) {
        if (!response.ok) throw new Error("Permintaan data latihan gagal: HTTP " + response.status);
        return response.json();
      })
    ])
      .then(function (data) {
        var savedMaterials = localStorage.getItem(MATERIAL_KEY);
        var savedQuiz = localStorage.getItem(QUIZ_KEY);
        materialsData = savedMaterials ? JSON.parse(savedMaterials) : data[0];
        quizData = savedQuiz ? JSON.parse(savedQuiz) : data[1];
        if (!materialsData || !Array.isArray(materialsData.subjects) ||
            materialsData.subjects.some(function (subject) {
              return !subject || !Array.isArray(subject.chapters) || subject.chapters.some(function (chapter) {
                return !chapter || !Array.isArray(chapter.topics);
              });
            }) ||
            !quizData || !Array.isArray(quizData.questions) || !Array.isArray(quizData.packages) ||
            quizData.questions.some(function (question) {
              return !question || typeof question.id !== "string" || typeof question.prompt !== "string" ||
                !Array.isArray(question.options) || !question.options.some(function (option) {
                  return option && option.id === question.correctOptionId;
                });
            }) ||
            quizData.packages.some(function (quizPackage) {
              return !quizPackage || !Array.isArray(quizPackage.questionIds);
            })) {
          throw new Error("Struktur data materi atau latihan tidak valid.");
        }
        document.getElementById("material-search").addEventListener("input", renderMaterialList);
        populateSubjectFilter("material-subject-filter");
        document.getElementById("material-status-filter").addEventListener("change", renderMaterialList);
        document.getElementById("material-subject-filter").addEventListener("change", renderMaterialList);
        document.getElementById("question-search").addEventListener("input", renderQuestionList);
        populateSubjectFilter("question-subject-filter");
        document.getElementById("question-status-filter").addEventListener("change", renderQuestionList);
        document.getElementById("question-subject-filter").addEventListener("change", renderQuestionList);
        renderMaterialList();
        renderQuestionList();
        renderPanel();
      })
      .catch(function (error) {
        var message = "Data materi atau latihan tidak dapat dimuat. " + error.message;
        ["material-error", "material-review-error", "question-error", "question-review-error"].forEach(function (id) {
          var alert = document.getElementById(id);
          alert.hidden = false;
          alert.textContent = message;
        });
        console.error("Gagal memuat data admin:", error);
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
  initializeContent();
})();
