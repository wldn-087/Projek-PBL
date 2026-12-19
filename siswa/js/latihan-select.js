(function () {
  "use strict";

  var levelSelect = document.getElementById("quiz-level-select");
  var subjectSelect = document.getElementById("practice-subject");
  var topicSelect = document.getElementById("practice-topic");
  var practiceForm = document.getElementById("practice-selection-form");
  var errorMessage = document.getElementById("latihan-selection-error");
  var practiceTab = document.getElementById("practice-menu-tab");
  var tryoutTab = document.getElementById("tryout-menu-tab");
  var practicePanel = document.getElementById("practice-menu-panel");
  var tryoutPanel = document.getElementById("tryout-menu-panel");
  var packages = document.getElementById("tryout-packages");
  var emptyPackages = document.getElementById("tryout-packages-empty");

  function normalizeLevel(level) {
    var value = String(level || "").toLowerCase();
    return ["sma-smk", "ma", "smk"].indexOf(value) !== -1 ? "sma" : value;
  }

  function filterTopics() {
    Array.from(topicSelect.options).forEach(function (option) {
      option.hidden = option.value !== "all" &&
        (option.dataset.subjectId !== subjectSelect.value ||
          (levelSelect.value &&
            (option.dataset.levels || "").split(/\s+/).indexOf(levelSelect.value) === -1));
    });
    var selected = topicSelect.selectedOptions[0];
    if (selected && (selected.hidden || selected.disabled)) topicSelect.value = "all";
  }

  function showMenu(menu) {
    var isPractice = menu === "practice";
    practiceTab.classList.toggle("active", isPractice);
    tryoutTab.classList.toggle("active", !isPractice);
    practiceTab.setAttribute("aria-selected", String(isPractice));
    tryoutTab.setAttribute("aria-selected", String(!isPractice));
    practicePanel.hidden = !isPractice;
    tryoutPanel.hidden = isPractice;
  }

  function renderPackages() {
    var visible = 0;
    Array.from(packages.querySelectorAll("[data-package-id]")).forEach(function (packageCard) {
      var levels = (packageCard.dataset.levels || "").split(/\s+/);
      var show = !levelSelect.value || levels.indexOf(levelSelect.value) !== -1;
      packageCard.closest(".col-md-6").hidden = !show;
      if (!show) return;
      visible++;
      var url = new URL("kerjakan-latihan.html", window.location.href);
      url.searchParams.set("mode", "tryout");
      url.searchParams.set("paket", packageCard.dataset.packageId);
      url.searchParams.set("soal", packageCard.dataset.questionIds);
      url.searchParams.set("durasi", packageCard.dataset.duration);
      url.searchParams.set("judul", packageCard.dataset.packageTitle);
      if (levelSelect.value) url.searchParams.set("jenjang", levelSelect.value);
      packageCard.querySelector("[data-package-link]").href = url.href;
    });
    emptyPackages.hidden = visible > 0;
  }

  levelSelect.addEventListener("change", function () {
    filterTopics();
    renderPackages();
  });
  subjectSelect.addEventListener("change", filterTopics);
  practiceTab.addEventListener("click", function () { showMenu("practice"); });
  tryoutTab.addEventListener("click", function () { showMenu("tryout"); });
  practiceForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!levelSelect.value) {
      errorMessage.hidden = false;
      errorMessage.textContent = "Pilih jenjang pendidikan terlebih dahulu.";
      return;
    }
    var topic = topicSelect.selectedOptions[0];
    if (!topic || topic.disabled || topic.hidden) {
      errorMessage.hidden = false;
      errorMessage.textContent = "Pilih materi yang tersedia untuk mata pelajaran ini.";
      return;
    }
    var url = new URL("kerjakan-latihan.html", window.location.href);
    url.searchParams.set("mapel", subjectSelect.value);
    url.searchParams.set("topik", topic.value);
    url.searchParams.set("jenjang", levelSelect.value);
    window.location.href = url.href;
  });

  var params = new URLSearchParams(window.location.search);
  var initialLevel = normalizeLevel(params.get("jenjang"));
  if (["sd", "smp", "sma"].indexOf(initialLevel) !== -1) levelSelect.value = initialLevel;
  if (params.get("mapel") && Array.from(subjectSelect.options).some(function (item) { return item.value === params.get("mapel"); })) {
    subjectSelect.value = params.get("mapel");
  }
  if (params.get("topik")) {
    var requestedTopic = Array.from(topicSelect.options).find(function (item) { return item.value === params.get("topik"); });
    if (requestedTopic) topicSelect.value = requestedTopic.value;
  }
  filterTopics();
  renderPackages();
  showMenu(params.get("menu") === "tryout" ? "tryout" : "practice");
})();
