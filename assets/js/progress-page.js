(function () {
  "use strict";

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function loadMaterials() {
    return fetch("../data/materi.json").then(function (response) {
      if (!response.ok) {
        throw new Error("Permintaan data materi gagal: HTTP " + response.status);
      }
      return response.json();
    });
  }

  function renderProgress(materialData, state) {
    if (!materialData || !Array.isArray(materialData.subjects)) {
      throw new Error("Struktur data materi tidak valid.");
    }

    var topicIds = Object.create(null);
    var totalTopics = 0;
    materialData.subjects.forEach(function (subject) {
      subject.chapters.forEach(function (chapter) {
        chapter.topics.forEach(function (topic) {
          totalTopics++;
          topicIds[topic.id] = true;
        });
      });
    });
    var completedTopics = state.completedTopics.filter(function (id) {
      return topicIds[id] === true;
    });

    var practiceAttempts = state.attempts.filter(function (attempt) {
      return attempt.type === "practice";
    });
    var tryoutAttempts = state.attempts.filter(function (attempt) {
      return attempt.type === "tryout";
    });
    var allAttempts = state.attempts.slice().sort(function (left, right) {
      return new Date(right.completedAt).getTime() - new Date(left.completedAt).getTime();
    });
    var averageScore = allAttempts.length
      ? Math.round(allAttempts.reduce(function (sum, attempt) { return sum + attempt.score; }, 0) / allAttempts.length)
      : null;

    document.getElementById("progress-completed-topics").textContent =
      completedTopics.length + " / " + totalTopics;
    document.getElementById("progress-completion-percent").textContent =
      (totalTopics ? Math.round((completedTopics.length / totalTopics) * 100) : 0) + "% selesai";
    document.getElementById("progress-practice-count").textContent = String(practiceAttempts.length);
    document.getElementById("progress-tryout-count").textContent = String(tryoutAttempts.length);
    document.getElementById("progress-average-score").textContent =
      averageScore === null ? "—" : averageScore + " / 100";
    document.getElementById("progress-empty").hidden =
      completedTopics.length > 0 || allAttempts.length > 0;

    var subjectContainer = document.getElementById("progress-subjects");
    subjectContainer.replaceChildren();
    materialData.subjects.forEach(function (subject) {
      var subjectTopics = [];
      subject.chapters.forEach(function (chapter) {
        chapter.topics.forEach(function (topic) { subjectTopics.push(topic); });
      });
      var subjectTopicIds = subjectTopics.map(function (topic) { return topic.id; });
      var completed = subjectTopicIds.filter(function (id) {
        return completedTopics.indexOf(id) !== -1;
      }).length;
      var correct = 0;
      var totalAnswered = 0;
      state.attempts.forEach(function (attempt) {
        attempt.topicResults.forEach(function (result) {
          if (subjectTopicIds.indexOf(result.topicId) !== -1) {
            correct += result.correct;
            totalAnswered += result.answered;
          }
        });
      });
      var mastery = totalAnswered ? Math.round((correct / totalAnswered) * 100) : null;
      var percent = subjectTopics.length ? Math.round((completed / subjectTopics.length) * 100) : 0;

      var column = element("div", "col-md-6");
      var card = element("article", "card h-100 border rounded-4");
      var body = element("div", "card-body p-3 p-lg-4");
      var heading = element("div", "d-flex justify-content-between align-items-start gap-2 mb-3");
      heading.appendChild(element("h3", "h6 mb-0", subject.name));
      heading.appendChild(element("span", "small text-secondary text-nowrap", completed + " / " + subjectTopics.length + " materi"));
      body.appendChild(heading);

      var progress = element("div", "progress mb-2");
      progress.setAttribute("role", "progressbar");
      progress.setAttribute("aria-label", "Materi selesai untuk " + subject.name);
      progress.setAttribute("aria-valuenow", String(percent));
      progress.setAttribute("aria-valuemin", "0");
      progress.setAttribute("aria-valuemax", "100");
      progress.style.height = "7px";
      var bar = element("div", "progress-bar");
      bar.style.width = percent + "%";
      progress.appendChild(bar);
      body.appendChild(progress);

      var footer = element("div", "d-flex justify-content-between small text-secondary");
      footer.appendChild(element("span", "", percent + "% materi selesai"));
      footer.appendChild(element("span", "", mastery === null ? "Nilai: —" : "Nilai: " + mastery + "%"));
      body.appendChild(footer);
      card.appendChild(body);
      column.appendChild(card);
      subjectContainer.appendChild(column);
    });

    var history = document.getElementById("progress-history");
    history.replaceChildren();
    var historyEmpty = document.getElementById("progress-history-empty");
    var historyContainer = document.getElementById("progress-history-container");
    historyEmpty.hidden = allAttempts.length > 0;
    historyContainer.hidden = allAttempts.length === 0;

    allAttempts.slice(0, 10).forEach(function (attempt) {
      var row = document.createElement("tr");
      var date = new Date(attempt.completedAt);
      row.appendChild(element("td", "px-4 text-secondary text-nowrap", date.toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short"
      })));
      var typeCell = document.createElement("td");
      typeCell.appendChild(element("span",
        "badge rounded-pill " + (attempt.type === "tryout" ? "text-bg-primary" : "text-bg-light border text-secondary"),
        attempt.type === "tryout" ? "Tryout" : "Latihan"));
      row.appendChild(typeCell);
      row.appendChild(element("td", "fw-semibold", attempt.title));
      row.appendChild(element("td", "text-end px-4 text-nowrap",
        attempt.score + " / 100 · " + attempt.correct + "/" + attempt.total));
      history.appendChild(row);
    });
  }

  Promise.all([
    loadMaterials(),
    Promise.resolve().then(function () {
      return window.SiapLulusProgress.read();
    })
  ]).then(function (data) {
    renderProgress(data[0], data[1]);
  }).catch(function (error) {
    var message = document.getElementById("progress-load-error");
    if (message) {
      message.hidden = false;
      message.textContent = "Progress tidak dapat dimuat. Muat ulang halaman atau periksa penyimpanan browser.";
    }
    console.error("Gagal memuat progress belajar:", error);
  });
})();
