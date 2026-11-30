(function () {
  "use strict";

  var subjectSelect = document.getElementById("practice-subject");
  var topicSelect = document.getElementById("practice-topic");
  var practiceSetup = document.getElementById("practice-setup");
  var practiceEmpty = document.getElementById("practice-empty");
  var practiceResult = document.getElementById("practice-result");
  var tryoutPanel = document.getElementById("tryout-panel");
  var tryoutPackages = document.getElementById("tryout-packages");
  var tryoutResult = document.getElementById("tryout-result");
  var quizSession = document.getElementById("quiz-session");
  var sessionTitle = document.getElementById("quiz-session-title");
  var sessionLabel = document.getElementById("quiz-session-label");
  var quizStep = document.getElementById("quiz-step");
  var quizTimer = document.getElementById("quiz-timer");
  var quizTimerStatus = document.getElementById("quiz-timer-status");
  var quizProgress = document.getElementById("quiz-progress");
  var quizProgressBar = document.getElementById("quiz-progress-bar");
  var quizProgressLabel = document.getElementById("quiz-progress-label");
  var quizAnswered = document.getElementById("quiz-answered");
  var questionBank = document.getElementById("quiz-question-bank");
  var practiceControls = document.getElementById("quiz-practice-controls");
  var tryoutControls = document.getElementById("quiz-tryout-controls");
  var practiceCheck = document.getElementById("practice-check");
  var practiceNext = document.getElementById("practice-next");
  var practiceResultScore = document.getElementById("practice-result-score");
  var practiceResultMessage = document.getElementById("practice-result-message");
  var tryoutPrevious = document.getElementById("tryout-previous");
  var tryoutNext = document.getElementById("tryout-next");
  var tryoutSubmit = document.getElementById("tryout-submit");
  var tryoutResultTitle = document.getElementById("tryout-result-title");
  var tryoutResultSummary = document.getElementById("tryout-result-summary");
  var tryoutReview = document.getElementById("tryout-review");
  var practiceTab = document.getElementById("practice-tab");
  var tryoutTab = document.getElementById("tryout-tab");
  var practicePanel = document.getElementById("practice-panel");
  var originalTopicOptions = Array.prototype.slice.call(topicSelect.options);
  var mode = "";
  var currentQuestions = [];
  var answers = Object.create(null);
  var currentIndex = 0;
  var currentPackage = null;
  var timerDeadline = 0;
  var timerInterval = null;
  var submitted = false;
  var practiceTitle = "";

  function cloneTemplate(id) {
    return document.getElementById(id).content.firstElementChild.cloneNode(true);
  }

  function findTopicOption(topicId) {
    return Array.prototype.slice.call(topicSelect.options).find(function (option) {
      return option.value === topicId;
    });
  }

  function findQuestion(questionId) {
    return Array.prototype.slice.call(questionBank.querySelectorAll("[data-question-id]"))
      .find(function (question) { return question.dataset.questionId === questionId; });
  }

  function readStoredData(key) {
    var value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  }

  function updateTopicOptions(materialData) {
    var activeTopics = Object.create(null);
    if (materialData) {
      if (!Array.isArray(materialData.subjects)) {
        throw new Error("Data materi tersimpan tidak valid.");
      }

      materialData.subjects.forEach(function (subject) {
        var subjectOption = Array.prototype.slice.call(subjectSelect.options)
          .find(function (option) { return option.value === subject.id; });
        if (!subjectOption) {
          subjectOption = document.createElement("option");
          subjectSelect.appendChild(subjectOption);
        }
        subjectOption.value = subject.id;
        subjectOption.textContent = subject.name;

        (subject.chapters || []).forEach(function (chapter) {
          (chapter.topics || []).forEach(function (topic) {
            var option = Array.prototype.slice.call(topicSelect.options)
              .find(function (item) { return item.value === topic.id; });
            if (!option) {
              option = cloneTemplate("quiz-topic-option-template");
              topicSelect.appendChild(option);
            }
            option.value = topic.id;
            option.textContent = topic.title;
            option.dataset.subjectId = subject.id;
            option.disabled = Boolean(topic.status && topic.status !== "published");
            if (!option.disabled) activeTopics[topic.id] = true;
          });
        });
      });

      originalTopicOptions.forEach(function (option) {
        if (option.value !== "all" && !activeTopics[option.value]) option.disabled = true;
      });
    }

    Array.prototype.slice.call(topicSelect.options).forEach(function (option) {
      option.hidden = option.value !== "all" &&
        option.dataset.subjectId !== subjectSelect.value;
    });
    if (!topicSelect.selectedOptions.length ||
        topicSelect.selectedOptions[0].disabled ||
        (topicSelect.value !== "all" &&
          topicSelect.selectedOptions[0].dataset.subjectId !== subjectSelect.value)) {
      var firstTopic = Array.prototype.slice.call(topicSelect.options).find(function (option) {
        return !option.disabled && option.dataset.subjectId === subjectSelect.value;
      });
      topicSelect.value = firstTopic ? firstTopic.value : "all";
    }
  }

  function setQuestionContent(questionElement, question) {
    questionElement.dataset.questionId = question.id;
    questionElement.dataset.topicId = question.topicId;
    questionElement.dataset.correctOption = question.correctOptionId;
    questionElement.querySelector("[data-question-prompt]").textContent = question.prompt;
    questionElement.querySelector("[data-question-explanation]").textContent = question.explanation || "";

    var optionsContainer = questionElement.querySelector("[data-question-options]");
    optionsContainer.replaceChildren();
    question.options.forEach(function (option) {
      var label = cloneTemplate("quiz-option-template");
      var input = label.querySelector("input");
      input.name = question.id;
      input.value = option.id;
      label.querySelector("span").textContent = option.text;
      optionsContainer.appendChild(label);
    });
  }

  function updateQuestions(quizData, materialData) {
    if (!quizData || !Array.isArray(quizData.questions)) return;
    var activeTopics = Object.create(null);
    if (materialData && Array.isArray(materialData.subjects)) {
      materialData.subjects.forEach(function (subject) {
        (subject.chapters || []).forEach(function (chapter) {
          (chapter.topics || []).forEach(function (topic) {
            if (!topic.status || topic.status === "published") activeTopics[topic.id] = true;
          });
        });
      });
    } else {
      Array.prototype.slice.call(topicSelect.options).forEach(function (option) {
        activeTopics[option.value] = true;
      });
    }

    var savedIds = Object.create(null);
    quizData.questions.forEach(function (question) {
      if (!question.id || !question.topicId || !Array.isArray(question.options)) {
        throw new Error("Data soal tersimpan tidak valid.");
      }
      savedIds[question.id] = true;
      var visible = (!question.status || question.status === "published") &&
        activeTopics[question.topicId];
      var questionElement = findQuestion(question.id);
      if (!visible) {
        if (questionElement) {
          questionElement.dataset.published = "false";
          questionElement.hidden = true;
        }
        return;
      }
      if (!questionElement) {
        questionElement = cloneTemplate("quiz-question-template");
        questionBank.appendChild(questionElement);
      }
      setQuestionContent(questionElement, question);
      questionElement.dataset.published = "true";
    });

    Array.prototype.slice.call(questionBank.querySelectorAll("[data-question-id]"))
      .forEach(function (question) {
        if (!savedIds[question.dataset.questionId]) {
          question.dataset.published = "false";
          question.hidden = true;
        }
      });
  }

  function updatePackages(quizData) {
    if (!quizData || !Array.isArray(quizData.packages)) return;
    var savedIds = Object.create(null);
    quizData.packages.forEach(function (quizPackage) {
      if (!quizPackage.id || !Array.isArray(quizPackage.questionIds)) {
        throw new Error("Data paket tryout tersimpan tidak valid.");
      }
      savedIds[quizPackage.id] = true;
      var card = Array.prototype.slice.call(tryoutPackages.querySelectorAll("[data-package-id]"))
        .find(function (item) { return item.dataset.packageId === quizPackage.id; });
      if (!card) {
        card = cloneTemplate("quiz-package-template");
        tryoutPackages.appendChild(card);
      }

      var availableIds = quizPackage.questionIds.filter(function (id) {
        var question = findQuestion(id);
        return question && question.dataset.published !== "false";
      });
      card.dataset.packageId = quizPackage.id;
      card.dataset.questionIds = availableIds.join(" ");
      card.dataset.duration = String(quizPackage.durationMinutes);
      card.hidden = !availableIds.length || (quizPackage.status && quizPackage.status !== "published");
      card.querySelector("[data-package-title]").textContent = quizPackage.title;
      card.querySelector("[data-package-count]").textContent = String(availableIds.length);
      card.querySelector("[data-package-duration]").textContent = String(quizPackage.durationMinutes);
    });

    Array.prototype.slice.call(tryoutPackages.querySelectorAll("[data-package-id]"))
      .forEach(function (card) {
        if (!savedIds[card.dataset.packageId]) card.hidden = true;
      });
  }

  function allQuestions() {
    return Array.prototype.slice.call(questionBank.querySelectorAll("[data-question-id]"))
      .filter(function (question) { return question.dataset.published !== "false"; });
  }

  function setTab(selectedMode) {
    var isPractice = selectedMode === "practice";
    practiceTab.classList.toggle("active", isPractice);
    tryoutTab.classList.toggle("active", !isPractice);
    practiceTab.setAttribute("aria-selected", isPractice ? "true" : "false");
    tryoutTab.setAttribute("aria-selected", isPractice ? "false" : "true");
    practicePanel.hidden = !isPractice;
    tryoutPanel.hidden = isPractice;
    quizSession.hidden = !mode || mode !== selectedMode;
  }

  function showSession(selectedMode, title) {
    mode = selectedMode;
    setTab(selectedMode);
    practicePanel.hidden = selectedMode === "practice";
    tryoutPanel.hidden = false;
    tryoutPanel.setAttribute(
      "aria-labelledby",
      selectedMode === "practice" ? "practice-tab" : "tryout-tab"
    );
    quizSession.hidden = false;
    practiceSetup.hidden = selectedMode === "practice";
    practiceResult.hidden = true;
    tryoutPackages.hidden = true;
    tryoutResult.hidden = true;
    practiceControls.hidden = selectedMode !== "practice";
    tryoutControls.hidden = selectedMode !== "tryout";
    sessionTitle.textContent = title;
    sessionLabel.textContent = selectedMode === "practice" ? "LATIHAN MATERI" : "TRYOUT PAKET";
    quizTimer.hidden = selectedMode !== "tryout";
    quizProgressLabel.textContent = selectedMode === "practice" ? "Progres latihan" : "Progres pengerjaan";
  }

  function selectedAnswer(question) {
    var selected = question.querySelector("input[type=radio]:checked");
    return selected ? selected.value : "";
  }

  function answeredCount() {
    return currentQuestions.filter(function (question) {
      return Boolean(answers[question.dataset.questionId]);
    }).length;
  }

  function renderQuestion() {
    var question = currentQuestions[currentIndex];
    if (!question) return;
    allQuestions().forEach(function (item) {
      item.hidden = item !== question;
    });
    question.querySelectorAll("input[type=radio]").forEach(function (input) {
      input.checked = answers[question.dataset.questionId] === input.value;
      input.disabled = false;
    });
    var feedback = question.querySelector("[data-question-feedback]");
    feedback.hidden = true;
    quizStep.textContent = "Soal " + (currentIndex + 1) + " dari " + currentQuestions.length;
    quizAnswered.textContent = mode === "tryout" ? answeredCount() + " dijawab" : "";
    var progress = Math.round(((currentIndex + 1) / currentQuestions.length) * 100);
    quizProgress.setAttribute("aria-valuenow", String(progress));
    quizProgressBar.style.width = progress + "%";

    if (mode === "practice") {
      practiceCheck.hidden = false;
      practiceCheck.disabled = !answers[question.dataset.questionId];
      practiceNext.hidden = true;
      practiceNext.textContent = currentIndex === currentQuestions.length - 1
        ? "Lihat hasil"
        : "Soal berikutnya";
    } else {
      tryoutPrevious.disabled = currentIndex === 0;
      tryoutNext.disabled = currentIndex === currentQuestions.length - 1;
    }
  }

  function startPractice(requestedTopic, requestedSubject) {
    var topicId = requestedTopic || topicSelect.value;
    var subjectId = requestedSubject || subjectSelect.value;
    var selectedTopic = findTopicOption(topicId);
    if (topicId !== "all" && selectedTopic) subjectId = selectedTopic.dataset.subjectId;
    subjectSelect.value = subjectId;
    topicSelect.value = topicId;
    currentQuestions = allQuestions().filter(function (question) {
      if (topicId !== "all") return question.dataset.topicId === topicId;
      var option = findTopicOption(question.dataset.topicId);
      return option && option.dataset.subjectId === subjectId;
    });
    answers = Object.create(null);
    currentIndex = 0;
    practiceEmpty.hidden = currentQuestions.length > 0;
    practiceTitle = topicId === "all"
      ? subjectSelect.selectedOptions[0].textContent
      : (selectedTopic ? selectedTopic.textContent : topicId);
    if (!currentQuestions.length) {
      quizSession.hidden = true;
      practiceSetup.hidden = true;
      practiceEmpty.querySelector("[data-empty-message]").textContent =
        "Belum ada soal untuk kategori " + practiceTitle + ".";
      return;
    }
    showSession("practice", practiceTitle);
    renderQuestion();
  }

  function finishPractice() {
    var correct = currentQuestions.filter(function (question) {
      return answers[question.dataset.questionId] === question.dataset.correctOption;
    }).length;
    var topicTotals = Object.create(null);
    currentQuestions.forEach(function (question) {
      var topicId = question.dataset.topicId;
      if (!topicTotals[topicId]) {
        topicTotals[topicId] = { topicId: topicId, correct: 0, total: 0, answered: 0 };
      }
      var result = topicTotals[topicId];
      result.total++;
      if (answers[question.dataset.questionId] === question.dataset.correctOption) {
        result.correct++;
      }
      if (answers[question.dataset.questionId]) result.answered++;
    });
    window.SiapLulusProgress.recordAttempt({
      type: "practice",
      title: practiceTitle,
      score: (correct / currentQuestions.length) * 100,
      correct: correct,
      total: currentQuestions.length,
      answered: answeredCount(),
      topicResults: Object.keys(topicTotals).map(function (topicId) {
        return topicTotals[topicId];
      })
    });
    quizSession.hidden = true;
    tryoutPanel.hidden = true;
    practicePanel.hidden = false;
    practiceResult.hidden = false;
    practiceResultScore.textContent = correct + " dari " + currentQuestions.length + " soal benar";
    practiceResultMessage.textContent = "Kamu dapat mengulang latihan ini atau memilih submateri lain.";
  }

  function checkPracticeAnswer() {
    var question = currentQuestions[currentIndex];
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
    practiceCheck.hidden = true;
    practiceNext.hidden = false;
  }

  function stopTimer() {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function formatTime(seconds) {
    var minutes = Math.floor(seconds / 60);
    var remainingSeconds = seconds % 60;
    return (minutes < 10 ? "0" : "") + minutes + ":" +
      (remainingSeconds < 10 ? "0" : "") + remainingSeconds;
  }

  function updateTimer() {
    var secondsLeft = Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000));
    quizTimer.textContent = formatTime(secondsLeft);
    quizTimer.classList.toggle("text-bg-warning", secondsLeft > 0 && secondsLeft <= 60);
    quizTimer.classList.toggle("text-bg-danger", secondsLeft > 60 || secondsLeft === 0);
    if (secondsLeft === 0) {
      quizTimerStatus.textContent = "Waktu habis. Tryout dikumpulkan otomatis.";
      submitTryout(true);
    }
  }

  function startTryout(packageCard) {
    currentPackage = {
      id: packageCard.dataset.packageId,
      title: packageCard.querySelector("[data-package-title]").textContent,
      durationMinutes: Number(packageCard.dataset.duration),
      questionIds: packageCard.dataset.questionIds.split(/\s+/).filter(Boolean)
    };
    currentQuestions = currentPackage.questionIds.map(findQuestion).filter(Boolean);
    if (!currentQuestions.length) return;
    answers = Object.create(null);
    currentIndex = 0;
    submitted = false;
    showSession("tryout", currentPackage.title);
    timerDeadline = Date.now() + currentPackage.durationMinutes * 60 * 1000;
    quizTimerStatus.textContent = "";
    updateTimer();
    timerInterval = window.setInterval(updateTimer, 1000);
    renderQuestion();
  }

  function optionText(question, optionId) {
    var input = Array.prototype.slice.call(question.querySelectorAll("input[type=radio]"))
      .find(function (item) { return item.value === optionId; });
    return input ? input.parentElement.querySelector("span").textContent : "Belum dijawab";
  }

  function submitTryout(expired) {
    if (submitted) return;
    submitted = true;
    stopTimer();
    var correct = currentQuestions.filter(function (question) {
      return answers[question.dataset.questionId] === question.dataset.correctOption;
    }).length;
    var answered = answeredCount();
    var score = Math.round((correct / currentQuestions.length) * 100);
    window.SiapLulusProgress.recordAttempt({
      type: "tryout",
      title: currentPackage.title,
      score: score,
      correct: correct,
      total: currentQuestions.length,
      answered: answered,
      topicResults: currentQuestions.map(function (question) {
        return {
          topicId: question.dataset.topicId,
          correct: answers[question.dataset.questionId] === question.dataset.correctOption ? 1 : 0,
          total: 1,
          answered: answers[question.dataset.questionId] ? 1 : 0
        };
      })
    });

    quizSession.hidden = true;
    tryoutResult.hidden = false;
    tryoutResultTitle.textContent = score + " / 100";
    tryoutResultSummary.textContent =
      correct + " dari " + currentQuestions.length + " soal benar · " +
      answered + " dari " + currentQuestions.length + " soal dijawab" +
      (expired ? " · Waktu habis, tryout dikumpulkan otomatis." : "");
    tryoutReview.replaceChildren();
    currentQuestions.forEach(function (question, index) {
      var review = cloneTemplate("tryout-review-template");
      review.classList.toggle("bg-success-subtle",
        answers[question.dataset.questionId] === question.dataset.correctOption);
      review.querySelector("[data-review-prompt]").textContent =
        "Soal " + (index + 1) + ": " + question.querySelector("[data-question-prompt]").textContent;
      review.querySelector("[data-review-answer]").textContent =
        "Jawabanmu: " + optionText(question, answers[question.dataset.questionId]);
      review.querySelector("[data-review-correct]").textContent =
        "Jawaban benar: " + optionText(question, question.dataset.correctOption);
      review.querySelector("[data-review-explanation]").textContent =
        question.querySelector("[data-question-explanation]").textContent;
      tryoutReview.appendChild(review);
    });
  }

  try {
    var savedMaterials = readStoredData("siaplulusMateriaData");
    var savedQuiz = readStoredData("siaplulusLatihanData");
    updateTopicOptions(savedMaterials);
    updateQuestions(savedQuiz, savedMaterials);
    updatePackages(savedQuiz);
  } catch (error) {
    var loadError = document.getElementById("latihan-load-error");
    loadError.hidden = false;
    loadError.textContent = "Perubahan latihan dari admin tidak dapat dibaca. Soal bawaan tetap tersedia.";
    console.error("Gagal membaca perubahan latihan:", error);
  }

  function filterTopicOptions() {
    Array.prototype.slice.call(topicSelect.options).forEach(function (option) {
      option.hidden = option.value !== "all" &&
        option.dataset.subjectId !== subjectSelect.value;
    });
    var firstTopic = Array.prototype.slice.call(topicSelect.options).find(function (option) {
      return !option.disabled && option.dataset.subjectId === subjectSelect.value;
    });
    if (!topicSelect.selectedOptions.length ||
        topicSelect.selectedOptions[0].hidden ||
        topicSelect.selectedOptions[0].disabled) {
      topicSelect.value = firstTopic ? firstTopic.value : "all";
    }
  }
  subjectSelect.addEventListener("change", filterTopicOptions);
  document.getElementById("practice-start").addEventListener("click", startPractice);
  practiceCheck.addEventListener("click", checkPracticeAnswer);
  practiceNext.addEventListener("click", function () {
    if (currentIndex < currentQuestions.length - 1) {
      currentIndex++;
      renderQuestion();
    } else {
      finishPractice();
    }
  });
  document.getElementById("practice-retry").addEventListener("click", startPractice);
  document.getElementById("practice-change-topic").addEventListener("click", function () {
    window.location.href = "latihan.html";
  });

  practiceTab.addEventListener("click", function () { setTab("practice"); });
  tryoutTab.addEventListener("click", function () { setTab("tryout"); });
  tryoutPackages.addEventListener("click", function (event) {
    var button = event.target.closest("[data-start-package]");
    var card = button ? button.closest("[data-package-card]") : null;
    if (card && !card.hidden) startTryout(card);
  });
  questionBank.addEventListener("change", function (event) {
    if (!event.target.matches("input[type=radio]")) return;
    var question = event.target.closest("[data-question-id]");
    answers[question.dataset.questionId] = event.target.value;
    if (mode === "practice") practiceCheck.disabled = false;
    else quizAnswered.textContent = answeredCount() + " dijawab";
  });
  document.querySelectorAll("[data-quiz-cancel]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (mode === "tryout") stopTimer();
      if (mode === "practice") {
        window.location.href = "latihan.html";
        return;
      }
      quizSession.hidden = true;
      tryoutPackages.hidden = false;
      mode = "";
    });
  });
  tryoutPrevious.addEventListener("click", function () {
    if (currentIndex > 0) {
      currentIndex--;
      renderQuestion();
    }
  });
  tryoutNext.addEventListener("click", function () {
    if (currentIndex < currentQuestions.length - 1) {
      currentIndex++;
      renderQuestion();
    }
  });
  tryoutSubmit.addEventListener("click", function () { submitTryout(false); });
  document.getElementById("tryout-retry").addEventListener("click", function () {
    var card = Array.prototype.slice.call(tryoutPackages.querySelectorAll("[data-package-id]"))
      .find(function (item) { return item.dataset.packageId === currentPackage.id; });
    if (card) startTryout(card);
  });
  document.getElementById("tryout-back").addEventListener("click", function () {
    tryoutResult.hidden = true;
    tryoutPackages.hidden = false;
    mode = "";
  });

  var route = new URLSearchParams(window.location.search);
  if (route.get("mode") === "tryout") {
    setTab("tryout");
  } else {
    var requestedTopic = route.get("topik");
    var requestedSubject = route.get("mapel");
    if (requestedTopic) {
      var requestedOption = findTopicOption(requestedTopic);
      if (!requestedSubject && requestedOption) {
        requestedSubject = requestedOption.dataset.subjectId;
      }
      var requestedSubjectOption = Array.prototype.slice.call(subjectSelect.options)
        .find(function (option) { return option.value === requestedSubject; });
      if (!requestedSubject || !requestedSubjectOption) {
        window.location.replace("latihan.html");
        return;
      }
      subjectSelect.value = requestedSubject;
      filterTopicOptions();
      if (requestedTopic !== "all" &&
          (!requestedOption || requestedOption.disabled ||
            requestedOption.dataset.subjectId !== requestedSubject)) {
        window.location.replace("latihan.html");
        return;
      }
      practiceSetup.hidden = true;
      startPractice(requestedTopic, requestedSubject);
    } else {
      window.location.replace("latihan.html");
    }
  }
})();
