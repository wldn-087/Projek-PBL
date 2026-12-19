(function () {
  "use strict";

  var params = new URLSearchParams(window.location.search);
  var mode = params.get("mode") === "tryout" ? "tryout" : "practice";
  var level = params.get("jenjang") || "";
  var bank = document.getElementById("quiz-question-bank");
  var session = document.getElementById("quiz-session");
  var sessionTitle = document.getElementById("session-title") || document.getElementById("quiz-session-title");
  var sessionLabel = document.getElementById("quiz-session-label");
  var step = document.getElementById("quiz-step");
  var timer = document.getElementById("quiz-timer");
  var timerStatus = document.getElementById("quiz-timer-status");
  var progress = document.getElementById("quiz-progress");
  var progressBar = document.getElementById("quiz-progress-bar");
  var answeredLabel = document.getElementById("quiz-answered");
  var practiceControls = document.getElementById("quiz-practice-controls");
  var tryoutNavigation = document.getElementById("quiz-tryout-navigation");
  var tryoutControls = document.getElementById("quiz-tryout-controls");
  var checkButton = document.getElementById("practice-check");
  var nextButton = document.getElementById("practice-next");
  var questions = [];
  var active = [];
  var answers = Object.create(null);
  var marked = Object.create(null);
  var index = 0;
  var timerId = null;
  var finishTimer = 0;
  var finished = false;

  function allQuestions() {
    return Array.from(bank.querySelectorAll("[data-question-id]"));
  }

  function findQuestion(id) {
    return allQuestions().find(function (question) { return question.dataset.questionId === id; });
  }

  function levelMatches(question) {
    return !level || (question.dataset.levels || "").split(/\s+/).indexOf(level) !== -1;
  }

  function selectedAnswer(question) {
    var selected = question.querySelector("input:checked");
    return selected ? selected.value : "";
  }

  function answeredCount() {
    return active.filter(function (question) { return Boolean(answers[question.dataset.questionId]); }).length;
  }

  function hideQuestions() {
    allQuestions().forEach(function (question) { question.hidden = true; });
  }

  function showQuestion() {
    var question = active[index];
    if (!question) return;
    hideQuestions();
    question.hidden = false;
    question.querySelectorAll("input[type=radio]").forEach(function (input) {
      input.checked = answers[question.dataset.questionId] === input.value;
      input.disabled = false;
    });
    question.querySelector("[data-question-feedback]").hidden = true;
    step.textContent = "Soal " + (index + 1) + " dari " + active.length;
    answeredLabel.textContent = mode === "tryout" ? answeredCount() + " dijawab" : "";
    var percent = Math.round(((index + 1) / active.length) * 100);
    progress.setAttribute("aria-valuenow", String(percent));
    progressBar.style.width = percent + "%";
    if (mode === "practice") {
      checkButton.hidden = false;
      checkButton.disabled = !selectedAnswer(question);
      nextButton.hidden = true;
    } else {
      document.getElementById("tryout-previous").disabled = index === 0;
      document.getElementById("tryout-next").disabled = index === active.length - 1;
      updateGrid();
      updateMarkButton();
    }
  }

  function showSession(title) {
    document.getElementById("latihan-loading").hidden = true;
    document.getElementById("practice-panel").hidden = mode !== "practice";
    document.getElementById("tryout-panel").hidden = false;
    session.hidden = false;
    sessionTitle.textContent = title;
    sessionLabel.textContent = mode === "practice" ? "LATIHAN MATERI" : "TRYOUT PAKET";
    practiceControls.hidden = mode !== "practice";
    tryoutNavigation.hidden = mode !== "tryout";
    tryoutControls.hidden = mode !== "tryout";
    timer.hidden = mode !== "tryout";
    var questionColumn = document.getElementById("quiz-question-column");
    questionColumn.classList.toggle("col-lg-8", mode === "tryout");
    questionColumn.classList.toggle("col-lg-12", mode === "practice");
  }

  function startPractice() {
    var subject = params.get("mapel");
    var topic = params.get("topik") || "all";
    var topicOption = Array.from(document.getElementById("practice-topic").options)
      .find(function (option) { return option.value === topic; });
    active = allQuestions().filter(function (question) {
      if (!levelMatches(question)) return false;
      if (topic !== "all") return question.dataset.topicId === topic;
      if (!subject) return true;
      var subjectTopics = {
        matematika: ["persamaan-linear", "operasi-bentuk-aljabar", "teorema-pythagoras", "luas-bangun-datar", "operasi-hitung-sd", "pecahan-sd"],
        ipa: ["tata-surya", "rotasi-dan-revolusi-bumi", "komponen-ekosistem", "rantai-makanan", "bagian-tumbuhan-sd", "energi-benda-sd"],
        "bahasa-indonesia": ["gagasan-utama", "simpulan-teks", "teks-eksplanasi", "teks-persuasif", "unsur-cerita-anak", "kalimat-perintah-sd"],
        "bahasa-inggris": ["simple-past", "present-continuous", "descriptive-text", "main-idea", "greetings-sd", "colors-numbers-sd"],
        ips: ["interaksi-sosial-sma", "kegiatan-ekonomi-sma"]
      };
      return (subjectTopics[subject] || []).indexOf(question.dataset.topicId) !== -1;
    });
    if (!active.length) {
      document.getElementById("practice-empty").hidden = false;
      document.getElementById("practice-empty").querySelector("[data-empty-message]").textContent = "Belum ada soal untuk kategori ini.";
      session.hidden = true;
      return;
    }
    showSession(topicOption ? topicOption.textContent : "Latihan Materi");
    showQuestion();
  }

  function checkAnswer() {
    var question = active[index];
    var answer = selectedAnswer(question);
    if (!answer) return;
    answers[question.dataset.questionId] = answer;
    question.querySelectorAll("input[type=radio]").forEach(function (input) { input.disabled = true; });
    var correct = answer === question.dataset.correctOption;
    var feedback = question.querySelector("[data-question-feedback]");
    feedback.className = "alert mt-4 mb-0 " + (correct ? "alert-success" : "alert-danger");
    feedback.textContent = (correct ? "Benar. " : "Belum tepat. ") +
      question.querySelector("[data-question-explanation]").textContent;
    feedback.hidden = false;
    checkButton.hidden = true;
    nextButton.hidden = false;
  }

  function finishPractice() {
    var correct = active.filter(function (question) {
      return answers[question.dataset.questionId] === question.dataset.correctOption;
    }).length;
    session.hidden = true;
    document.getElementById("practice-panel").hidden = false;
    document.getElementById("practice-result").hidden = false;
    document.getElementById("practice-result-score").textContent = correct + " dari " + active.length + " soal benar";
  }

  function formatTime(seconds) {
    var minutes = Math.floor(seconds / 60);
    var rest = seconds % 60;
    return (minutes < 10 ? "0" : "") + minutes + ":" + (rest < 10 ? "0" : "") + rest;
  }

  function updateTimer() {
    var seconds = Math.max(0, Math.ceil((finishTimer - Date.now()) / 1000));
    timer.textContent = formatTime(seconds);
    if (seconds === 0) collectTryout(true);
  }

  function updateGrid() {
    var grid = document.getElementById("tryout-question-grid");
    var summary = document.getElementById("tryout-question-grid-summary");
    var markedCount = 0;
    active.forEach(function (question, questionIndex) {
      var button = grid.querySelector('[data-question-index="' + questionIndex + '"]');
      if (!button) return;
      var isAnswered = Boolean(answers[question.dataset.questionId]);
      var isMarked = Boolean(marked[question.dataset.questionId]);
      if (isMarked) markedCount++;
      button.className = "btn btn-sm w-100 py-2 " +
        (isAnswered ? "btn-success" : (questionIndex === index ? "btn-primary" : "btn-outline-secondary"));
      button.classList.toggle("border-warning", isMarked);
      button.classList.toggle("border-3", isMarked);
    });
    summary.textContent = answeredCount() + " dari " + active.length + " dijawab · " + markedCount + " ditandai";
  }

  function buildGrid() {
    var grid = document.getElementById("tryout-question-grid");
    grid.replaceChildren();
    active.forEach(function (_, questionIndex) {
      var column = document.createElement("div");
      column.className = "col";
      var button = document.createElement("button");
      button.type = "button";
      button.dataset.questionIndex = String(questionIndex);
      button.textContent = String(questionIndex + 1);
      column.appendChild(button);
      grid.appendChild(column);
    });
  }

  function updateMarkButton() {
    var question = active[index];
    var isMarked = Boolean(marked[question.dataset.questionId]);
    var button = document.getElementById("tryout-mark");
    button.setAttribute("aria-pressed", String(isMarked));
    button.querySelector("span").textContent = isMarked ? "Hapus tanda" : "Tandai soal";
  }

  function startTryout() {
    var ids = (params.get("soal") || "").split(",").filter(Boolean);
    active = ids.map(findQuestion).filter(function (question) {
      return question && levelMatches(question);
    });
    if (!active.length) {
      var error = document.getElementById("latihan-load-error");
      error.hidden = false;
      error.textContent = "Paket Try Out ini tidak memiliki soal yang tersedia.";
      return;
    }
    showSession(params.get("judul") || "Try Out");
    buildGrid();
    finishTimer = Date.now() + (Number(params.get("durasi")) || 10) * 60 * 1000;
    updateTimer();
    timerId = window.setInterval(updateTimer, 1000);
    showQuestion();
  }

  function optionText(question, optionId) {
    var input = Array.from(question.querySelectorAll("input[type=radio]"))
      .find(function (item) { return item.value === optionId; });
    return input ? input.parentElement.textContent.trim() : "Belum dijawab";
  }

  function collectTryout(expired) {
    if (finished) return;
    finished = true;
    if (timerId !== null) window.clearInterval(timerId);
    var correct = active.filter(function (question) {
      return answers[question.dataset.questionId] === question.dataset.correctOption;
    }).length;
    var score = Math.round(correct / active.length * 100);
    session.hidden = true;
    document.getElementById("tryout-result").hidden = false;
    document.getElementById("tryout-result-title").textContent = score + " / 100";
    document.getElementById("tryout-result-summary").textContent =
      correct + " dari " + active.length + " soal benar · " +
      answeredCount() + " dari " + active.length + " soal dijawab" +
      (expired ? " · Waktu habis, Try Out dikumpulkan otomatis." : "");
    var review = document.getElementById("tryout-review");
    review.replaceChildren();
    active.forEach(function (question, questionIndex) {
      var card = document.getElementById("tryout-review-template").content.firstElementChild.cloneNode(true);
      card.querySelector("[data-review-prompt]").textContent =
        "Soal " + (questionIndex + 1) + ": " + question.querySelector("[data-question-prompt]").textContent;
      card.querySelector("[data-review-answer]").textContent =
        "Jawabanmu: " + optionText(question, answers[question.dataset.questionId]);
      card.querySelector("[data-review-correct]").textContent =
        "Jawaban benar: " + optionText(question, question.dataset.correctOption);
      card.querySelector("[data-review-explanation]").textContent =
        question.querySelector("[data-question-explanation]").textContent;
      review.appendChild(card);
    });
  }

  bank.addEventListener("change", function (event) {
    if (!event.target.matches("input[type=radio]")) return;
    var question = event.target.closest("[data-question-id]");
    answers[question.dataset.questionId] = event.target.value;
    if (mode === "practice") checkButton.disabled = false;
    else {
      answeredLabel.textContent = answeredCount() + " dijawab";
      updateGrid();
    }
  });
  checkButton.addEventListener("click", checkAnswer);
  nextButton.addEventListener("click", function () {
    if (index < active.length - 1) {
      index++;
      showQuestion();
    } else {
      finishPractice();
    }
  });
  document.getElementById("practice-retry").addEventListener("click", function () {
    answers = Object.create(null);
    index = 0;
    document.getElementById("practice-result").hidden = true;
    session.hidden = false;
    showQuestion();
  });
  document.getElementById("practice-change-topic").addEventListener("click", function () {
    window.location.href = "latihan.html";
  });
  document.getElementById("tryout-previous").addEventListener("click", function () {
    if (index > 0) { index--; showQuestion(); }
  });
  document.getElementById("tryout-next").addEventListener("click", function () {
    if (index < active.length - 1) { index++; showQuestion(); }
  });
  document.getElementById("tryout-submit").addEventListener("click", function () { collectTryout(false); });
  document.getElementById("tryout-question-grid").addEventListener("click", function (event) {
    var button = event.target.closest("[data-question-index]");
    if (!button) return;
    index = Number(button.dataset.questionIndex);
    showQuestion();
  });
  document.getElementById("tryout-mark").addEventListener("click", function () {
    var id = active[index].dataset.questionId;
    marked[id] = !marked[id];
    updateGrid();
    updateMarkButton();
  });
  document.getElementById("tryout-retry").addEventListener("click", function () {
    window.location.reload();
  });
  document.querySelectorAll("[data-quiz-cancel]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (timerId !== null) window.clearInterval(timerId);
      window.location.href = mode === "tryout" ? "latihan.html?menu=tryout" : "latihan.html";
    });
  });

  document.getElementById("latihan-loading").hidden = true;
  questions = allQuestions();
  if (mode === "tryout") startTryout();
  else startPractice();
})();
