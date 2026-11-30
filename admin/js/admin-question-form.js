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
  var form = document.getElementById("question-form");
  var errorElement = document.getElementById("question-form-error");
  var optionIds = ["a", "b", "c", "d"];

  function showError(message) {
    errorElement.hidden = false;
    errorElement.textContent = message;
  }

  function getTopics() {
    var topics = [];
    materialData.subjects.forEach(function (subject) {
      subject.chapters.forEach(function (chapter) {
        chapter.topics.forEach(function (topic) {
          topics.push({
            id: topic.id,
            title: topic.title,
            subject: subject.name,
            chapter: chapter.name,
            status: topic.status || "published"
          });
        });
      });
    });
    return topics;
  }

  function findQuestion(id) {
    return quizData.questions.find(function (question) {
      return question.id === id;
    }) || null;
  }

  function renderTopicOptions(question) {
    var select = document.getElementById("question-topic");
    getTopics().forEach(function (topic) {
      var option = document.createElement("option");
      option.value = topic.id;
      option.textContent = topic.subject + " · " + topic.chapter + " · " + topic.title +
        (topic.status === "published" ? "" : " · " + (topic.status === "review" ? "Perlu tinjauan" : "Draft"));
      select.appendChild(option);
    });
    if (question) select.value = question.topicId;
  }

  function renderOptions(question) {
    var container = document.getElementById("question-options");
    container.replaceChildren();
    optionIds.forEach(function (id) {
      var option = question && question.options.find(function (item) { return item.id === id; });
      var row = document.createElement("div");
      row.className = "input-group";
      var marker = document.createElement("span");
      marker.className = "input-group-text";
      marker.textContent = id.toUpperCase();
      var input = document.createElement("input");
      input.className = "form-control";
      input.type = "text";
      input.id = "question-option-" + id;
      input.dataset.optionId = id;
      input.required = true;
      input.maxLength = 500;
      input.value = option ? option.text : "";
      var choice = document.createElement("span");
      choice.className = "input-group-text";
      var radio = document.createElement("input");
      radio.className = "form-check-input m-0";
      radio.type = "radio";
      radio.name = "question-correct-option";
      radio.value = id;
      radio.setAttribute("aria-label", "Jadikan pilihan " + id.toUpperCase() + " sebagai jawaban benar");
      radio.checked = question ? question.correctOptionId === id : id === "a";
      choice.appendChild(radio);
      row.appendChild(marker);
      row.appendChild(input);
      row.appendChild(choice);
      container.appendChild(row);
    });
  }

  function loadForm() {
    var question = findQuestion(editingId);
    document.getElementById("question-form-heading").textContent = question ? "Edit Soal" : "Tambah Soal";
    form.querySelector('button[type="submit"]').disabled = Boolean(editingId && !question);
    if (editingId && !question) {
      showError("Soal yang akan diedit tidak ditemukan. Kembali ke daftar dan pilih soal yang tersedia.");
    }
    renderTopicOptions(question);
    renderOptions(question);
    if (!question) {
      document.getElementById("question-status").value = "draft";
      return;
    }
    document.getElementById("question-prompt").value = question.prompt;
    document.getElementById("question-explanation").value = question.explanation;
    document.getElementById("question-status").value = question.status || "published";
  }

  function slugify(value) {
    return value.toLocaleLowerCase("id").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function save(event) {
    event.preventDefault();
    errorElement.hidden = true;
    var selectedOption = form.querySelector('input[name="question-correct-option"]:checked');
    if (!selectedOption) {
      showError("Pilih kunci jawaban yang benar.");
      return;
    }
    var topicId = document.getElementById("question-topic").value;
    var topic = getTopics().find(function (item) { return item.id === topicId; });
    if (!topic) {
      showError("Submateri tidak valid. Pilih submateri yang tersedia.");
      return;
    }
    var status = document.getElementById("question-status").value;
    if (status === "published" && topic.status !== "published") {
      showError("Terbitkan submateri terlebih dahulu sebelum menerbitkan soal ini.");
      return;
    }

    var options = optionIds.map(function (id) {
      return {
        id: id,
        text: document.getElementById("question-option-" + id).value.trim()
      };
    });
    var prompt = document.getElementById("question-prompt").value.trim();
    var explanation = document.getElementById("question-explanation").value.trim();
    if (!prompt || !explanation || options.some(function (option) { return !option.text; })) {
      showError("Pertanyaan, seluruh pilihan jawaban, dan pembahasan wajib diisi.");
      return;
    }
    var candidate = JSON.parse(JSON.stringify(quizData));
    var previous = findQuestion(editingId);
    if (editingId && !previous) {
      showError("Soal tidak ditemukan. Muat ulang halaman lalu coba lagi.");
      return;
    }
    var questionId = editingId || "q-" + (slugify(prompt).slice(0, 60) || "baru");
    var baseId = questionId;
    var suffix = 2;
    while (candidate.questions.some(function (item) {
      return item.id === questionId && questionId !== editingId;
    })) {
      questionId = baseId + "-" + suffix++;
    }
    var question = {
      id: questionId,
      topicId: topicId,
      prompt: prompt,
      options: options,
      correctOptionId: selectedOption.value,
      explanation: explanation,
      status: status
    };
    var previousIndex = candidate.questions.findIndex(function (item) {
      return item.id === editingId;
    });
    if (previousIndex === -1) candidate.questions.push(question);
    else candidate.questions[previousIndex] = question;

    try {
      localStorage.setItem(QUIZ_KEY, JSON.stringify(candidate));
    } catch (error) {
      showError("Soal tidak dapat disimpan di penyimpanan browser. Periksa ruang penyimpanan lalu coba lagi.");
      console.error("Gagal menyimpan soal:", error);
      return;
    }
    window.location.href = "dashboard.html#soal-review/" + encodeURIComponent(questionId);
  }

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
    .then(function (loaded) {
      var savedMaterials = localStorage.getItem(MATERIAL_KEY);
      var savedQuiz = localStorage.getItem(QUIZ_KEY);
      materialData = savedMaterials ? JSON.parse(savedMaterials) : loaded[0];
      quizData = savedQuiz ? JSON.parse(savedQuiz) : loaded[1];
      if (!materialData || !Array.isArray(materialData.subjects) ||
          !quizData || !Array.isArray(quizData.questions)) {
        throw new Error("Struktur data materi atau latihan tidak valid.");
      }
      loadForm();
    })
    .catch(function (error) {
      showError("Data soal tidak dapat dimuat. " + error.message);
      form.querySelector('button[type="submit"]').disabled = true;
      console.error("Gagal memuat form soal:", error);
    });

  form.addEventListener("submit", save);
})();
