(function () {
  "use strict";

  var subjectSelect = document.getElementById("practice-subject");
  var topicSelect = document.getElementById("practice-topic");
  var form = document.getElementById("practice-selection-form");
  var errorMessage = document.getElementById("latihan-selection-error");

  function optionFor(select, value) {
    return Array.prototype.slice.call(select.options).find(function (option) {
      return option.value === value;
    });
  }

  function filterTopics() {
    Array.prototype.slice.call(topicSelect.options).forEach(function (option) {
      option.hidden = option.value !== "all" &&
        option.dataset.subjectId !== subjectSelect.value;
    });

    var selected = topicSelect.selectedOptions[0];
    if (selected && (selected.hidden || selected.disabled)) {
      topicSelect.value = "all";
    }
  }

  function loadAdminMaterials() {
    var saved = localStorage.getItem("siaplulusMateriaData");
    if (!saved) return;

    var data = JSON.parse(saved);
    if (!data || !Array.isArray(data.subjects)) {
      throw new Error("Data materi tersimpan tidak valid.");
    }

    var activeTopics = Object.create(null);
    data.subjects.forEach(function (subject) {
      var subjectOption = optionFor(subjectSelect, subject.id);
      if (!subjectOption) {
        subjectOption = document.getElementById("practice-subject-option-template")
          .content.firstElementChild.cloneNode(true);
        subjectSelect.appendChild(subjectOption);
      }
      subjectOption.value = subject.id;
      subjectOption.textContent = subject.name;

      (subject.chapters || []).forEach(function (chapter) {
        (chapter.topics || []).forEach(function (topic) {
          if (!topic.id || !topic.title) {
            throw new Error("Data submateri tersimpan tidak valid.");
          }
          activeTopics[topic.id] = true;
          var topicOption = optionFor(topicSelect, topic.id);
          if (!topicOption) {
            topicOption = document.getElementById("practice-topic-option-template")
              .content.firstElementChild.cloneNode(true);
            topicSelect.appendChild(topicOption);
          }
          topicOption.value = topic.id;
          topicOption.textContent = topic.title;
          topicOption.dataset.subjectId = subject.id;
          topicOption.disabled = Boolean(topic.status && topic.status !== "published");
        });
      });
    });

    Array.prototype.slice.call(topicSelect.options).forEach(function (option) {
      if (option.value !== "all" && !activeTopics[option.value]) {
        option.disabled = true;
      }
    });
  }

  try {
    loadAdminMaterials();
  } catch (error) {
    errorMessage.hidden = false;
    errorMessage.textContent = "Daftar materi dari admin tidak dapat dimuat. Coba muat ulang atau hubungi admin.";
    console.error("Gagal memuat kategori latihan:", error);
  }

  var params = new URLSearchParams(window.location.search);
  var requestedTopic = params.get("topik");
  var requestedSubject = params.get("mapel");

  if (requestedSubject && optionFor(subjectSelect, requestedSubject)) {
    subjectSelect.value = requestedSubject;
  }
  if (requestedTopic && requestedTopic !== "all" && !requestedSubject) {
    var requestedOption = optionFor(topicSelect, requestedTopic);
    if (requestedOption) subjectSelect.value = requestedOption.dataset.subjectId;
  }
  filterTopics();

  if (requestedTopic) {
    if (requestedTopic === "all") {
      topicSelect.value = "all";
    } else {
      var topicOption = optionFor(topicSelect, requestedTopic);
      if (topicOption && !topicOption.disabled &&
          topicOption.dataset.subjectId === subjectSelect.value) {
        topicSelect.value = requestedTopic;
      } else {
        errorMessage.hidden = false;
        errorMessage.textContent = "Submateri yang dipilih tidak tersedia. Silakan pilih kategori latihan.";
      }
    }
  }

  subjectSelect.addEventListener("change", filterTopics);
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var topic = topicSelect.selectedOptions[0];
    if (!topic || topic.disabled || topic.hidden) {
      errorMessage.hidden = false;
      errorMessage.textContent = "Pilih submateri yang tersedia untuk mata pelajaran ini.";
      return;
    }

    var target = new URL("kerjakan-latihan.html", window.location.href);
    target.searchParams.set("mapel", subjectSelect.value);
    target.searchParams.set("topik", topicSelect.value);
    window.location.href = target.href;
  });
})();
