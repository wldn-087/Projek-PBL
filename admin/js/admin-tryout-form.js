(function () {
  "use strict";

  var QUIZ_KEY = "siaplulusLatihanData";
  var MATERIAL_KEY = "siaplulusMateriaData";
  var editingId = new URLSearchParams(window.location.search).get("edit");
  var quizData;
  var materialData;
  var form = document.getElementById("tryout-form");
  var errorElement = document.getElementById("tryout-form-error");
  var questionList = document.getElementById("tryout-question-list");
  var questionSearch = document.getElementById("tryout-question-search");
  var questionSelect = document.getElementById("tryout-question-select");
  var addQuestionButton = document.getElementById("tryout-add-question");
  var selectedQuestionEmpty = document.getElementById("tryout-question-selected-empty");
  var availableQuestionEmpty = document.getElementById("tryout-question-empty");
  var questionEntries = [];
  var selectedQuestionIds = [];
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

  function renderQuestionOptions() {
    var query = questionSearch.value.trim().toLocaleLowerCase("id");
    var selected = Object.create(null);
    selectedQuestionIds.forEach(function (id) { selected[id] = true; });
    questionSelect.replaceChildren(new Option("Pilih soal", ""));
    var availableCount = 0;

    questionEntries.forEach(function (entry) {
      var id = entry.question.id;
      var searchText = (
        entry.question.prompt + " " + entry.topic.title + " " + entry.subject
      ).toLocaleLowerCase("id");
      if (selected[id] || searchText.indexOf(query) === -1) return;

      var option = new Option(
        entry.subject + " · " + entry.topic.title + " — " + entry.question.prompt,
        id
      );
      questionSelect.appendChild(option);
      availableCount++;
    });

    availableQuestionEmpty.hidden = availableCount > 0;
    availableQuestionEmpty.textContent = query
      ? "Tidak ada soal yang cocok dengan pencarian."
      : selectedQuestionIds.length
        ? "Semua soal yang tersedia sudah ditambahkan."
        : "Belum ada soal yang dapat dimasukkan ke paket.";
    addQuestionButton.disabled = true;
  }

  function renderSelectedQuestions() {
    questionList.replaceChildren();
    var renderedCount = 0;
    selectedQuestionIds.forEach(function (id) {
      var entry = questionEntries.find(function (item) {
        return item.question.id === id;
      });
      if (!entry) return;

      var row = document.createElement("div");
      row.className = "d-flex align-items-start justify-content-between gap-3 border rounded-3 p-3";
      var details = document.createElement("div");
      details.className = "flex-grow-1";
      var subject = document.createElement("strong");
      subject.className = "d-block small";
      subject.textContent = entry.subject + " · " + entry.topic.title;
      var prompt = document.createElement("span");
      prompt.className = "d-block small text-secondary mt-1";
      prompt.textContent = entry.question.prompt;
      details.appendChild(subject);
      details.appendChild(prompt);
      var status = entry.question.status || "published";
      var badge = document.createElement("span");
      badge.className = "badge rounded-pill mt-2 " +
        (status === "published" ? "text-bg-success" :
          status === "review" ? "text-bg-warning" : "text-bg-secondary");
      badge.textContent = status === "published" ? "Terbit" :
        status === "review" ? "Perlu tinjauan" : "Draft";
      details.appendChild(badge);
      var removeButton = document.createElement("button");
      removeButton.className = "btn btn-sm btn-outline-danger flex-shrink-0";
      removeButton.type = "button";
      removeButton.dataset.removeQuestion = id;
      removeButton.setAttribute("aria-label", "Hapus soal " + entry.question.prompt);
      removeButton.innerHTML = '<i class="bi bi-trash" aria-hidden="true"></i>';
      row.appendChild(details);
      row.appendChild(removeButton);
      questionList.appendChild(row);
      renderedCount++;
    });

    selectedQuestionEmpty.hidden = renderedCount > 0;
    document.getElementById("tryout-question-count").textContent = String(renderedCount);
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
    questionEntries = getQuestionEntries();
    selectedQuestionIds = quizPackage
      ? quizPackage.questionIds.filter(function (id) {
        return questionEntries.some(function (entry) { return entry.question.id === id; });
      })
      : [];
    renderSelectedQuestions();
    renderQuestionOptions();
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
    var selectedIds = selectedQuestionIds.slice();
    var selectedEntries = questionEntries.filter(function (entry) {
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

  try {
    materialData = JSON.parse(localStorage.getItem(MATERIAL_KEY));
    quizData = JSON.parse(localStorage.getItem(QUIZ_KEY));
    if (!materialData || !Array.isArray(materialData.subjects) ||
        !quizData || !Array.isArray(quizData.questions) ||
        !Array.isArray(quizData.packages)) {
      throw new Error("Struktur data materi atau Try Out tidak valid.");
    }
    loadForm();
  } catch (error) {
    showError("Data paket Try Out tidak dapat dimuat. " + error.message);
    console.error("Gagal memuat form paket Try Out:", error);
  }

  questionSearch.addEventListener("input", renderQuestionOptions);
  questionSelect.addEventListener("change", function () {
    addQuestionButton.disabled = !questionSelect.value;
  });
  addQuestionButton.addEventListener("click", function () {
    if (!questionSelect.value) return;
    selectedQuestionIds.push(questionSelect.value);
    renderSelectedQuestions();
    renderQuestionOptions();
  });
  questionList.addEventListener("click", function (event) {
    var removeButton = event.target.closest("[data-remove-question]");
    if (!removeButton) return;
    selectedQuestionIds = selectedQuestionIds.filter(function (id) {
      return id !== removeButton.dataset.removeQuestion;
    });
    renderSelectedQuestions();
    renderQuestionOptions();
  });
  form.addEventListener("submit", save);
})();
