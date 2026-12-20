(function () {
  "use strict";

  var materialsData = null;
  var quizData = null;
  var teachersData = [];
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

  function renderTeachers() {
    var query = document.getElementById("teacher-search").value.trim().toLocaleLowerCase("id");
    var subjectFilter = document.getElementById("teacher-subject-filter").value;
    var statusFilter = document.getElementById("teacher-status-filter").value;
    var teachers = teachersData.map(function (teacher, index) {
      return { teacher: teacher, index: index };
    }).filter(function (entry) {
      var teacher = entry.teacher;
      return teacher.name.toLocaleLowerCase("id").indexOf(query) !== -1 &&
        (subjectFilter === "all" || teacher.subject === subjectFilter) &&
        (statusFilter === "all" || (statusFilter === "active") === teacher.active);
    });
    var teacherRows = teachers.map(function (entry) {
      var teacher = entry.teacher;
      return "<tr>" +
        '<td class="px-4 fw-semibold">' + escapeHTML(teacher.name) + "</td>" +
        "<td>" + escapeHTML(teacher.subject) + "</td>" +
        "<td><span class=\"badge " + (teacher.active ? "text-bg-success" : "text-bg-secondary") + "\">" +
        (teacher.active ? "Aktif" : "Nonaktif") + "</span></td>" +
        '<td class="text-end px-4"><a class="btn btn-sm btn-outline-secondary rounded-3" href="pengajar-form.html?edit=' +
        entry.index + '" aria-label="Edit ' + escapeHTML(teacher.name) + '"><i class="bi bi-pencil" aria-hidden="true"></i></a></td>' +
        "</tr>";
    }).join("");
    document.getElementById("teacher-list").innerHTML = teacherRows;
    document.getElementById("teacher-visible-count").textContent = String(teachers.length);
    document.getElementById("teacher-empty").hidden = teachers.length !== 0;
  }

  function initializeTeachers() {
    var error = document.getElementById("teacher-error");
    try {
      teachersData = window.SiapLulusAdminTeachers.read();
    } catch (exception) {
      error.hidden = false;
      error.textContent = exception.message;
      return;
    }
    var activeCount = teachersData.filter(function (teacher) { return teacher.active; }).length;
    document.getElementById("teacher-count").textContent = String(teachersData.length);
    document.getElementById("teacher-active-count").textContent = String(activeCount);
    document.getElementById("teacher-inactive-count").textContent = String(teachersData.length - activeCount);
    var subjects = [];
    teachersData.forEach(function (teacher) {
      if (subjects.indexOf(teacher.subject) === -1) subjects.push(teacher.subject);
    });
    var subjectFilter = document.getElementById("teacher-subject-filter");
    subjects.forEach(function (subject) {
      var option = document.createElement("option");
      option.value = subject;
      option.textContent = subject;
      subjectFilter.appendChild(option);
    });
    document.getElementById("teacher-search").addEventListener("input", renderTeachers);
    subjectFilter.addEventListener("change", renderTeachers);
    document.getElementById("teacher-status-filter").addEventListener("change", renderTeachers);
    renderTeachers();
  }

  function getMaterialEntries(source) {
    var entries = [];
    (source || materialsData).subjects.forEach(function (subject) {
      subject.chapters.forEach(function (chapter) {
        chapter.topics.forEach(function (topic) {
          entries.push({
            subject: subject,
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
      return { sd: "SD", smp: "SMP", sma: "SMA", "sma-smk": "SMA", lainnya: "Lainnya",
        ma: "SMA", smk: "SMA" }[String(level).toLowerCase()] || level;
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
    var selectedSubject = document.getElementById("material-subject-filter").value;
    var content = document.getElementById("material-content");
    var prompt = document.getElementById("material-select-prompt");
    content.hidden = !selectedSubject;
    prompt.hidden = Boolean(selectedSubject);
    if (!selectedSubject) return;

    var entries = getMaterialEntries();
    var query = document.getElementById("material-search").value.trim().toLocaleLowerCase("id");
    var selectedStatus = document.getElementById("material-status-filter").value;
    var filtered = entries.filter(function (entry) {
      var searchable = (entry.topic.title + " " + entry.subject.name).toLocaleLowerCase("id");
      return entry.subject.id === selectedSubject &&
        (selectedStatus === "all" || entry.status === selectedStatus) &&
        searchable.indexOf(query) !== -1;
    });

    document.getElementById("material-count").textContent = String(
      entries.filter(function (entry) { return entry.subject.id === selectedSubject; }).length
    );
    document.getElementById("material-empty").hidden = filtered.length !== 0;
    document.getElementById("material-list").innerHTML = filtered.map(function (entry) {
      var id = encodeURIComponent(entry.topic.id);
      var safeId = escapeHTML(id);
      var status = statusInfo(entry.status);
      return "<tr>" +
        '<td class="px-4 fw-semibold">' + escapeHTML(entry.topic.title) + "</td>" +
        "<td>" + escapeHTML(entry.subject.name) + "</td>" +
        "<td>" + escapeHTML(levelNames(entry.topic.levels)) + "</td>" +
        '<td><span class="badge rounded-pill ' + status.badge + '">' + status.label + "</span></td>" +
        '<td class="text-end px-4 text-nowrap">' +
        '<a class="btn btn-sm btn-outline-primary rounded-3 me-1" href="#materi-review/' + safeId + '" aria-label="Review ' + escapeHTML(entry.topic.title) + '"><i class="bi bi-eye" aria-hidden="true"></i></a>' +
        '<a class="btn btn-sm btn-outline-secondary rounded-3 me-1" href="materi-form.html?edit=' + safeId + '" aria-label="Edit ' + escapeHTML(entry.topic.title) + '"><i class="bi bi-pencil" aria-hidden="true"></i></a>' +
        '<button class="btn btn-sm btn-outline-danger rounded-3" type="button" data-delete-material="' + escapeHTML(entry.topic.id) + '" aria-label="Hapus ' + escapeHTML(entry.topic.title) + '"><i class="bi bi-trash" aria-hidden="true"></i></button>' +
        "</td></tr>";
    }).join("");
  }

  function deleteMaterial(event) {
    var button = event.target.closest("[data-delete-material]");
    if (!button) return;
    var entry = findMaterial(button.dataset.deleteMaterial);
    if (!entry || !window.confirm('Hapus materi "' + entry.topic.title + '" dari tampilan?')) return;
    entry.subject.chapters.forEach(function (chapter) {
      chapter.topics = chapter.topics.filter(function (topic) { return topic.id !== entry.topic.id; });
    });
    renderMaterialList();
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
    if (route === "soal") {
      renderQuestionList();
      renderTryoutPackageList();
    }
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
    var selectedSubject = document.getElementById("question-subject-filter").value;
    var content = document.getElementById("question-content");
    var prompt = document.getElementById("question-select-prompt");
    content.hidden = !selectedSubject;
    prompt.hidden = Boolean(selectedSubject);
    if (!selectedSubject) return;

    var entries = getQuestionEntries();
    var query = document.getElementById("question-search").value.trim().toLocaleLowerCase("id");
    var selectedStatus = document.getElementById("question-status-filter").value;
    var subjectEntries = entries.filter(function (entry) {
      return entry.material && entry.material.subject.id === selectedSubject;
    });
    var filtered = subjectEntries.filter(function (entry) {
      var topicTitle = entry.material ? entry.material.topic.title : "";
      var subjectName = entry.material ? entry.material.subject.name : "";
      var searchable = (entry.question.prompt + " " + topicTitle + " " + subjectName).toLocaleLowerCase("id");
      return (selectedStatus === "all" || entry.status === selectedStatus) &&
        searchable.indexOf(query) !== -1;
    });

    document.getElementById("question-count").textContent = String(subjectEntries.length);
    document.getElementById("question-review-count").textContent = String(subjectEntries.filter(function (entry) {
      return entry.status === "review";
    }).length);
    document.getElementById("question-package-count").textContent = String(quizData.packages.length);
    document.getElementById("question-empty").hidden = filtered.length !== 0;
    document.getElementById("question-list").innerHTML = filtered.map(function (entry) {
      var id = escapeHTML(encodeURIComponent(entry.question.id));
      var status = statusInfo(entry.status);
      var topicTitle = entry.material ? entry.material.topic.title : "Judul materi tidak ditemukan";
      var subjectName = entry.material ? entry.material.subject.name : "—";
      return "<tr>" +
        '<td class="px-4 fw-semibold">' + escapeHTML(entry.question.prompt) + "</td>" +
        "<td>" + escapeHTML(topicTitle) + "</td>" +
        "<td>" + escapeHTML(subjectName) + "</td>" +
        '<td><span class="badge rounded-pill ' + status.badge + '">' + status.label + "</span></td>" +
        '<td class="text-end px-4 text-nowrap">' +
        '<a class="btn btn-sm btn-outline-primary rounded-3 me-1" href="#soal-review/' + id + '" aria-label="Review soal"><i class="bi bi-eye" aria-hidden="true"></i></a>' +
        '<a class="btn btn-sm btn-outline-secondary rounded-3 me-1" href="soal-form.html?edit=' + id + '" aria-label="Edit soal"><i class="bi bi-pencil" aria-hidden="true"></i></a>' +
        '<button class="btn btn-sm btn-outline-danger rounded-3" type="button" data-delete-question="' + escapeHTML(entry.question.id) + '" aria-label="Hapus soal"><i class="bi bi-trash" aria-hidden="true"></i></button>' +
        "</td></tr>";
    }).join("");
  }

  function deleteQuestion(event) {
    var button = event.target.closest("[data-delete-question]");
    if (!button) return;
    var question = findQuestion(button.dataset.deleteQuestion);
    if (!question || !window.confirm("Hapus soal ini dari tampilan?")) return;
    quizData.questions = quizData.questions.filter(function (item) { return item.id !== question.id; });
    renderQuestionList();
  }

  function renderTryoutPackageList() {
    if (!quizData) return;
    document.getElementById("package-count").textContent = String(quizData.packages.length);
    document.getElementById("package-empty").hidden = quizData.packages.length !== 0;
    document.getElementById("package-list").innerHTML = quizData.packages.map(function (quizPackage) {
      var packageId = escapeHTML(encodeURIComponent(quizPackage.id));
      var status = statusInfo(quizPackage.status || "published");
      return "<tr>" +
        '<td class="px-4 fw-semibold">' + escapeHTML(quizPackage.title) + "</td>" +
        "<td>" + quizPackage.questionIds.length + "</td>" +
        "<td>" + escapeHTML(quizPackage.durationMinutes) + " menit</td>" +
        '<td><span class="badge rounded-pill ' + status.badge + '">' + status.label + "</span></td>" +
        '<td class="text-end px-4 text-nowrap">' +
        '<a class="btn btn-sm btn-outline-secondary rounded-3 me-1" href="tryout-form.html?edit=' + packageId +
        '" aria-label="Edit paket ' + escapeHTML(quizPackage.title) + '"><i class="bi bi-pencil" aria-hidden="true"></i></a>' +
        '<button class="btn btn-sm btn-outline-danger rounded-3" type="button" data-delete-package="' +
        escapeHTML(quizPackage.id) + '" aria-label="Hapus paket ' + escapeHTML(quizPackage.title) +
        '"><i class="bi bi-trash" aria-hidden="true"></i></button>' +
        "</td></tr>";
    }).join("");
  }

  function deleteTryoutPackage(event) {
    var button = event.target.closest("[data-delete-package]");
    if (!button) return;
    var packageId = button.dataset.deletePackage;
    var quizPackage = quizData.packages.find(function (item) { return item.id === packageId; });
    if (!quizPackage || !window.confirm('Hapus paket "' + quizPackage.title + '"?')) return;

    quizData.packages = quizData.packages.filter(function (item) {
      return item.id !== packageId;
    });
    document.getElementById("package-error").hidden = true;
    document.getElementById("question-package-count").textContent = String(quizData.packages.length);
    renderTryoutPackageList();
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
      ? entry.topic.title
      : "Judul materi tidak ditemukan";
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
    try {
      materialsData = {
        subjects: [
          { id: "matematika", name: "Matematika", chapters: [
            { id: "aljabar", name: "Aljabar", topics: [
              { id: "persamaan-linear", title: "Persamaan Linear Dua Variabel", duration: "15 menit", levels: ["smp", "sma"], status: "published", intro: "Pengantar persamaan linear dua variabel.", summary: "SPLDV dapat diselesaikan dengan substitusi atau eliminasi.", sections: [{ title: "Konsep", paragraphs: ["Persamaan linear dua variabel memuat dua variabel berpangkat satu."], bullets: [] }] },
              { id: "operasi-bentuk-aljabar", title: "Operasi Bentuk Aljabar", duration: "12 menit", levels: ["smp", "sma"], status: "published", intro: "Pengantar operasi bentuk aljabar.", summary: "Gabungkan suku sejenis untuk menyederhanakan bentuk aljabar.", sections: [{ title: "Konsep", paragraphs: ["Suku sejenis memiliki variabel dan pangkat yang sama."], bullets: [] }] }
            ] },
            { id: "geometri", name: "Geometri", topics: [
              { id: "teorema-pythagoras", title: "Teorema Pythagoras", duration: "10 menit", levels: ["smp", "sma"], status: "published", intro: "Pengantar Teorema Pythagoras.", summary: "Pada segitiga siku-siku, kuadrat sisi miring sama dengan jumlah kuadrat sisi lainnya.", sections: [{ title: "Konsep", paragraphs: ["Teorema Pythagoras berlaku pada segitiga siku-siku."], bullets: [] }] }
            ] }
          ] },
          { id: "ipa", name: "Ilmu Pengetahuan Alam", chapters: [
            { id: "ekosistem", name: "Ekosistem", topics: [
              { id: "komponen-ekosistem", title: "Komponen Ekosistem", duration: "10 menit", levels: ["smp", "sma"], status: "published", intro: "Pengantar komponen ekosistem.", summary: "Ekosistem terdiri atas komponen biotik dan abiotik.", sections: [{ title: "Konsep", paragraphs: ["Komponen biotik adalah makhluk hidup dan komponen abiotik adalah unsur tak hidup."], bullets: [] }] }
            ] }
          ] },
          { id: "bahasa-indonesia", name: "Bahasa Indonesia", chapters: [
            { id: "memahami-teks", name: "Memahami Teks", topics: [
              { id: "gagasan-utama", title: "Gagasan Utama dan Gagasan Pendukung", duration: "10 menit", levels: ["smp", "sma"], status: "published", intro: "Temukan inti dan detail pendukung paragraf.", summary: "Gagasan utama adalah inti paragraf.", sections: [{ title: "Konsep", paragraphs: ["Gagasan pendukung menjelaskan gagasan utama."], bullets: [] }] },
              { id: "simpulan-teks", title: "Menyimpulkan Isi Teks", duration: "10 menit", levels: ["smp", "sma"], status: "published", intro: "Rangkum informasi penting teks.", summary: "Simpulan dibuat berdasarkan isi teks.", sections: [{ title: "Konsep", paragraphs: ["Simpulan harus ringkas dan sesuai teks."], bullets: [] }] }
            ] }
          ] },
          { id: "bahasa-inggris", name: "Bahasa Inggris", chapters: [
            { id: "grammar", name: "Grammar", topics: [
              { id: "simple-past", title: "Simple Past Tense", duration: "12 menit", levels: ["smp", "sma"], status: "published", intro: "Gunakan bentuk lampau dalam kalimat.", summary: "Simple Past digunakan untuk kejadian lampau.", sections: [{ title: "Konsep", paragraphs: ["Kalimat positif menggunakan verb 2."], bullets: [] }] },
              { id: "present-continuous", title: "Present Continuous Tense", duration: "10 menit", levels: ["smp", "sma"], status: "published", intro: "Ungkapkan kegiatan yang sedang berlangsung.", summary: "Gunakan am/is/are + verb-ing.", sections: [{ title: "Konsep", paragraphs: ["Pilih to be sesuai subjek."], bullets: [] }] }
            ] }
          ] },
          { id: "ips", name: "Ilmu Pengetahuan Sosial", chapters: [
            { id: "sosial-ekonomi", name: "Sosial dan Ekonomi", topics: [
              { id: "interaksi-sosial-sma", title: "Bentuk Interaksi Sosial", duration: "12 menit", levels: ["sd", "smp", "sma"], status: "published", intro: "Pelajari bentuk hubungan antarindividu dan kelompok.", summary: "Interaksi sosial dapat berbentuk kerja sama dan konflik.", sections: [{ title: "Konsep", paragraphs: ["Gotong royong adalah bentuk kerja sama."], bullets: [] }] },
              { id: "kegiatan-ekonomi-sma", title: "Pelaku dan Kegiatan Ekonomi", duration: "12 menit", levels: ["sd", "smp", "sma"], status: "published", intro: "Mengenali produksi, distribusi, dan konsumsi.", summary: "Kegiatan ekonomi melibatkan berbagai pelaku.", sections: [{ title: "Konsep", paragraphs: ["Produksi menghasilkan barang atau jasa."], bullets: [] }] }
            ] }
          ] }
        ]
      };
      quizData = {
        questions: [
          { id: "q-persamaan-1", topicId: "persamaan-linear", prompt: "Jika x + y = 7 dan x - y = 1, maka nilai x adalah...", options: [{ id: "a", text: "3" }, { id: "b", text: "4" }, { id: "c", text: "5" }, { id: "d", text: "6" }], correctOptionId: "b", explanation: "2x = 8, sehingga x = 4.", status: "published" },
          { id: "q-aljabar-1", topicId: "operasi-bentuk-aljabar", prompt: "Hasil sederhana dari 2x + 5x - 3 adalah...", options: [{ id: "a", text: "7x + 3" }, { id: "b", text: "3x - 3" }, { id: "c", text: "7x - 3" }, { id: "d", text: "10x - 3" }], correctOptionId: "c", explanation: "Gabungkan suku sejenis.", status: "published" },
          { id: "q-pythagoras-1", topicId: "teorema-pythagoras", prompt: "Segitiga siku-siku memiliki sisi 3 cm dan 4 cm. Panjang sisi miringnya adalah...", options: [{ id: "a", text: "5 cm" }, { id: "b", text: "6 cm" }, { id: "c", text: "7 cm" }, { id: "d", text: "12 cm" }], correctOptionId: "a", explanation: "3² + 4² = 25, sehingga sisi miring adalah 5 cm.", status: "published" },
          { id: "q-ekosistem-1", topicId: "komponen-ekosistem", prompt: "Contoh komponen abiotik dalam ekosistem adalah...", options: [{ id: "a", text: "Tumbuhan" }, { id: "b", text: "Cahaya matahari" }, { id: "c", text: "Hewan" }, { id: "d", text: "Jamur" }], correctOptionId: "b", explanation: "Cahaya matahari adalah komponen tak hidup atau abiotik.", status: "published" },
          { id: "q-gagasan-utama-1", topicId: "gagasan-utama", prompt: "Kalimat yang memuat inti pembahasan suatu paragraf disebut...", options: [{ id: "a", text: "Kalimat penutup" }, { id: "b", text: "Kalimat pendukung" }, { id: "c", text: "Kalimat utama" }, { id: "d", text: "Kalimat sapaan" }], correctOptionId: "c", explanation: "Kalimat utama memuat gagasan utama paragraf.", status: "published" },
          { id: "q-simpulan-1", topicId: "simpulan-teks", prompt: "Simpulan isi teks sebaiknya dibuat berdasarkan...", options: [{ id: "a", text: "Pendapat orang lain yang tidak terkait" }, { id: "b", text: "Judul saja" }, { id: "c", text: "Informasi penting dalam teks" }, { id: "d", text: "Pengalaman pembaca saja" }], correctOptionId: "c", explanation: "Simpulan harus merangkum informasi penting yang terdapat dalam teks.", status: "published" },
          { id: "q-simple-past-1", topicId: "simple-past", prompt: "Kalimat Simple Past yang tepat adalah...", options: [{ id: "a", text: "She visits her grandmother yesterday." }, { id: "b", text: "She visited her grandmother yesterday." }, { id: "c", text: "She is visit her grandmother yesterday." }, { id: "d", text: "She will visit her grandmother yesterday." }], correctOptionId: "b", explanation: "Kejadian lampau menggunakan verb 2, yaitu visited.", status: "published" },
          { id: "q-present-continuous-1", topicId: "present-continuous", prompt: "Pola Present Continuous yang tepat adalah...", options: [{ id: "a", text: "subject + verb 2" }, { id: "b", text: "subject + am/is/are + verb-ing" }, { id: "c", text: "subject + did + verb 1" }, { id: "d", text: "subject + has + verb 3" }], correctOptionId: "b", explanation: "Present Continuous menggunakan am/is/are dan verb-ing.", status: "review" },
          { id: "q-interaksi-1", topicId: "interaksi-sosial-sma", prompt: "Gotong royong merupakan contoh interaksi sosial berupa...", options: [{ id: "a", text: "Konflik" }, { id: "b", text: "Kerja sama" }, { id: "c", text: "Persaingan" }, { id: "d", text: "Pertikaian" }], correctOptionId: "b", explanation: "Gotong royong adalah bentuk kerja sama dalam masyarakat.", status: "published" },
          { id: "q-ekonomi-1", topicId: "kegiatan-ekonomi-sma", prompt: "Kegiatan menghasilkan barang atau jasa disebut...", options: [{ id: "a", text: "Produksi" }, { id: "b", text: "Distribusi" }, { id: "c", text: "Konsumsi" }, { id: "d", text: "Investasi" }], correctOptionId: "a", explanation: "Produksi adalah kegiatan menghasilkan barang atau jasa.", status: "published" }
        ],
        packages: [
          { id: "tryout-matematika", title: "Try Out Matematika", durationMinutes: 10, questionIds: ["q-persamaan-1", "q-aljabar-1", "q-pythagoras-1"], status: "published" },
          { id: "tryout-ipa-bahasa", title: "Try Out IPA dan Bahasa", durationMinutes: 15, questionIds: ["q-ekosistem-1", "q-gagasan-utama-1", "q-simpulan-1"], status: "published" },
          { id: "tryout-bahasa-ips", title: "Try Out Bahasa dan IPS", durationMinutes: 15, questionIds: ["q-simple-past-1", "q-present-continuous-1", "q-interaksi-1", "q-ekonomi-1"], status: "review" }
        ]
      };
      document.getElementById("material-search").addEventListener("input", renderMaterialList);
      populateSubjectFilter("material-subject-filter");
      document.getElementById("material-status-filter").addEventListener("change", renderMaterialList);
      document.getElementById("material-subject-filter").addEventListener("change", renderMaterialList);
      document.getElementById("question-search").addEventListener("input", renderQuestionList);
      populateSubjectFilter("question-subject-filter");
      document.getElementById("question-status-filter").addEventListener("change", renderQuestionList);
      document.getElementById("question-subject-filter").addEventListener("change", renderQuestionList);
      document.getElementById("package-list").addEventListener("click", deleteTryoutPackage);
      document.getElementById("material-list").addEventListener("click", deleteMaterial);
      document.getElementById("question-list").addEventListener("click", deleteQuestion);
      renderMaterialList();
      renderQuestionList();
      renderPanel();
    } catch (error) {
      var message = "Data materi atau latihan tidak dapat dimuat. " + error.message;
      ["material-error", "material-review-error", "question-error", "question-review-error"].forEach(function (id) {
        var alert = document.getElementById(id);
        alert.hidden = false;
        alert.textContent = message;
      });
      console.error("Gagal memuat data admin:", error);
    }
  }

  var demoProgressStudents = [
    { name: "Justin Bieber", level: "SMP", subject: "Matematika", completed: 20, total: 24, practices: 36, score: 88, lastActiveDays: 0 },
    { name: "Cristiano Ronaldo", level: "SMA", subject: "IPA", completed: 16, total: 24, practices: 24, score: 82, lastActiveDays: 1 },
    { name: "Hermione Granger", level: "SMP", subject: "Bahasa Indonesia", completed: 10, total: 24, practices: 12, score: 65, lastActiveDays: 5 },
    { name: "Naruto Uzumaki", level: "SMA", subject: "Bahasa Inggris", completed: 18, total: 24, practices: 29, score: 79, lastActiveDays: 2 },
    { name: "Lionel Messi", level: "SMA", subject: "Matematika", completed: 23, total: 24, practices: 45, score: 94, lastActiveDays: 0 },
    { name: "Lisa (BLACKPINK)", level: "SMA", subject: "IPA", completed: 9, total: 24, practices: 10, score: 58, lastActiveDays: 7 },
    { name: "Taylor Swift", level: "SMP", subject: "Bahasa Inggris", completed: 14, total: 24, practices: 18, score: 74, lastActiveDays: 3 },
    { name: "MrBeast", level: "SMA", subject: "Bahasa Indonesia", completed: 6, total: 24, practices: 8, score: 61, lastActiveDays: 9 }
  ];

  function progressPercent(student) {
    return Math.round((student.completed / student.total) * 100);
  }

  function needsProgressAttention(student) {
    return progressPercent(student) < 45 || student.lastActiveDays >= 5;
  }

  function lastActiveLabel(days) {
    if (days === 0) return "Hari ini";
    if (days === 1) return "Kemarin";
    return days + " hari lalu";
  }

  function renderProgressStudentList() {
    var query = document.getElementById("progress-search").value.trim().toLocaleLowerCase("id");
    var subjectFilter = document.getElementById("progress-subject-filter").value;
    var levelFilter = document.getElementById("progress-level-filter").value;
    var statusFilter = document.getElementById("progress-status-filter").value;
    var students = demoProgressStudents.filter(function (student) {
      var isAttention = needsProgressAttention(student);
      return student.name.toLocaleLowerCase("id").indexOf(query) !== -1 &&
        (subjectFilter === "all" || student.subject === subjectFilter) &&
        (levelFilter === "all" || student.level === levelFilter) &&
        (statusFilter === "all" || (statusFilter === "attention") === isAttention);
    });
    document.getElementById("progress-visible-count").textContent = String(students.length);
    document.getElementById("progress-list-empty").hidden = students.length !== 0;
    document.getElementById("progress-student-list").innerHTML = students.map(function (student) {
      var percent = progressPercent(student);
      var attention = needsProgressAttention(student);
      return "<tr>" +
        '<td class="px-4 fw-semibold">' + escapeHTML(student.name) + "</td>" +
        "<td>" + student.level + "</td>" +
        "<td>" + escapeHTML(student.subject) + "</td>" +
        '<td><div class="d-flex flex-column gap-1"><span class="small">' + student.completed + " / " + student.total + "</span>" +
        '<div class="progress" role="progressbar" aria-label="Progress materi ' + escapeHTML(student.name) +
        '" aria-valuenow="' + percent + '" aria-valuemin="0" aria-valuemax="100" style="height:6px"><div class="progress-bar" style="width:' +
        percent + '%"></div></div></div></td>' +
        "<td>" + student.practices + "</td>" +
        "<td>" + student.score + " / 100</td>" +
        '<td class="text-nowrap">' + lastActiveLabel(student.lastActiveDays) + "</td>" +
        '<td class="px-4"><span class="badge rounded-pill ' + (attention ? "text-bg-warning" : "text-bg-success") + '">' +
        (attention ? "Perlu perhatian" : "Aktif") + "</span></td></tr>";
    }).join("");
  }

  function renderProgressDashboard() {
    var students = demoProgressStudents;
    var completion = students.reduce(function (sum, student) {
      return sum + progressPercent(student);
    }, 0) / students.length;
    var averageScore = students.reduce(function (sum, student) {
      return sum + student.score;
    }, 0) / students.length;
    document.getElementById("progress-student-count").textContent = String(students.length);
    document.getElementById("progress-average-completion").textContent = Math.round(completion) + "%";
    document.getElementById("progress-average-score").textContent = Math.round(averageScore) + " / 100";
    document.getElementById("progress-attention-count").textContent = String(students.filter(needsProgressAttention).length);

    var subjectSelect = document.getElementById("progress-subject-filter");
    var subjectNames = [];
    students.forEach(function (student) {
      if (subjectNames.indexOf(student.subject) === -1) subjectNames.push(student.subject);
    });
    subjectNames.forEach(function (name) {
      var option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      subjectSelect.appendChild(option);
    });

    var subjectContainer = document.getElementById("progress-subject-summary");
    subjectContainer.replaceChildren();
    subjectNames.forEach(function (name) {
      var subjectStudents = students.filter(function (student) { return student.subject === name; });
      var subjectCompletion = Math.round(subjectStudents.reduce(function (sum, student) {
        return sum + progressPercent(student);
      }, 0) / subjectStudents.length);
      var subjectScore = Math.round(subjectStudents.reduce(function (sum, student) {
        return sum + student.score;
      }, 0) / subjectStudents.length);
      var block = document.createElement("div");
      var heading = document.createElement("div");
      heading.className = "d-flex justify-content-between gap-2 small mb-2";
      var label = document.createElement("span");
      label.textContent = name;
      var values = document.createElement("strong");
      values.textContent = subjectCompletion + "%";
      heading.appendChild(label);
      heading.appendChild(values);
      var progress = document.createElement("div");
      progress.className = "progress mb-1";
      progress.setAttribute("role", "progressbar");
      progress.setAttribute("aria-label", "Progress materi " + name);
      progress.setAttribute("aria-valuenow", String(subjectCompletion));
      progress.setAttribute("aria-valuemin", "0");
      progress.setAttribute("aria-valuemax", "100");
      progress.style.height = "7px";
      var bar = document.createElement("div");
      bar.className = "progress-bar";
      bar.style.width = subjectCompletion + "%";
      progress.appendChild(bar);
      var score = document.createElement("span");
      score.className = "small text-secondary";
      score.textContent = "Nilai rata-rata " + subjectScore + " / 100";
      block.appendChild(heading);
      block.appendChild(progress);
      block.appendChild(score);
      subjectContainer.appendChild(block);
    });

    var chart = document.getElementById("progress-activity-chart");
    var dailyActivity = [
      { day: "Sen", count: 18 }, { day: "Sel", count: 24 }, { day: "Rab", count: 21 },
      { day: "Kam", count: 33 }, { day: "Jum", count: 29 }, { day: "Sab", count: 42 },
      { day: "Min", count: 37 }
    ];
    var maxActivity = Math.max.apply(null, dailyActivity.map(function (item) { return item.count; }));
    chart.replaceChildren();
    dailyActivity.forEach(function (item) {
      var column = document.createElement("div");
      column.className = "d-flex flex-column align-items-center flex-grow-1";
      var count = document.createElement("span");
      count.className = "small text-secondary mb-1";
      count.textContent = String(item.count);
      var track = document.createElement("div");
      track.className = "d-flex align-items-end justify-content-center w-100";
      track.style.height = "88px";
      var bar = document.createElement("div");
      bar.className = "bg-primary rounded-top";
      bar.style.width = "min(32px, 70%)";
      bar.style.height = Math.max(8, Math.round((item.count / maxActivity) * 76)) + "px";
      bar.setAttribute("aria-hidden", "true");
      track.appendChild(bar);
      var day = document.createElement("span");
      day.className = "small text-secondary mt-2";
      day.textContent = item.day;
      column.appendChild(count);
      column.appendChild(track);
      column.appendChild(day);
      chart.appendChild(column);
    });

    ["progress-search", "progress-subject-filter", "progress-level-filter", "progress-status-filter"].forEach(function (id) {
      var eventName = id === "progress-search" ? "input" : "change";
      document.getElementById(id).addEventListener(eventName, renderProgressStudentList);
    });
    renderProgressStudentList();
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

  document.querySelectorAll("[data-admin-toast]").forEach(function (button) {
    button.addEventListener("click", function () {
      document.getElementById("admin-toast-text").textContent = button.dataset.adminToast;
      bootstrap.Toast.getOrCreateInstance(document.getElementById("admin-toast")).show();
    });
  });

  window.addEventListener("hashchange", renderPanel);
  renderDashboardDate();
  initializeTeachers();
  initializeStudentTable();
  renderPanel();
  initializeContent();
  renderProgressDashboard();
})();
