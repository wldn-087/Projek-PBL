(function () {
  "use strict";

  function loadJSON(path) {
    return fetch(path).then(function (response) {
      if (!response.ok) {
        throw new Error("Permintaan " + path + " gagal: HTTP " + response.status);
      }
      return response.json();
    });
  }

  function initialize(materialData, quizData) {
    if (!Array.isArray(materialData.subjects) ||
        !Array.isArray(quizData.questions) ||
        !Array.isArray(quizData.packages)) {
      throw new Error("Struktur data materi atau latihan tidak valid.");
    }

    var topicsById = Object.create(null);
    materialData.subjects.forEach(function (subject) {
      subject.chapters.forEach(function (chapter) {
        chapter.topics.forEach(function (topic) {
          topicsById[topic.id] = { subject: subject, chapter: chapter, topic: topic };
        });
      });
    });

    var questionsById = Object.create(null);
    quizData.questions.forEach(function (question) {
      if (!topicsById[question.topicId] ||
          !Array.isArray(question.options) ||
          !question.options.some(function (option) { return option.id === question.correctOptionId; })) {
        throw new Error("Data soal tidak lengkap: " + question.id);
      }
      questionsById[question.id] = question;
    });

    quizData.packages.forEach(function (quizPackage) {
      if (!Array.isArray(quizPackage.questionIds) ||
          !quizPackage.questionIds.length ||
          typeof quizPackage.durationMinutes !== "number" ||
          quizPackage.durationMinutes <= 0 ||
          quizPackage.questionIds.some(function (id) { return !questionsById[id]; })) {
        throw new Error("Paket tryout tidak valid: " + quizPackage.id);
      }
    });

    var subjectSelect = document.getElementById("practice-subject");
    var topicSelect = document.getElementById("practice-topic");
    var practiceSetup = document.getElementById("practice-setup");
    var practiceEmpty = document.getElementById("practice-empty");
    var practiceSession = document.getElementById("practice-session");
    var practiceTopicLabel = document.getElementById("practice-topic-label");
    var practiceStep = document.getElementById("practice-step");
    var practiceProgress = document.getElementById("practice-progress");
    var practiceProgressBar = document.getElementById("practice-progress-bar");
    var practicePrompt = document.getElementById("practice-prompt");
    var practiceOptions = document.getElementById("practice-options");
    var practiceFeedback = document.getElementById("practice-feedback");
    var practiceCheck = document.getElementById("practice-check");
    var practiceNext = document.getElementById("practice-next");
    var practiceResult = document.getElementById("practice-result");
    var practiceResultScore = document.getElementById("practice-result-score");
    var practiceResultMessage = document.getElementById("practice-result-message");
    var tryoutTab = document.getElementById("tryout-tab");
    var practiceTab = document.getElementById("practice-tab");
    var practicePanel = document.getElementById("practice-panel");
    var tryoutPanel = document.getElementById("tryout-panel");
    var tryoutPackages = document.getElementById("tryout-packages");
    var tryoutSession = document.getElementById("tryout-session");
    var tryoutSessionTitle = document.getElementById("tryout-session-title");
    var tryoutStep = document.getElementById("tryout-step");
    var tryoutTimer = document.getElementById("tryout-timer");
    var tryoutTimerStatus = document.getElementById("tryout-timer-status");
    var tryoutProgressLabel = document.getElementById("tryout-progress-label");
    var tryoutAnswered = document.getElementById("tryout-answered");
    var tryoutProgress = document.getElementById("tryout-progress");
    var tryoutProgressBar = document.getElementById("tryout-progress-bar");
    var tryoutPrompt = document.getElementById("tryout-prompt");
    var tryoutOptions = document.getElementById("tryout-options");
    var tryoutPrevious = document.getElementById("tryout-previous");
    var tryoutNext = document.getElementById("tryout-next");
    var tryoutSubmit = document.getElementById("tryout-submit");
    var tryoutResult = document.getElementById("tryout-result");
    var tryoutResultTitle = document.getElementById("tryout-result-title");
    var tryoutResultSummary = document.getElementById("tryout-result-summary");
    var tryoutReview = document.getElementById("tryout-review");
    var practiceQuestions = [];
    var practiceAnswers = Object.create(null);
    var practiceIndex = 0;
    var currentPackage;
    var tryoutQuestions = [];
    var tryoutAnswers = Object.create(null);
    var tryoutIndex = 0;
    var tryoutDeadline = 0;
    var tryoutTimerInterval = null;
    var tryoutSubmitted = false;

    function element(tag, className, text) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function topicsFor(subject) {
      return subject.chapters.reduce(function (topics, chapter) {
        return topics.concat(chapter.topics);
      }, []);
    }

    function renderTopics(selectedId) {
      var subject = materialData.subjects.find(function (item) {
        return item.id === subjectSelect.value;
      });
      topicSelect.replaceChildren();
      topicsFor(subject).forEach(function (topic) {
        var option = element("option", "", topic.title);
        option.value = topic.id;
        topicSelect.appendChild(option);
      });
      if (selectedId && topicsById[selectedId] && topicsById[selectedId].subject.id === subject.id) {
        topicSelect.value = selectedId;
      }
    }

    function renderChoices(container, question, groupName, selectedId) {
      container.replaceChildren();
      question.options.forEach(function (option, index) {
        var wrapper = element("div", "border rounded-3 p-3");
        var check = element("div", "form-check");
        var input = element("input", "form-check-input");
        var inputId = groupName + "-" + question.id + "-" + option.id;
        input.type = "radio";
        input.name = groupName + "-" + question.id;
        input.id = inputId;
        input.value = option.id;
        input.checked = option.id === selectedId;
        var label = element("label", "form-check-label w-100", option.text);
        label.htmlFor = inputId;
        check.appendChild(input);
        check.appendChild(label);
        wrapper.appendChild(check);
        container.appendChild(wrapper);
      });
    }

    function setTab(mode) {
      var isPractice = mode === "practice";
      practiceTab.classList.toggle("active", isPractice);
      tryoutTab.classList.toggle("active", !isPractice);
      practiceTab.setAttribute("aria-selected", isPractice ? "true" : "false");
      tryoutTab.setAttribute("aria-selected", isPractice ? "false" : "true");
      practicePanel.hidden = !isPractice;
      tryoutPanel.hidden = isPractice;
    }

    function startPractice() {
      var selectedTopic = topicsById[topicSelect.value];
      practiceQuestions = quizData.questions.filter(function (question) {
        return question.topicId === selectedTopic.topic.id;
      });
      practiceAnswers = Object.create(null);
      practiceIndex = 0;
      practiceEmpty.hidden = practiceQuestions.length !== 0;
      practiceEmpty.textContent = "Belum ada soal untuk submateri ini.";
      practiceResult.hidden = true;
      if (!practiceQuestions.length) {
        practiceSession.hidden = true;
        return;
      }
      practiceSetup.hidden = true;
      practiceSession.hidden = false;
      renderPracticeQuestion();
    }

    function renderPracticeQuestion() {
      var question = practiceQuestions[practiceIndex];
      practiceTopicLabel.textContent = topicsById[question.topicId].topic.title;
      practiceStep.textContent = "Soal " + (practiceIndex + 1) + " dari " + practiceQuestions.length;
      practicePrompt.textContent = question.prompt;
      practiceProgress.setAttribute("aria-valuenow", String(Math.round(((practiceIndex + 1) / practiceQuestions.length) * 100)));
      practiceProgressBar.style.width = ((practiceIndex + 1) / practiceQuestions.length * 100) + "%";
      practiceFeedback.hidden = true;
      practiceCheck.hidden = false;
      practiceCheck.disabled = true;
      practiceNext.hidden = true;
      renderChoices(practiceOptions, question, "practice-answer", practiceAnswers[question.id]);
      practiceOptions.querySelectorAll("input").forEach(function (input) {
        input.addEventListener("change", function () {
          practiceCheck.disabled = false;
        });
      });
    }

    function checkPracticeAnswer() {
      var question = practiceQuestions[practiceIndex];
      var selected = practiceOptions.querySelector("input:checked");
      if (!selected) return;
      practiceAnswers[question.id] = selected.value;
      practiceOptions.querySelectorAll("input").forEach(function (input) {
        input.disabled = true;
      });
      var isCorrect = selected.value === question.correctOptionId;
      practiceFeedback.className = "alert mt-4 mb-0 " + (isCorrect ? "alert-success" : "alert-danger");
      practiceFeedback.textContent = (isCorrect ? "Benar. " : "Belum tepat. ") + question.explanation;
      practiceFeedback.hidden = false;
      practiceCheck.hidden = true;
      practiceNext.hidden = false;
      practiceNext.textContent = practiceIndex === practiceQuestions.length - 1
        ? "Lihat hasil"
        : "Soal berikutnya";
      if (practiceIndex < practiceQuestions.length - 1) {
        practiceNext.appendChild(element("i", "bi bi-arrow-right ms-1", ""));
      }
    }

    function finishPractice() {
      var correct = practiceQuestions.filter(function (question) {
        return practiceAnswers[question.id] === question.correctOptionId;
      }).length;
      var topicId = practiceQuestions[0].topicId;
      window.SiapLulusProgress.recordAttempt({
        type: "practice",
        title: topicsById[topicId].topic.title,
        score: (correct / practiceQuestions.length) * 100,
        correct: correct,
        total: practiceQuestions.length,
        answered: practiceQuestions.length,
        topicResults: [{
          topicId: topicId,
          correct: correct,
          total: practiceQuestions.length,
          answered: practiceQuestions.length
        }]
      });
      practiceSession.hidden = true;
      practiceResult.hidden = false;
      practiceResultScore.textContent = correct + " dari " + practiceQuestions.length + " soal benar";
      practiceResultMessage.textContent = "Kamu dapat mengulang latihan ini atau memilih submateri lain.";
    }

    function stopTryoutTimer() {
      if (tryoutTimerInterval !== null) {
        window.clearInterval(tryoutTimerInterval);
        tryoutTimerInterval = null;
      }
    }

    function formatTime(seconds) {
      var minutes = Math.floor(seconds / 60);
      var remainingSeconds = seconds % 60;
      return (minutes < 10 ? "0" : "") + minutes + ":" +
        (remainingSeconds < 10 ? "0" : "") + remainingSeconds;
    }

    function updateTryoutTimer() {
      var secondsLeft = Math.max(0, Math.ceil((tryoutDeadline - Date.now()) / 1000));
      tryoutTimer.textContent = formatTime(secondsLeft);
      tryoutTimer.classList.toggle("text-bg-warning", secondsLeft > 0 && secondsLeft <= 60);
      tryoutTimer.classList.toggle("text-bg-danger", secondsLeft > 60 || secondsLeft === 0);
      if (secondsLeft === 0) {
        tryoutTimerStatus.textContent = "Waktu habis. Tryout dikumpulkan otomatis.";
        submitTryout(true);
      }
    }

    function startTryoutTimer(durationMinutes) {
      stopTryoutTimer();
      tryoutTimerStatus.textContent = "";
      tryoutDeadline = Date.now() + durationMinutes * 60 * 1000;
      updateTryoutTimer();
      if (!tryoutSubmitted) {
        tryoutTimerInterval = window.setInterval(updateTryoutTimer, 1000);
      }
    }

    function renderTryoutPackages() {
      tryoutPackages.replaceChildren();
      quizData.packages.forEach(function (quizPackage) {
        var column = element("div", "col-md-6 col-xl-4");
        var card = element("article", "card h-100 border-0 shadow-sm rounded-4");
        var body = element("div", "card-body p-4 d-flex flex-column");
        body.appendChild(element("div", "d-grid rounded-3 bg-primary-subtle text-primary justify-content-center align-items-center mb-3", ""));
        body.lastChild.style.width = "44px";
        body.lastChild.style.height = "44px";
        body.lastChild.appendChild(element("i", "bi bi-collection fs-5", ""));
        body.appendChild(element("h2", "h5", quizPackage.title));
        body.appendChild(element("p", "small text-secondary mb-4",
          quizPackage.questionIds.length + " soal · " + quizPackage.durationMinutes + " menit"));
        var startButton = element("button", "btn btn-primary rounded-3 mt-auto", "Mulai tryout");
        startButton.type = "button";
        startButton.dataset.packageId = quizPackage.id;
        body.appendChild(startButton);
        card.appendChild(body);
        column.appendChild(card);
        tryoutPackages.appendChild(column);
      });
    }

    function answeredCount() {
      return tryoutQuestions.filter(function (question) {
        return Boolean(tryoutAnswers[question.id]);
      }).length;
    }

    function renderTryoutQuestion() {
      var question = tryoutQuestions[tryoutIndex];
      tryoutStep.textContent = "Soal " + (tryoutIndex + 1) + " dari " + tryoutQuestions.length;
      tryoutProgressLabel.textContent = "Progres pengerjaan";
      tryoutAnswered.textContent = answeredCount() + " dijawab";
      tryoutProgress.setAttribute("aria-valuenow", String(Math.round(((tryoutIndex + 1) / tryoutQuestions.length) * 100)));
      tryoutProgressBar.style.width = ((tryoutIndex + 1) / tryoutQuestions.length * 100) + "%";
      tryoutPrompt.textContent = question.prompt;
      tryoutPrevious.disabled = tryoutIndex === 0;
      tryoutNext.disabled = tryoutIndex === tryoutQuestions.length - 1;
      renderChoices(tryoutOptions, question, "tryout-answer", tryoutAnswers[question.id]);
      tryoutOptions.querySelectorAll("input").forEach(function (input) {
        input.addEventListener("change", function () {
          tryoutAnswers[question.id] = input.value;
          tryoutAnswered.textContent = answeredCount() + " dijawab";
        });
      });
    }

    function startTryout(quizPackage) {
      currentPackage = quizPackage;
      tryoutQuestions = quizPackage.questionIds.map(function (id) {
        return questionsById[id];
      });
      tryoutAnswers = Object.create(null);
      tryoutIndex = 0;
      tryoutSubmitted = false;
      tryoutSessionTitle.textContent = quizPackage.title;
      tryoutPackages.hidden = true;
      tryoutResult.hidden = true;
      tryoutSession.hidden = false;
      startTryoutTimer(quizPackage.durationMinutes);
      renderTryoutQuestion();
    }

    function optionText(question, optionId) {
      var option = question.options.find(function (item) { return item.id === optionId; });
      return option ? option.text : "Belum dijawab";
    }

    function submitTryout(expired) {
      if (tryoutSubmitted) return;
      tryoutSubmitted = true;
      stopTryoutTimer();
      var correct = tryoutQuestions.filter(function (question) {
        return tryoutAnswers[question.id] === question.correctOptionId;
      }).length;
      var answered = answeredCount();
      var score = Math.round((correct / tryoutQuestions.length) * 100);
      window.SiapLulusProgress.recordAttempt({
        type: "tryout",
        title: currentPackage.title,
        score: score,
        correct: correct,
        total: tryoutQuestions.length,
        answered: answered,
        topicResults: tryoutQuestions.map(function (question) {
          return {
            topicId: question.topicId,
            correct: tryoutAnswers[question.id] === question.correctOptionId ? 1 : 0,
            total: 1,
            answered: tryoutAnswers[question.id] ? 1 : 0
          };
        })
      });
      tryoutSession.hidden = true;
      tryoutResult.hidden = false;
      tryoutResultTitle.textContent = score + " / 100";
      tryoutResultSummary.textContent =
        correct + " dari " + tryoutQuestions.length + " soal benar · " +
        answered + " dari " + tryoutQuestions.length + " soal dijawab" +
        (expired ? " · Waktu habis, tryout dikumpulkan otomatis." : "");
      tryoutReview.replaceChildren();

      tryoutQuestions.forEach(function (question, index) {
        var isCorrect = tryoutAnswers[question.id] === question.correctOptionId;
        var review = element("article", "card border-0 " + (isCorrect ? "bg-success-subtle" : "bg-light"));
        var body = element("div", "card-body");
        body.appendChild(element("h3", "h6 lh-base", "Soal " + (index + 1) + ": " + question.prompt));
        body.appendChild(element("p", "small mb-1", "Jawabanmu: " + optionText(question, tryoutAnswers[question.id])));
        body.appendChild(element("p", "small fw-semibold mb-2", "Jawaban benar: " + optionText(question, question.correctOptionId)));
        body.appendChild(element("p", "small text-secondary mb-0", question.explanation));
        review.appendChild(body);
        tryoutReview.appendChild(review);
      });
    }

    materialData.subjects.forEach(function (subject) {
      var option = element("option", "", subject.name);
      option.value = subject.id;
      subjectSelect.appendChild(option);
    });

    var requestedTopicId = new URLSearchParams(window.location.search).get("topik");
    var requestedTopic = requestedTopicId ? topicsById[requestedTopicId] : null;
    subjectSelect.value = requestedTopic ? requestedTopic.subject.id : materialData.subjects[0].id;
    renderTopics(requestedTopic && requestedTopic.topic.id);
    renderTryoutPackages();

    subjectSelect.addEventListener("change", function () {
      renderTopics();
    });
    document.getElementById("practice-start").addEventListener("click", startPractice);
    practiceCheck.addEventListener("click", checkPracticeAnswer);
    practiceNext.addEventListener("click", function () {
      if (practiceIndex < practiceQuestions.length - 1) {
        practiceIndex++;
        renderPracticeQuestion();
      } else {
        finishPractice();
      }
    });
    document.getElementById("practice-retry").addEventListener("click", startPractice);
    document.getElementById("practice-change-topic").addEventListener("click", function () {
      practiceResult.hidden = true;
      practiceSetup.hidden = false;
    });

    practiceTab.addEventListener("click", function () { setTab("practice"); });
    tryoutTab.addEventListener("click", function () { setTab("tryout"); });
    tryoutPackages.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-package-id]");
      if (!button) return;
      var quizPackage = quizData.packages.find(function (item) { return item.id === button.dataset.packageId; });
      if (quizPackage) startTryout(quizPackage);
    });
    tryoutPrevious.addEventListener("click", function () {
      if (tryoutIndex > 0) {
        tryoutIndex--;
        renderTryoutQuestion();
      }
    });
    tryoutNext.addEventListener("click", function () {
      if (tryoutIndex < tryoutQuestions.length - 1) {
        tryoutIndex++;
        renderTryoutQuestion();
      }
    });
    tryoutSubmit.addEventListener("click", function () {
      submitTryout(false);
    });
    document.getElementById("tryout-retry").addEventListener("click", function () {
      startTryout(currentPackage);
    });
    document.getElementById("tryout-back").addEventListener("click", function () {
      tryoutResult.hidden = true;
      tryoutPackages.hidden = false;
    });
  }

  Promise.all([
    loadJSON("../data/materi.json"),
    loadJSON("../data/latihan.json")
  ]).then(function (data) {
    var savedMaterials = localStorage.getItem("siaplulusMateriaData");
    var savedQuiz = localStorage.getItem("siaplulusLatihanData");
    var materialData = savedMaterials ? JSON.parse(savedMaterials) : data[0];
    var quizData = savedQuiz ? JSON.parse(savedQuiz) : data[1];
    var publishedMaterials = materialData.subjects.map(function (subject) {
      return {
        id: subject.id,
        name: subject.name,
        icon: subject.icon,
        chapters: subject.chapters.map(function (chapter) {
          return {
            id: chapter.id,
            name: chapter.name,
            topics: chapter.topics.filter(function (topic) {
              return !topic.status || topic.status === "published";
            })
          };
        }).filter(function (chapter) {
          return chapter.topics.length > 0;
        })
      };
    }).filter(function (subject) {
      return subject.chapters.length > 0;
    });
    var topicIds = Object.create(null);
    publishedMaterials.forEach(function (subject) {
      subject.chapters.forEach(function (chapter) {
        chapter.topics.forEach(function (topic) { topicIds[topic.id] = true; });
      });
    });
    var publishedQuestions = quizData.questions.filter(function (question) {
      return (!question.status || question.status === "published") && topicIds[question.topicId];
    });
    var questionIds = Object.create(null);
    publishedQuestions.forEach(function (question) { questionIds[question.id] = true; });
    var publishedPackages = quizData.packages.map(function (quizPackage) {
      return {
        id: quizPackage.id,
        title: quizPackage.title,
        durationMinutes: quizPackage.durationMinutes,
        questionIds: quizPackage.questionIds.filter(function (id) { return questionIds[id]; })
      };
    }).filter(function (quizPackage) {
      return quizPackage.questionIds.length > 0;
    });
    initialize(publishedMaterials, {
      questions: publishedQuestions,
      packages: publishedPackages
    });
  }).catch(function (error) {
    var message = document.getElementById("latihan-load-error");
    if (message) {
      message.hidden = false;
      message.textContent = "Data latihan tidak dapat dimuat. Jalankan halaman melalui server lokal, lalu coba lagi.";
    }
    console.error("Gagal memuat data latihan:", error);
  });
})();
