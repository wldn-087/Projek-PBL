(function () {
  "use strict";

  if (localStorage.getItem("siaplulusRole") !== "admin") {
    window.location.href = "../login.html";
    return;
  }

  var QUIZ_KEY = "siaplulusLatihanData";
  var MATERIAL_KEY = "siaplulusMateriaData";
  var editingId = new URLSearchParams(window.location.search).get("edit");
  var quizData;
  var materialData;
  var form = document.getElementById("tryout-form");
  var errorElement = document.getElementById("tryout-form-error");
  var questionList = document.getElementById("tryout-question-list");
  var questionSearch = document.getElementById("tryout-question-search");
  var submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  function showError(message) {
    errorElement.hidden = false;
    errorElement.textContent = message;
  }

  function getQuestionEntries() {
    var topics = Object.create(null);
    materialData.subjects.forEach(function (subject) {
      subject.chapters.forEach(function (chapter) {
        chapter.topics.forEach(function (topic) {
          topics[topic.id] = {
            topic: topic,
            subject: subject.name
          };
        });
      });
    });

    return quizData.questions.map(function (question) {
      var material = topics[question.topicId];
      return material ? {
        question: question,
        topic: material.topic,
        subject: material.subject
      } : null;
    }).filter(Boolean);
  }

  function updateQuestionCount() {
    var selectedCount = questionList.querySelectorAll('input[type="checkbox"]:checked').length;
    document.getElementById("tryout-question-count").textContent = String(selectedCount);
  }

  function filterQuestions() {
    var query = questionSearch.value.trim().toLocaleLowerCase("id");
    questionList.querySelectorAll("[data-search]").forEach(function (item) {
      item.hidden = item.dataset.search.indexOf(query) === -1;
    });
  }

  function renderQuestionOptions(selectedIds) {
    var selected = Object.create(null);
    selectedIds.forEach(function (id) { selected[id] = true; });
    questionList.replaceChildren();

    getQuestionEntries().forEach(function (entry, index) {
      var row = document.createElement("div");
      row.className = "form-check border rounded-3 p-3 ps-5";
      row.dataset.search = (
        entry.question.prompt + " " + entry.topic.title + " " + entry.subject
      ).toLocaleLowerCase("id");

      var checkbox = document.createElement("input");
      checkbox.className = "form-check-input";
      checkbox.type = "checkbox";
      checkbox.id = "tryout-question-" + index;
      checkbox.value = entry.question.id;
      checkbox.checked = Boolean(selected[entry.question.id]);
      checkbox.addEventListener("change", updateQuestionCount);

      var label = document.createElement("label");
      label.className = "form-check-label d-block";
      label.htmlFor = checkbox.id;
      var subject = document.createElement("strong");
      subject.className = "d-block small";
      subject.textContent = entry.subject + " · " + entry.topic.title;
      var prompt = document.createElement("span");
      prompt.className = "d-block small text-secondary mt-1";
      prompt.textContent = entry.question.prompt;
      var status = document.createElement("span");
      status.className = "badge rounded-pill mt-2 " +
        ((entry.question.status || "published") === "published"
          ? "text-bg-success"
          : ((entry.question.status === "review") ? "text-bg-warning" : "text-bg-secondary"));
      status.textContent = (entry.question.status || "published") === "published"
        ? "Terbit"
        : ((entry.question.status === "review") ? "Perlu tinjauan" : "Draft");
      label.appendChild(subject);
      label.appendChild(prompt);
      label.appendChild(status);
      row.appendChild(checkbox);
      row.appendChild(label);
      questionList.appendChild(row);
    });

    document.getElementById("tryout-question-empty").hidden = questionList.children.length > 0;
    updateQuestionCount();
    filterQuestions();
  }

  function findPackage(id) {
    return quizData.packages.find(function (item) { return item.id === id; }) || null;
  }

  function loadForm() {
    var quizPackage = findPackage(editingId);
    document.getElementById("tryout-form-heading").textContent =
      quizPackage ? "Edit Paket Try Out" : "Tambah Paket Try Out";
    submitButton.disabled = Boolean(editingId && !quizPackage);
    if (editingId && !quizPackage) {
      showError("Paket Try Out tidak ditemukan. Kembali ke bank soal dan pilih paket yang tersedia.");
    }

    document.getElementById("tryout-title").value = quizPackage ? quizPackage.title : "";
    document.getElementById("tryout-duration").value =
      quizPackage ? quizPackage.durationMinutes : 15;
    document.getElementById("tryout-status").value =
      quizPackage ? (quizPackage.status || "published") : "draft";
    renderQuestionOptions(quizPackage ? quizPackage.questionIds : []);
    if (!editingId || quizPackage) submitButton.disabled = false;
  }

  function slugify(value) {
    return value.toLocaleLowerCase("id").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function save(event) {
    event.preventDefault();
    errorElement.hidden = true;

    var title = document.getElementById("tryout-title").value.trim();
    var duration = Number(document.getElementById("tryout-duration").value);
    var status = document.getElementById("tryout-status").value;
    var selectedIds = Array.from(
      questionList.querySelectorAll('input[type="checkbox"]:checked')
    ).map(function (input) { return input.value; });
    var selectedEntries = getQuestionEntries().filter(function (entry) {
      return selectedIds.indexOf(entry.question.id) !== -1;
    });

    if (!title || !Number.isInteger(duration) || duration < 1 || duration > 300) {
      showError("Isi nama paket dan durasi bilangan bulat antara 1 sampai 300 menit.");
      return;
    }
    if (!selectedEntries.length) {
      showError("Pilih minimal satu soal untuk paket Try Out.");
      return;
    }
    if (status === "published" && selectedEntries.some(function (entry) {
      return (entry.question.status || "published") !== "published" ||
        (entry.topic.status && entry.topic.status !== "published");
    })) {
      showError("Paket terbit hanya dapat memuat soal terbit dengan materi terbit.");
      return;
    }

    var candidate = JSON.parse(JSON.stringify(quizData));
    var existingPackage = findPackage(editingId);
    if (editingId && !existingPackage) {
      showError("Paket Try Out tidak ditemukan. Muat ulang halaman lalu coba lagi.");
      return;
    }

    var packageId = editingId || "tryout-" + (slugify(title) || "paket");
    var baseId = packageId;
    var suffix = 2;
    while (candidate.packages.some(function (item) {
      return item.id === packageId && packageId !== editingId;
    })) {
      packageId = baseId + "-" + suffix++;
    }

    var updatedPackage = {
      id: packageId,
      title: title,
      durationMinutes: duration,
      questionIds: selectedIds,
      status: status
    };
    var packageIndex = candidate.packages.findIndex(function (item) {
      return item.id === editingId;
    });
    if (packageIndex === -1) candidate.packages.push(updatedPackage);
    else candidate.packages[packageIndex] = updatedPackage;

    try {
      localStorage.setItem(QUIZ_KEY, JSON.stringify(candidate));
    } catch (error) {
      showError("Paket Try Out tidak dapat disimpan di penyimpanan browser. Periksa ruang penyimpanan lalu coba lagi.");
      console.error("Gagal menyimpan paket Try Out:", error);
      return;
    }
    window.location.href = "dashboard.html#soal";
  }

  window.SiapLulusData.initialize([MATERIAL_KEY, QUIZ_KEY])
    .then(function () {
      materialData = JSON.parse(localStorage.getItem(MATERIAL_KEY));
      quizData = JSON.parse(localStorage.getItem(QUIZ_KEY));
      if (!materialData || !Array.isArray(materialData.subjects) ||
          !quizData || !Array.isArray(quizData.questions) ||
          !Array.isArray(quizData.packages)) {
        throw new Error("Struktur data materi atau Try Out tidak valid.");
      }
      loadForm();
    })
    .catch(function (error) {
      showError("Data paket Try Out tidak dapat dimuat. " + error.message);
      console.error("Gagal memuat form paket Try Out:", error);
    });

  questionSearch.addEventListener("input", filterQuestions);
  form.addEventListener("submit", save);
})();
