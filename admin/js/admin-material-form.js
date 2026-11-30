(function () {
  "use strict";

  if (localStorage.getItem("siaplulusRole") !== "admin") {
    window.location.href = "../login.html";
    return;
  }

  var MATERIAL_KEY = "siaplulusMateriaData";
  var data;
  var editingId = new URLSearchParams(window.location.search).get("edit");
  var sectionNumber = 0;
  var form = document.getElementById("material-form");
  var errorElement = document.getElementById("material-form-error");

  function showError(message) {
    errorElement.hidden = false;
    errorElement.textContent = message;
  }

  function entries(source) {
    var result = [];
    source.subjects.forEach(function (subject) {
      subject.chapters.forEach(function (chapter) {
        chapter.topics.forEach(function (topic) {
          result.push({ subject: subject, chapter: chapter, topic: topic });
        });
      });
    });
    return result;
  }

  function findEntry(id, source) {
    if (!id) return null;
    return entries(source).find(function (entry) { return entry.topic.id === id; }) || null;
  }

  function createSectionEditor(section) {
    sectionNumber++;
    var card = document.createElement("section");
    card.className = "card border rounded-3";
    var body = document.createElement("div");
    body.className = "card-body";

    var heading = document.createElement("div");
    heading.className = "d-flex align-items-center justify-content-between gap-2 mb-3";
    var title = document.createElement("h2");
    title.className = "h6 mb-0";
    title.textContent = "Bagian materi";
    var remove = document.createElement("button");
    remove.className = "btn btn-sm btn-outline-danger";
    remove.type = "button";
    remove.dataset.removeSection = "true";
    remove.textContent = "Hapus bagian";
    heading.appendChild(title);
    heading.appendChild(remove);
    body.appendChild(heading);

    function addField(labelText, className, rows, value, required, maxLength, helpText) {
      var id = "material-section-" + className + "-" + sectionNumber;
      var label = document.createElement("label");
      label.className = "form-label small fw-semibold";
      label.htmlFor = id;
      label.textContent = labelText;
      var field = rows
        ? document.createElement("textarea")
        : document.createElement("input");
      field.className = "form-control " + className + (helpText ? " mb-3" : "");
      field.id = id;
      field.required = required;
      field.maxLength = maxLength;
      field.value = value;
      if (rows) field.rows = rows;
      body.appendChild(label);
      body.appendChild(field);
      if (helpText) {
        var help = document.createElement("div");
        help.className = "form-text mb-3";
        help.textContent = helpText;
        body.appendChild(help);
      }
    }

    addField("Judul bagian", "material-section-title", 0, section.title || "", true, 140, "");
    addField(
      "Paragraf (pisahkan paragraf dengan baris kosong)",
      "material-section-paragraphs",
      4,
      (section.paragraphs || []).join("\n\n"),
      true,
      5000,
      "Pisahkan paragraf dengan satu baris kosong."
    );
    addField(
      "Poin-poin (opsional, satu poin per baris)",
      "material-section-bullets",
      2,
      (section.bullets || []).join("\n"),
      false,
      2000,
      ""
    );
    card.appendChild(body);
    return card;
  }

  function updateRemoveButtons() {
    var buttons = document.querySelectorAll("#material-sections [data-remove-section]");
    Array.prototype.forEach.call(buttons, function (button) {
      button.disabled = buttons.length === 1;
    });
  }

  function addSection(section) {
    document.getElementById("material-sections").appendChild(createSectionEditor(section || {
      title: "",
      paragraphs: [""],
      bullets: []
    }));
    updateRemoveButtons();
  }

  function loadForm() {
    var subjectSelect = document.getElementById("material-subject");
    data.subjects.forEach(function (subject) {
      var option = document.createElement("option");
      option.value = subject.id;
      option.textContent = subject.name;
      subjectSelect.appendChild(option);
    });

    var entry = findEntry(editingId, data);
    document.getElementById("material-form-heading").textContent = entry ? "Edit Materi" : "Tambah Materi";
    form.querySelector('button[type="submit"]').disabled = Boolean(editingId && !entry);
    if (editingId && !entry) {
      showError("Materi yang akan diedit tidak ditemukan. Kembali ke daftar materi dan pilih materi yang tersedia.");
    }
    if (!entry) {
      document.getElementById("material-status").value = "draft";
      addSection();
      return;
    }

    subjectSelect.value = entry.subject.id;
    document.getElementById("material-chapter").value = entry.chapter.name;
    document.getElementById("material-title").value = entry.topic.title;
    document.getElementById("material-duration").value = entry.topic.duration;
    document.getElementById("material-intro").value = entry.topic.intro;
    document.getElementById("material-summary").value = entry.topic.summary;
    document.getElementById("material-status").value = entry.topic.status || "published";
    Array.prototype.forEach.call(document.getElementById("material-levels").options, function (option) {
      option.selected = entry.topic.levels.indexOf(option.value) !== -1;
    });
    entry.topic.sections.forEach(addSection);
  }

  function slugify(value) {
    return value.toLocaleLowerCase("id").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function save(event) {
    event.preventDefault();
    errorElement.hidden = true;
    var selectedLevels = Array.prototype.filter.call(
      document.getElementById("material-levels").options,
      function (option) { return option.selected; }
    ).map(function (option) { return option.value; });
    var sections = Array.prototype.map.call(document.querySelectorAll("#material-sections > section"), function (card) {
      return {
        title: card.querySelector(".material-section-title").value.trim(),
        paragraphs: card.querySelector(".material-section-paragraphs").value
          .split(/\n\s*\n/).map(function (value) { return value.trim(); }).filter(Boolean),
        bullets: card.querySelector(".material-section-bullets").value
          .split(/\n/).map(function (value) { return value.trim(); }).filter(Boolean)
      };
    });
    if (!selectedLevels.length || !sections.length || sections.some(function (section) {
      return !section.title || !section.paragraphs.length;
    })) {
      showError("Pilih minimal satu jenjang dan pastikan setiap bagian memiliki judul serta paragraf.");
      return;
    }
    var title = document.getElementById("material-title").value.trim();
    var chapterName = document.getElementById("material-chapter").value.trim();
    var duration = document.getElementById("material-duration").value.trim();
    var intro = document.getElementById("material-intro").value.trim();
    var summary = document.getElementById("material-summary").value.trim();
    if (!title || !chapterName || !duration || !intro || !summary) {
      showError("Judul, bab, estimasi waktu, pengantar, dan ringkasan wajib diisi.");
      return;
    }

    var candidate = JSON.parse(JSON.stringify(data));
    var previous = findEntry(editingId, candidate);
    if (editingId && !previous) {
      showError("Materi tidak ditemukan. Muat ulang halaman lalu coba lagi.");
      return;
    }
    var subjectId = document.getElementById("material-subject").value;
    var subject = candidate.subjects.find(function (item) {
      return item.id === subjectId;
    });
    if (!subject) {
      showError("Mata pelajaran tidak valid. Pilih mata pelajaran yang tersedia.");
      return;
    }

    var topicId = editingId || slugify(title) || "materi";
    var baseTopicId = topicId;
    var suffix = 2;
    while (entries(candidate).some(function (entry) {
      return entry.topic.id === topicId && topicId !== editingId;
    })) {
      topicId = baseTopicId + "-" + suffix++;
    }
    if (previous) {
      previous.chapter.topics = previous.chapter.topics.filter(function (topic) {
        return topic.id !== editingId;
      });
      previous.subject.chapters = previous.subject.chapters.filter(function (chapter) {
        return chapter.topics.length > 0;
      });
    }

    var chapter = subject.chapters.find(function (item) {
      return item.name.toLocaleLowerCase("id") === chapterName.toLocaleLowerCase("id");
    });
    if (!chapter) {
      var chapterId = slugify(chapterName) || "bab";
      var baseChapterId = chapterId;
      var chapterSuffix = 2;
      while (subject.chapters.some(function (item) { return item.id === chapterId; })) {
        chapterId = baseChapterId + "-" + chapterSuffix++;
      }
      chapter = { id: chapterId, name: chapterName, topics: [] };
      subject.chapters.push(chapter);
    }
    chapter.topics.push({
      id: topicId,
      levels: selectedLevels,
      title: title,
      duration: duration,
      intro: intro,
      sections: sections,
      summary: summary,
      status: document.getElementById("material-status").value
    });

    try {
      localStorage.setItem(MATERIAL_KEY, JSON.stringify(candidate));
    } catch (error) {
      showError("Materi tidak dapat disimpan di penyimpanan browser. Periksa ruang penyimpanan lalu coba lagi.");
      console.error("Gagal menyimpan materi:", error);
      return;
    }
    window.location.href = "dashboard.html#materi-review/" + encodeURIComponent(topicId);
  }

  fetch("../data/materi.json")
    .then(function (response) {
      if (!response.ok) throw new Error("Permintaan data materi gagal: HTTP " + response.status);
      return response.json();
    })
    .then(function (baseData) {
      var saved = localStorage.getItem(MATERIAL_KEY);
      data = saved ? JSON.parse(saved) : baseData;
      if (!data || !Array.isArray(data.subjects) || !data.subjects.length ||
          data.subjects.some(function (subject) {
            return !Array.isArray(subject.chapters) || subject.chapters.some(function (chapter) {
              return !Array.isArray(chapter.topics);
            });
          })) {
        throw new Error("Format data materi tidak valid.");
      }
      loadForm();
    })
    .catch(function (error) {
      showError("Data materi tidak dapat dimuat. " + error.message);
      form.querySelector('button[type="submit"]').disabled = true;
      console.error("Gagal memuat data materi:", error);
    });

  document.getElementById("material-add-section").addEventListener("click", function () {
    addSection();
  });
  document.getElementById("material-sections").addEventListener("click", function (event) {
    var removeButton = event.target.closest("[data-remove-section]");
    if (!removeButton || removeButton.disabled) return;
    removeButton.closest("section").remove();
    updateRemoveButtons();
  });
  form.addEventListener("submit", save);
})();
