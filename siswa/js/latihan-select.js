(function () {
  "use strict";

  var pilihJenjang = document.getElementById("quiz-level-select");
  var pilihMapel = document.getElementById("practice-subject");
  var pilihTopik = document.getElementById("practice-topic");
  var formLatihan = document.getElementById("practice-selection-form");
  var pesanError = document.getElementById("latihan-selection-error");
  var tabLatihan = document.getElementById("practice-menu-tab");
  var tabTryout = document.getElementById("tryout-menu-tab");
  var panelLatihan = document.getElementById("practice-menu-panel");
  var panelTryout = document.getElementById("tryout-menu-panel");
  var daftarPaketTryout = document.getElementById("tryout-packages");
  var statusMemuatPaket = document.getElementById("tryout-packages-loading");
  var pesanPaketKosong = document.getElementById("tryout-packages-empty");
  var topikAktif = null;
  var quizDataAktif = null;

  function cariPilihan(select, value) {
    return Array.from(select.options).find(function (option) {
      return option.value === value;
    });
  }

  function normalizeLevel(level) {
    var value = String(level || "").toLowerCase();
    return ["sma-smk", "ma", "smk"].indexOf(value) !== -1 ? "sma" : value;
  }

  var initialUrl = new URLSearchParams(window.location.search);
  var initialLevel = normalizeLevel(initialUrl.get("jenjang") ||
    localStorage.getItem("siaplulusLevel") || "");
  if (["sd", "smp", "sma"].indexOf(initialLevel) !== -1) {
    pilihJenjang.value = initialLevel;
  }

  function filterTopik() {
    Array.from(pilihTopik.options).forEach(function (option) {
      option.hidden = option.value !== "all" &&
        (option.dataset.subjectId !== pilihMapel.value ||
          (pilihJenjang.value &&
            (option.dataset.levels || "").split(/\s+/).indexOf(pilihJenjang.value) === -1));
    });

    var selected = pilihTopik.selectedOptions[0];
    if (selected && (selected.hidden || selected.disabled)) {
      pilihTopik.value = "all";
    }
  }

  function muatMateriAdmin() {
    var saved = localStorage.getItem("siaplulusMateriaData");
    if (!saved) return null;

    var data = JSON.parse(saved);
    if (!data || !Array.isArray(data.subjects)) {
      throw new Error("Data materi tersimpan tidak valid.");
    }

    var topikAktif = Object.create(null);
    data.subjects.forEach(function (subject) {
      var subjectOption = cariPilihan(pilihMapel, subject.id);
      if (!subjectOption) {
        subjectOption = document.getElementById("practice-subject-option-template")
          .content.firstElementChild.cloneNode(true);
        pilihMapel.appendChild(subjectOption);
      }
      subjectOption.value = subject.id;
      subjectOption.textContent = subject.name;

      (subject.chapters || []).forEach(function (chapter) {
        (chapter.topics || []).forEach(function (topic) {
          if (!topic.id || !topic.title) {
            throw new Error("Data materi tersimpan tidak valid.");
          }
          var pilihanTopikDiminta = cariPilihan(pilihTopik, topic.id);
          if (!pilihanTopikDiminta) {
            pilihanTopikDiminta = document.getElementById("practice-topic-option-template")
              .content.firstElementChild.cloneNode(true);
            pilihTopik.appendChild(pilihanTopikDiminta);
          }
          pilihanTopikDiminta.value = topic.id;
          pilihanTopikDiminta.textContent = topic.title;
          pilihanTopikDiminta.dataset.subjectId = subject.id;
          var levels = Array.isArray(topic.levels) ? topic.levels.map(normalizeLevel) : [];
          pilihanTopikDiminta.dataset.levels = levels.join(" ");
          pilihanTopikDiminta.disabled = Boolean(topic.status && topic.status !== "published");
          if (!pilihanTopikDiminta.disabled) {
            topikAktif[topic.id] = { levels: levels };
          }
        });
      });
    });

    Array.from(pilihTopik.options).forEach(function (option) {
      if (option.value !== "all" && !topikAktif[option.value]) {
        option.disabled = true;
      }
    });
    return topikAktif;
  }

  function tampilkanPaketTryout(quizData, topikAktif) {
    if (!quizData || !Array.isArray(quizData.questions) ||
        !Array.isArray(quizData.packages)) {
      throw new Error("Data paket Try Out tidak valid.");
    }

    daftarPaketTryout.replaceChildren();
    if (!pilihJenjang.value) {
      pesanPaketKosong.textContent = "Pilih jenjang pendidikan untuk melihat paket Try Out.";
      pesanPaketKosong.hidden = false;
      return;
    }

    var soalBerdasarkanId = Object.create(null);
    quizData.questions.forEach(function (question) {
      if (question.id) soalBerdasarkanId[question.id] = question;
    });

    quizData.packages.forEach(function (paketTryout) {
      if (!paketTryout.id || !Array.isArray(paketTryout.questionIds)) {
        throw new Error("Data paket Try Out tidak valid.");
      }
      if (paketTryout.status && paketTryout.status !== "published") return;

      var idSoalTersedia = paketTryout.questionIds.filter(function (questionId) {
        var question = soalBerdasarkanId[questionId];
        var topic = question && topikAktif && topikAktif[question.topicId];
        return question && (!question.status || question.status === "published") &&
          (!topikAktif || topic) &&
          topic && topic.levels.indexOf(pilihJenjang.value) !== -1;
      });
      if (!idSoalTersedia.length) return;

      var card = document.getElementById("tryout-package-template")
        .content.firstElementChild.cloneNode(true);
      card.querySelector("[data-package-title]").textContent = paketTryout.title;
      card.querySelector("[data-package-count]").textContent = String(idSoalTersedia.length);
      card.querySelector("[data-package-duration]").textContent =
        String(paketTryout.durationMinutes);
      var urlTujuan = new URL("kerjakan-latihan.html", window.location.href);
      urlTujuan.searchParams.set("mode", "tryout");
      urlTujuan.searchParams.set("paket", paketTryout.id);
      if (pilihJenjang.value) {
        urlTujuan.searchParams.set("jenjang", pilihJenjang.value);
      }
      var tautan = card.querySelector("[data-package-link]");
      tautan.href = urlTujuan.href;
      tautan.setAttribute("aria-label", "Mulai Try Out " + paketTryout.title);
      daftarPaketTryout.appendChild(card);
    });

    pesanPaketKosong.textContent = "Belum ada paket Try Out untuk jenjang ini.";
    pesanPaketKosong.hidden = daftarPaketTryout.children.length > 0;
  }

  function tampilkanMenu(selectedMenu) {
    var isPractice = selectedMenu === "practice";
    tabLatihan.classList.toggle("active", isPractice);
    tabTryout.classList.toggle("active", !isPractice);
    tabLatihan.setAttribute("aria-selected", String(isPractice));
    tabTryout.setAttribute("aria-selected", String(!isPractice));
    panelLatihan.hidden = !isPractice;
    panelTryout.hidden = isPractice;

    var url = new URL(window.location.href);
    if (isPractice) url.searchParams.delete("menu");
    else url.searchParams.set("menu", "tryout");
    window.history.replaceState(null, "", url);
  }

  pilihMapel.addEventListener("change", filterTopik);
  pilihJenjang.addEventListener("change", function () {
    pesanError.hidden = true;
    filterTopik();
    if (quizDataAktif) tampilkanPaketTryout(quizDataAktif, topikAktif);
  });
  tabLatihan.addEventListener("click", function () { tampilkanMenu("practice"); });
  tabTryout.addEventListener("click", function () { tampilkanMenu("tryout"); });
  formLatihan.addEventListener("submit", function (event) {
    event.preventDefault();
    var topic = pilihTopik.selectedOptions[0];
    if (!pilihJenjang.value) {
      pesanError.hidden = false;
      pesanError.textContent = "Pilih jenjang pendidikan terlebih dahulu.";
      return;
    }
    if (!topic || topic.disabled || topic.hidden) {
      pesanError.hidden = false;
      pesanError.textContent = "Pilih materi yang tersedia untuk mata pelajaran ini.";
      return;
    }

    var urlTujuan = new URL("kerjakan-latihan.html", window.location.href);
    urlTujuan.searchParams.set("mapel", pilihMapel.value);
    urlTujuan.searchParams.set("topik", pilihTopik.value);
    urlTujuan.searchParams.set("jenjang", pilihJenjang.value);
    window.location.href = urlTujuan.href;
  });

  tampilkanMenu(new URLSearchParams(window.location.search).get("menu") === "tryout"
    ? "tryout"
    : "practice");

  window.SiapLulusData.initialize(["siaplulusMateriaData", "siaplulusLatihanData"])
    .then(function () {
      topikAktif = muatMateriAdmin();
      quizDataAktif = JSON.parse(localStorage.getItem("siaplulusLatihanData"));
      var parameterUrl = new URLSearchParams(window.location.search);

      var topikDiminta = parameterUrl.get("topik");
      var mapelDiminta = parameterUrl.get("mapel");
      if (mapelDiminta && cariPilihan(pilihMapel, mapelDiminta)) {
        pilihMapel.value = mapelDiminta;
      }
      if (topikDiminta && topikDiminta !== "all" && !mapelDiminta) {
        var pilihanDiminta = cariPilihan(pilihTopik, topikDiminta);
        if (pilihanDiminta) pilihMapel.value = pilihanDiminta.dataset.subjectId;
      }
      filterTopik();

      if (topikDiminta === "all") {
        pilihTopik.value = "all";
      } else if (topikDiminta) {
        var pilihanTopikDiminta = cariPilihan(pilihTopik, topikDiminta);
        if (pilihanTopikDiminta && !pilihanTopikDiminta.disabled &&
            !pilihanTopikDiminta.hidden &&
            pilihanTopikDiminta.dataset.subjectId === pilihMapel.value) {
          pilihTopik.value = topikDiminta;
        } else {
          pesanError.hidden = false;
          pesanError.textContent = "Materi yang dipilih tidak tersedia. Silakan pilih kategori latihan.";
        }
      }

      tampilkanPaketTryout(quizDataAktif, topikAktif);
      statusMemuatPaket.hidden = true;
    })
    .catch(function (error) {
      statusMemuatPaket.hidden = true;
      pesanError.hidden = false;
      pesanError.textContent = "Paket Try Out gagal dimuat. Coba muat ulang halaman atau hubungi admin.";
      console.error("Gagal memuat paket Try Out:", error);
    });
})();
