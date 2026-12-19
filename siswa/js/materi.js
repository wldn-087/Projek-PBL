(function () {
  "use strict";

  var subjectNav = document.getElementById("materi-subject-nav");
  var chapterList = document.getElementById("materi-chapters");
  var searchInput = document.getElementById("materi-search");
  var levelSelect = document.getElementById("materi-level-select");
  var resultCount = document.getElementById("materi-result-count");
  var topicCount = document.getElementById("materi-count");
  var emptyMessage = document.getElementById("materi-empty");
  var selectionSection = document.getElementById("materi-selection");
  var subjectSelection = document.getElementById("materi-subject-selection");
  var topicSelection = document.getElementById("materi-topic-selection");
  var topicTitle = document.getElementById("materi-topic-title");
  var subjectBackButton = document.getElementById("materi-subject-back");
  var readingSection = document.getElementById("materi-reading");
  var backButton = document.getElementById("materi-back");
  var quizLink = document.getElementById("materi-quiz-link");
  var topicContent = document.getElementById("materi-topic-content");
  var previousButton = document.getElementById("materi-previous");
  var nextButton = document.getElementById("materi-next");
  var completeButton = document.getElementById("materi-complete-toggle");
  var activeSubject = "";
  var activeTopicId = "";
  var completedTopics = {};

  function links() {
    return Array.prototype.slice.call(chapterList.querySelectorAll("[data-topic-id]"));
  }

  function articles() {
    return Array.prototype.slice.call(topicContent.querySelectorAll("[data-topic-content]"));
  }

  function findByTopic(items, topicId) {
    return items.find(function (item) { return item.dataset.topicId === topicId; });
  }

  function normalizeLevel(level) {
    var value = String(level || "").toLowerCase();
    if (value === "sma-smk" || value === "ma" || value === "smk") return "sma";
    return value;
  }

  function isRecommended(link) {
    if (!levelSelect.value) return true;
    var normalizedLevels = link.dataset.levels.split(/\s+/).map(normalizeLevel);
    return normalizedLevels.indexOf(normalizeLevel(levelSelect.value)) !== -1;
  }

  function renderList() {
    var query = searchInput.value.trim().toLocaleLowerCase("id");
    var visibleCount = 0;
    topicCount.hidden = !activeSubject;
    links().forEach(function (link) {
      var matchesSubject = link.dataset.subjectId === activeSubject;
      var matchesSearch = link.textContent.toLocaleLowerCase("id").indexOf(query) !== -1;
      var visible = link.dataset.published !== "false" &&
        matchesSubject && matchesSearch && isRecommended(link);
      link.hidden = !visible;
      link.setAttribute("aria-pressed", link.dataset.topicId === activeTopicId ? "true" : "false");
      link.classList.toggle("active", link.dataset.topicId === activeTopicId);
      if (visible) visibleCount++;
    });

    chapterList.querySelectorAll("details").forEach(function (chapter) {
      var hasVisibleLinks = Array.prototype.some.call(
        chapter.querySelectorAll("[data-topic-id]"),
        function (link) { return !link.hidden; }
      );
      chapter.hidden = !hasVisibleLinks;
      chapter.open = true;
      chapter.querySelector("summary").classList.add("d-none");
    });

    chapterList.querySelectorAll("[data-subject-group]").forEach(function (group) {
      var hasVisibleLinks = Array.prototype.some.call(
        group.querySelectorAll("[data-topic-id]"),
        function (link) { return !link.hidden; }
      );
      group.hidden = !hasVisibleLinks;
      group.querySelector("h3").classList.add("d-none");
    });

    resultCount.textContent = visibleCount + " judul materi";
    topicCount.textContent = visibleCount + " judul materi";
    emptyMessage.hidden = visibleCount > 0;
    emptyMessage.textContent = query
      ? "Tidak ada judul materi yang cocok. Coba kata kunci lain."
      : "Belum ada materi untuk mata pelajaran dan jenjang ini.";
  }

  function updateCompletion() {
    var completed = Boolean(completedTopics[activeTopicId]);
    completeButton.setAttribute("aria-pressed", completed ? "true" : "false");
    completeButton.textContent = completed ? "Batalkan selesai" : "Tandai selesai";
    completeButton.classList.toggle("btn-success", completed);
    completeButton.classList.toggle("btn-outline-success", !completed);
  }

  function selectTopic(topicId, updateUrl) {
    var article = findByTopic(articles(), topicId);
    var link = findByTopic(links(), topicId);
    if (!article || !link || link.dataset.published === "false") return;

    activeTopicId = topicId;
    article.querySelector("[data-topic-chapter]").hidden = true;
    selectionSection.hidden = true;
    readingSection.hidden = false;
    var quizUrl = new URL("latihan.html", window.location.href);
    quizUrl.searchParams.set("mapel", link.dataset.subjectId);
    quizUrl.searchParams.set("topik", topicId);
    if (levelSelect.value) quizUrl.searchParams.set("jenjang", levelSelect.value);
    quizLink.href = quizUrl.href;
    articles().forEach(function (item) { item.hidden = item !== article; });
    renderList();
    updateCompletion();

    var subjectLinks = links().filter(function (item) {
      return item.dataset.subjectId === link.dataset.subjectId &&
        item.dataset.published !== "false" && isRecommended(item);
    });
    var index = subjectLinks.indexOf(link);
    previousButton.disabled = index <= 0;
    nextButton.disabled = index < 0 || index >= subjectLinks.length - 1;

    if (updateUrl) {
      var url = new URL(window.location.href);
      url.searchParams.set("topik", topicId);
      window.history.replaceState(null, "", url);
      document.getElementById("materi-reading-title").focus();
    }
  }

  function showTopicPicker() {
    readingSection.hidden = true;
    selectionSection.hidden = false;
    subjectSelection.hidden = true;
    topicSelection.hidden = false;
    articles().forEach(function (item) { item.hidden = true; });
    var url = new URL(window.location.href);
    url.searchParams.delete("topik");
    window.history.replaceState(null, "", url);
    topicTitle.focus();
  }

  function showSubjectPicker() {
    topicSelection.hidden = true;
    subjectSelection.hidden = false;
    activeSubject = "";
    activeTopicId = "";
    searchInput.value = "";
    topicCount.hidden = true;
    subjectNav.querySelectorAll("[data-subject-filter]").forEach(function (button) {
      button.classList.remove("active");
      button.setAttribute("aria-pressed", "false");
    });
    renderList();
    document.getElementById("materi-selection-title").focus();
  }

  function initializePage() {
    links().forEach(function (link) {
      link.dataset.levels = link.dataset.levels.split(/\s+/).map(normalizeLevel).join(" ");
    });
    articles().forEach(function (article) {
      article.dataset.levels = article.dataset.levels.split(/\s+/).map(normalizeLevel).join(" ");
    });
    var requestedLevel = normalizeLevel(new URLSearchParams(window.location.search).get("jenjang"));
    if (["sd", "smp", "sma"].indexOf(requestedLevel) !== -1) levelSelect.value = requestedLevel;
    var requestedTopic = new URLSearchParams(window.location.search).get("topik");
    var requestedLink = requestedTopic ? findByTopic(links(), requestedTopic) : null;
    renderList();
    if (requestedLink && requestedLink.dataset.published !== "false") {
      activeSubject = requestedLink.dataset.subjectId;
      subjectSelection.hidden = true;
      topicSelection.hidden = true;
      subjectNav.querySelectorAll("[data-subject-filter]").forEach(function (button) {
        var active = button.dataset.subjectFilter === activeSubject;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      renderList();
      selectTopic(requestedTopic, false);
    }
  }

  subjectNav.addEventListener("click", function (event) {
    var button = event.target.closest("[data-subject-filter]");
    if (!button) return;
    activeSubject = button.dataset.subjectFilter;
    activeTopicId = "";
    subjectSelection.hidden = true;
    topicSelection.hidden = false;
    topicTitle.textContent = button.dataset.subjectName;
    subjectNav.querySelectorAll("[data-subject-filter]").forEach(function (item) {
      var active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", active ? "true" : "false");
    });
    searchInput.value = "";
    renderList();
    topicTitle.focus();
  });

  subjectBackButton.addEventListener("click", showSubjectPicker);
  chapterList.addEventListener("click", function (event) {
    var link = event.target.closest("[data-topic-id]");
    if (link && !link.hidden) selectTopic(link.dataset.topicId, true);
  });
  searchInput.addEventListener("input", renderList);
  levelSelect.addEventListener("change", renderList);

  backButton.addEventListener("click", showTopicPicker);

  completeButton.addEventListener("click", function () {
    completedTopics[activeTopicId] = !completedTopics[activeTopicId];
    updateCompletion();
  });

  previousButton.addEventListener("click", function () {
    var current = findByTopic(links(), activeTopicId);
    var items = links().filter(function (link) {
      return current && link.dataset.subjectId === current.dataset.subjectId &&
        link.dataset.published !== "false" && isRecommended(link);
    });
    var index = items.indexOf(current);
    if (index > 0) selectTopic(items[index - 1].dataset.topicId, true);
  });
  nextButton.addEventListener("click", function () {
    var current = findByTopic(links(), activeTopicId);
    var items = links().filter(function (link) {
      return current && link.dataset.subjectId === current.dataset.subjectId &&
        link.dataset.published !== "false" && isRecommended(link);
    });
    var index = items.indexOf(current);
    if (index !== -1 && index < items.length - 1) {
      selectTopic(items[index + 1].dataset.topicId, true);
    }
  });

  try {
    initializePage();
  } catch (error) {
    var loadError = document.getElementById("materi-load-error");
    loadError.hidden = false;
    loadError.textContent = "Materi tidak dapat ditampilkan. Periksa struktur elemen materi pada halaman.";
    console.error("Gagal memuat materi:", error);
  }
})();
