(function () {
  "use strict";

  var subjectContainer = document.getElementById("progress-subjects");
  var history = document.getElementById("progress-history");
  var historyEmpty = document.getElementById("progress-history-empty");
  var historyContainer = document.getElementById("progress-history-container");
  var errorMessage = document.getElementById("progress-load-error");

  function cloneTemplate(id) {
    return document.getElementById(id).content.firstElementChild.cloneNode(true);
  }

  function subjectCatalog() {
    var saved = localStorage.getItem("siaplulusMateriaData");
    if (!saved) {
      return Array.prototype.slice.call(subjectContainer.querySelectorAll("[data-subject-card]"))
        .map(function (card) {
          return {
            id: card.dataset.subjectId,
            name: card.querySelector("[data-subject-name]").textContent,
            topicIds: card.dataset.topicIds.split(/\s+/).filter(Boolean)
          };
        });
    }

    var data = JSON.parse(saved);
    if (!data || !Array.isArray(data.subjects)) {
      throw new Error("Data materi tersimpan tidak valid.");
    }
    return data.subjects.map(function (subject) {
      var topicIds = [];
      (subject.chapters || []).forEach(function (chapter) {
        (chapter.topics || []).forEach(function (topic) {
          if (!topic.status || topic.status === "published") topicIds.push(topic.id);
        });
      });
      return { id: subject.id, name: subject.name, topicIds: topicIds };
    });
  }

  function renderSubjects(catalog, completedTopics, attempts) {
    var knownSubjects = Object.create(null);
    catalog.forEach(function (subject) {
      knownSubjects[subject.id] = true;
      var card = Array.prototype.slice.call(subjectContainer.querySelectorAll("[data-subject-card]"))
        .find(function (item) { return item.dataset.subjectId === subject.id; });
      if (!card) {
        card = cloneTemplate("progress-subject-template");
        card.dataset.subjectId = subject.id;
        subjectContainer.appendChild(card);
      }

      card.hidden = subject.topicIds.length === 0;
      card.dataset.topicIds = subject.topicIds.join(" ");
      card.querySelector("[data-subject-name]").textContent = subject.name;
      card.querySelector("[role=progressbar]").setAttribute(
        "aria-label",
        "Materi selesai untuk " + subject.name
      );
      var completed = subject.topicIds.filter(function (id) {
        return completedTopics.indexOf(id) !== -1;
      }).length;
      var percent = subject.topicIds.length
        ? Math.round((completed / subject.topicIds.length) * 100)
        : 0;
      var correct = 0;
      var answered = 0;

      attempts.forEach(function (attempt) {
        attempt.topicResults.forEach(function (result) {
          if (subject.topicIds.indexOf(result.topicId) !== -1) {
            correct += result.correct;
            answered += result.answered;
          }
        });
      });

      card.querySelector("[data-completed-count]").textContent = String(completed);
      card.querySelector("[data-total-count]").textContent = String(subject.topicIds.length);
      card.querySelector("[data-completion-percent]").textContent = percent + "% materi selesai";
      card.querySelector("[data-mastery]").textContent =
        answered ? "Nilai: " + Math.round((correct / answered) * 100) + "%" : "Nilai: —";
      card.querySelector("[role=progressbar]").setAttribute("aria-valuenow", String(percent));
      card.querySelector("[data-progress-bar]").style.width = percent + "%";
    });

    Array.prototype.slice.call(subjectContainer.querySelectorAll("[data-subject-card]"))
      .forEach(function (card) {
        if (!knownSubjects[card.dataset.subjectId]) card.hidden = true;
      });
  }

  function renderHistory(attempts) {
    var sortedAttempts = attempts.slice().sort(function (left, right) {
      return new Date(right.completedAt).getTime() - new Date(left.completedAt).getTime();
    });
    history.replaceChildren();
    historyContainer.hidden = sortedAttempts.length === 0;
    historyEmpty.hidden = sortedAttempts.length > 0;

    sortedAttempts.slice(0, 10).forEach(function (attempt) {
      var row = cloneTemplate("progress-history-row-template");
      row.querySelector("[data-history-date]").textContent =
        new Date(attempt.completedAt).toLocaleString("id-ID", {
          dateStyle: "medium",
          timeStyle: "short"
        });
      var type = row.querySelector("[data-history-type]");
      type.textContent = attempt.type === "tryout" ? "Tryout" : "Latihan";
      type.classList.add(attempt.type === "tryout" ? "text-bg-primary" : "text-bg-light");
      if (attempt.type === "practice") type.classList.add("border", "text-secondary");
      row.querySelector("[data-history-title]").textContent = attempt.title;
      row.querySelector("[data-history-score]").textContent =
        attempt.score + " / 100 · " + attempt.correct + "/" + attempt.total;
      history.appendChild(row);
    });
  }

  function renderProgress(state) {
    var catalog = subjectCatalog();
    var allTopicIds = [];
    catalog.forEach(function (subject) {
      allTopicIds = allTopicIds.concat(subject.topicIds);
    });
    var completedTopics = state.completedTopics.filter(function (id) {
      return allTopicIds.indexOf(id) !== -1;
    });
    var practiceAttempts = state.attempts.filter(function (attempt) {
      return attempt.type === "practice";
    });
    var tryoutAttempts = state.attempts.filter(function (attempt) {
      return attempt.type === "tryout";
    });
    var averageScore = state.attempts.length
      ? Math.round(state.attempts.reduce(function (sum, attempt) {
        return sum + attempt.score;
      }, 0) / state.attempts.length)
      : null;

    document.getElementById("progress-completed-topics").textContent =
      completedTopics.length + " / " + allTopicIds.length;
    document.getElementById("progress-completion-percent").textContent =
      (allTopicIds.length ? Math.round((completedTopics.length / allTopicIds.length) * 100) : 0) + "% selesai";
    document.getElementById("progress-practice-count").textContent = String(practiceAttempts.length);
    document.getElementById("progress-tryout-count").textContent = String(tryoutAttempts.length);
    document.getElementById("progress-average-score").textContent =
      averageScore === null ? "—" : averageScore + " / 100";
    document.getElementById("progress-empty").hidden =
      completedTopics.length > 0 || state.attempts.length > 0;

    renderSubjects(catalog, completedTopics, state.attempts);
    renderHistory(state.attempts);
  }

  function initializePage() {
    try {
      renderProgress(window.SiapLulusProgress.read());
    } catch (error) {
      errorMessage.hidden = false;
      errorMessage.textContent = "Progress tidak dapat dimuat. Muat ulang halaman atau periksa penyimpanan browser.";
      console.error("Gagal memuat progress belajar:", error);
    }
  }

  window.SiapLulusData.initialize(["siaplulusMateriaData"])
    .then(initializePage)
    .catch(function (error) {
      errorMessage.hidden = false;
      errorMessage.textContent = "Data awal materi tidak dapat dimuat. Katalog bawaan tetap digunakan.";
      console.error("Gagal menyiapkan penyimpanan progress:", error);
      initializePage();
    });
})();
