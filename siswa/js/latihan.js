(function () {
  "use strict";

  var pilihMapel = document.getElementById("practice-subject");
  var pilihTopik = document.getElementById("practice-topic");
  var pesanSoalKosong = document.getElementById("practice-empty");
  var hasilLatihan = document.getElementById("practice-result");
  var panelTryout = document.getElementById("tryout-panel");
  var hasilTryout = document.getElementById("tryout-result");
  var sesiSoal = document.getElementById("quiz-session");
  var judulSesi = document.getElementById("quiz-session-title");
  var labelSesi = document.getElementById("quiz-session-label");
  var nomorSoal = document.getElementById("quiz-step");
  var timerTryout = document.getElementById("quiz-timer");
  var statusTimer = document.getElementById("quiz-timer-status");
  var progresSoal = document.getElementById("quiz-progress");
  var barProgresSoal = document.getElementById("quiz-progress-bar");
  var labelProgres = document.getElementById("quiz-progress-label");
  var jumlahDijawab = document.getElementById("quiz-answered");
  var kolomSoal = document.getElementById("quiz-question-column");
  var elemenDaftarSoal = document.getElementById("quiz-question-bank");
  var kontrolLatihan = document.getElementById("quiz-practice-controls");
  var navigasiTryout = document.getElementById("quiz-tryout-navigation");
  var kontrolTryout = document.getElementById("quiz-tryout-controls");
  var tombolPeriksaJawaban = document.getElementById("practice-check");
  var tombolSoalBerikutnya = document.getElementById("practice-next");
  var nilaiLatihan = document.getElementById("practice-result-score");
  var pesanHasilLatihan = document.getElementById("practice-result-message");
  var tombolSoalSebelumnya = document.getElementById("tryout-previous");
  var tombolTryoutBerikutnya = document.getElementById("tryout-next");
  var gridSoalTryout = document.getElementById("tryout-question-grid");
  var ringkasanGridSoal = document.getElementById("tryout-question-grid-summary");
  var tombolTandaiSoal = document.getElementById("tryout-mark");
  var nilaiTryout = document.getElementById("tryout-result-title");
  var ringkasanTryout = document.getElementById("tryout-result-summary");
  var pembahasanTryout = document.getElementById("tryout-review");
  var panelHasilLatihan = document.getElementById("practice-panel");
  var topikAwal = Array.from(pilihTopik.options);
  var jenisLatihan = "";
  var daftarSoalAktif = [];
  var jawabanSiswa = Object.create(null);
  var soalDitandai = Object.create(null);
  var indeksSoal = 0;
  var paketAktif = null;
  var waktuBerakhir = 0;
  var intervalTimer = null;
  var tryoutSelesai = false;
  var judulLatihan = "";
  var jenjangAktif = normalizeLevel(new URLSearchParams(window.location.search).get("jenjang"));

  function normalizeLevel(level) {
    var value = String(level || "").toLowerCase();
    return ["sma-smk", "ma", "smk"].indexOf(value) !== -1 ? "sma" : value;
  }

  function salinTemplate(id) {
    return document.getElementById(id).content.firstElementChild.cloneNode(true);
  }

  function cariPilihanTopik(topicId) {
    return Array.from(pilihTopik.options).find(function (option) {
      return option.value === topicId;
    });
  }

  function cariSoal(questionId) {
    return Array.from(elemenDaftarSoal.querySelectorAll("[data-question-id]"))
      .find(function (question) { return question.dataset.questionId === questionId; });
  }

  function bacaDataTersimpan(key) {
    var value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  }

  function perbaruiPilihanTopik(materialData) {
    var activeTopics = Object.create(null);
    if (materialData) {
      if (!Array.isArray(materialData.subjects)) {
        throw new Error("Data materi tersimpan tidak valid.");
      }

      materialData.subjects.forEach(function (subject) {
        var subjectOption = Array.from(pilihMapel.options)
          .find(function (option) { return option.value === subject.id; });
        if (!subjectOption) {
          subjectOption = document.createElement("option");
          pilihMapel.appendChild(subjectOption);
        }
        subjectOption.value = subject.id;
        subjectOption.textContent = subject.name;

        (subject.chapters || []).forEach(function (chapter) {
          (chapter.topics || []).forEach(function (topic) {
            var option = Array.from(pilihTopik.options)
              .find(function (item) { return item.value === topic.id; });
            if (!option) {
              option = salinTemplate("quiz-topic-option-template");
              pilihTopik.appendChild(option);
            }
            option.value = topic.id;
            option.textContent = topic.title;
            option.dataset.subjectId = subject.id;
            option.dataset.levels = Array.isArray(topic.levels)
              ? topic.levels.map(normalizeLevel).join(" ")
              : "";
            option.disabled = Boolean(topic.status && topic.status !== "published");
            if (!option.disabled) activeTopics[topic.id] = true;
          });
        });
      });

      topikAwal.forEach(function (option) {
        if (option.value !== "all" && !activeTopics[option.value]) option.disabled = true;
      });
    }

    filterTopik();
  }

  function isiKontenSoal(questionElement, question) {
    questionElement.dataset.questionId = question.id;
    questionElement.dataset.topicId = question.topicId;
    questionElement.dataset.correctOption = question.correctOptionId;
    questionElement.querySelector("[data-question-prompt]").textContent = question.prompt;
    questionElement.querySelector("[data-question-explanation]").textContent = question.explanation || "";

    var optionsContainer = questionElement.querySelector("[data-question-options]");
    optionsContainer.replaceChildren();
    question.options.forEach(function (option) {
      var label = salinTemplate("quiz-option-template");
      var input = label.querySelector("input");
      input.name = question.id;
      input.value = option.id;
      label.querySelector("span").textContent = option.text;
      optionsContainer.appendChild(label);
    });
  }

  function perbaruiSoal(quizData, materialData) {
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
      Array.from(pilihTopik.options).forEach(function (option) {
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
      var questionElement = cariSoal(question.id);
      if (!visible) {
        if (questionElement) {
          questionElement.dataset.published = "false";
          questionElement.hidden = true;
        }
        return;
      }
      if (!questionElement) {
        questionElement = salinTemplate("quiz-question-template");
        elemenDaftarSoal.appendChild(questionElement);
      }
      isiKontenSoal(questionElement, question);
      var topicOption = cariPilihanTopik(question.topicId);
      questionElement.dataset.levels = topicOption ? topicOption.dataset.levels : "";
      questionElement.dataset.published = "true";
    });

    Array.from(elemenDaftarSoal.querySelectorAll("[data-question-id]"))
      .forEach(function (question) {
        if (!savedIds[question.dataset.questionId]) {
          question.dataset.published = "false";
          question.hidden = true;
        }
      });
  }

  function ambilSemuaSoal() {
    return Array.from(elemenDaftarSoal.querySelectorAll("[data-question-id]"))
      .filter(function (question) {
        return question.dataset.published !== "false" &&
          (!jenjangAktif ||
            (question.dataset.levels || "").split(/\s+/).indexOf(jenjangAktif) !== -1);
      });
  }

  function tampilkanSesi(selectedMode, title) {
    jenisLatihan = selectedMode;
    kolomSoal.classList.toggle("col-lg-8", selectedMode === "tryout");
    kolomSoal.classList.toggle("col-lg-12", selectedMode === "practice");
    panelHasilLatihan.hidden = true;
    panelTryout.hidden = false;
    sesiSoal.hidden = false;
    hasilLatihan.hidden = true;
    hasilTryout.hidden = true;
    kontrolLatihan.hidden = selectedMode !== "practice";
    navigasiTryout.hidden = selectedMode !== "tryout";
    kontrolTryout.hidden = selectedMode !== "tryout";
    judulSesi.textContent = title;
    labelSesi.textContent = selectedMode === "practice" ? "LATIHAN MATERI" : "TRYOUT PAKET";
    timerTryout.hidden = selectedMode !== "tryout";
    labelProgres.textContent = selectedMode === "practice" ? "Progres latihan" : "Progres pengerjaan";
  }

  function jawabanTerpilih(question) {
    var selected = question.querySelector("input[type=radio]:checked");
    return selected ? selected.value : "";
  }

  function hitungJawaban() {
    return daftarSoalAktif.filter(function (question) {
      return Boolean(jawabanSiswa[question.dataset.questionId]);
    }).length;
  }

  function perbaruiGridSoal() {
    var markedCount = 0;
    var buttons = Array.from(
      gridSoalTryout.querySelectorAll("[data-question-index]")
    );

    buttons.forEach(function (button, index) {
      var question = daftarSoalAktif[index];
      var isAnswered = Boolean(jawabanSiswa[question.dataset.questionId]);
      var isMarked = Boolean(soalDitandai[question.dataset.questionId]);
      var isCurrent = index === indeksSoal;
      var status = isAnswered ? "sudah dijawab" : "belum dijawab";

      if (isMarked) {
        markedCount++;
        status += ", ditandai";
      }
      if (isCurrent) status += ", sedang dibuka";

      var buttonClass = "btn btn-sm w-100 py-2 ";
      if (isAnswered) buttonClass += "btn-success";
      else if (isCurrent) buttonClass += "btn-primary";
      else buttonClass += "btn-outline-secondary";
      button.className = buttonClass;
      button.classList.toggle("border-warning", isMarked);
      button.classList.toggle("border-3", isMarked);
      button.classList.toggle("shadow-sm", isCurrent);
      button.setAttribute("aria-label", "Soal " + (index + 1) + ", " + status);
      button.title = "Soal " + (index + 1) + ", " + status;
      if (isCurrent) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });

    ringkasanGridSoal.textContent =
      hitungJawaban() + " dari " + daftarSoalAktif.length + " dijawab · " +
      markedCount + " ditandai";
  }

  function tampilkanGridSoal() {
    gridSoalTryout.replaceChildren();
    daftarSoalAktif.forEach(function (_, index) {
      var column = document.createElement("div");
      var button = document.createElement("button");
      column.className = "col";
      button.type = "button";
      button.dataset.questionIndex = String(index);
      button.textContent = String(index + 1);
      column.appendChild(button);
      gridSoalTryout.appendChild(column);
    });
    perbaruiGridSoal();
  }

  function perbaruiTombolTandai() {
    var question = daftarSoalAktif[indeksSoal];
    var isMarked = Boolean(soalDitandai[question.dataset.questionId]);
    var icon = tombolTandaiSoal.querySelector("i");

    tombolTandaiSoal.setAttribute("aria-pressed", String(isMarked));
    tombolTandaiSoal.querySelector("span").textContent = isMarked ? "Hapus tanda" : "Tandai soal";
    icon.classList.toggle("bi-flag", !isMarked);
    icon.classList.toggle("bi-flag-fill", isMarked);
  }

  function tampilkanSoal() {
    var question = daftarSoalAktif[indeksSoal];
    if (!question) return;
    ambilSemuaSoal().forEach(function (item) {
      item.hidden = item !== question;
    });
    question.querySelectorAll("input[type=radio]").forEach(function (input) {
      input.checked = jawabanSiswa[question.dataset.questionId] === input.value;
      input.disabled = false;
    });
    var feedback = question.querySelector("[data-question-feedback]");
    feedback.hidden = true;
    nomorSoal.textContent = "Soal " + (indeksSoal + 1) + " dari " + daftarSoalAktif.length;
    jumlahDijawab.textContent = jenisLatihan === "tryout" ? hitungJawaban() + " dijawab" : "";
    var progress = Math.round(((indeksSoal + 1) / daftarSoalAktif.length) * 100);
    progresSoal.setAttribute("aria-valuenow", String(progress));
    barProgresSoal.style.width = progress + "%";

    if (jenisLatihan === "practice") {
      tombolPeriksaJawaban.hidden = false;
      tombolPeriksaJawaban.disabled = !jawabanSiswa[question.dataset.questionId];
      tombolSoalBerikutnya.hidden = true;
      if (indeksSoal === daftarSoalAktif.length - 1) {
        tombolSoalBerikutnya.textContent = "Lihat hasil";
      } else {
        tombolSoalBerikutnya.textContent = "Soal berikutnya";
      }
    } else {
      tombolSoalSebelumnya.disabled = indeksSoal === 0;
      tombolTryoutBerikutnya.disabled = indeksSoal === daftarSoalAktif.length - 1;
      perbaruiGridSoal();
      perbaruiTombolTandai();
    }
  }

  function mulaiLatihan(requestedTopic, requestedSubject) {
    var topicId = requestedTopic || pilihTopik.value;
    var subjectId = requestedSubject || pilihMapel.value;
    var selectedTopic = cariPilihanTopik(topicId);
    if (topicId !== "all" && selectedTopic) subjectId = selectedTopic.dataset.subjectId;
    pilihMapel.value = subjectId;
    pilihTopik.value = topicId;
    daftarSoalAktif = ambilSemuaSoal().filter(function (question) {
      if (topicId !== "all") return question.dataset.topicId === topicId;
      var option = cariPilihanTopik(question.dataset.topicId);
      return option && option.dataset.subjectId === subjectId;
    });
    jawabanSiswa = Object.create(null);
    indeksSoal = 0;
    pesanSoalKosong.hidden = daftarSoalAktif.length > 0;
    judulLatihan = topicId === "all"
      ? pilihMapel.selectedOptions[0].textContent
      : (selectedTopic ? selectedTopic.textContent : topicId);
    if (!daftarSoalAktif.length) {
      sesiSoal.hidden = true;
      panelHasilLatihan.hidden = false;
      panelTryout.hidden = true;
      pesanSoalKosong.querySelector("[data-empty-message]").textContent =
        "Belum ada soal untuk kategori " + judulLatihan + ".";
      return;
    }
    tampilkanSesi("practice", judulLatihan);
    tampilkanSoal();
  }

  function selesaikanLatihan() {
    var correct = daftarSoalAktif.filter(function (question) {
      return jawabanSiswa[question.dataset.questionId] === question.dataset.correctOption;
    }).length;
    var topicTotals = Object.create(null);
    daftarSoalAktif.forEach(function (question) {
      var topicId = question.dataset.topicId;
      if (!topicTotals[topicId]) {
        topicTotals[topicId] = { topicId: topicId, correct: 0, total: 0, answered: 0 };
      }
      var result = topicTotals[topicId];
      result.total++;
      if (jawabanSiswa[question.dataset.questionId] === question.dataset.correctOption) {
        result.correct++;
      }
      if (jawabanSiswa[question.dataset.questionId]) result.answered++;
    });
    window.SiapLulusProgress.recordAttempt({
      type: "practice",
      title: judulLatihan,
      score: (correct / daftarSoalAktif.length) * 100,
      correct: correct,
      total: daftarSoalAktif.length,
      answered: hitungJawaban(),
      topicResults: Object.keys(topicTotals).map(function (topicId) {
        return topicTotals[topicId];
      })
    });
    sesiSoal.hidden = true;
    panelTryout.hidden = true;
    panelHasilLatihan.hidden = false;
    hasilLatihan.hidden = false;
    nilaiLatihan.textContent = correct + " dari " + daftarSoalAktif.length + " soal benar";
    pesanHasilLatihan.textContent = "Kamu dapat mengulang latihan ini atau memilih materi lain.";
  }

  function periksaJawaban() {
    var question = daftarSoalAktif[indeksSoal];
    var answer = jawabanTerpilih(question);
    if (!answer) return;
    jawabanSiswa[question.dataset.questionId] = answer;
    question.querySelectorAll("input[type=radio]").forEach(function (input) { input.disabled = true; });
    var correct = answer === question.dataset.correctOption;
    var feedback = question.querySelector("[data-question-feedback]");
    feedback.className = "alert mt-4 mb-0 " + (correct ? "alert-success" : "alert-danger");
    feedback.textContent = (correct ? "Benar. " : "Belum tepat. ") +
      question.querySelector("[data-question-explanation]").textContent;
    feedback.hidden = false;
    tombolPeriksaJawaban.hidden = true;
    tombolSoalBerikutnya.hidden = false;
  }

  function hentikanTimer() {
    if (intervalTimer !== null) {
      window.clearInterval(intervalTimer);
      intervalTimer = null;
    }
  }

  function formatWaktu(seconds) {
    var minutes = Math.floor(seconds / 60);
    var remainingSeconds = seconds % 60;
    return (minutes < 10 ? "0" : "") + minutes + ":" +
      (remainingSeconds < 10 ? "0" : "") + remainingSeconds;
  }

  function perbaruiTimer() {
    var secondsLeft = Math.max(0, Math.ceil((waktuBerakhir - Date.now()) / 1000));
    timerTryout.textContent = formatWaktu(secondsLeft);
    timerTryout.classList.toggle("text-bg-warning", secondsLeft > 0 && secondsLeft <= 60);
    timerTryout.classList.toggle("text-bg-danger", secondsLeft > 60 || secondsLeft === 0);
    if (secondsLeft === 0) {
      statusTimer.textContent = "Waktu habis. Tryout dikumpulkan otomatis.";
      kumpulkanTryout(true);
    }
  }

  function mulaiTryout(quizPackage) {
    paketAktif = {
      id: quizPackage.id,
      title: quizPackage.title,
      durationMinutes: Number(quizPackage.durationMinutes),
      questionIds: quizPackage.questionIds.slice()
    };
    daftarSoalAktif = paketAktif.questionIds.map(cariSoal).filter(function (question) {
      return question && (!jenjangAktif ||
        (question.dataset.levels || "").split(/\s+/).indexOf(jenjangAktif) !== -1);
    });
    if (!daftarSoalAktif.length) {
      var loadError = document.getElementById("latihan-load-error");
      loadError.hidden = false;
      loadError.textContent = "Paket Try Out ini tidak memiliki soal yang tersedia.";
      return;
    }
    jawabanSiswa = Object.create(null);
    soalDitandai = Object.create(null);
    indeksSoal = 0;
    tryoutSelesai = false;
    tampilkanSesi("tryout", paketAktif.title);
    tampilkanGridSoal();
    waktuBerakhir = Date.now() + paketAktif.durationMinutes * 60 * 1000;
    statusTimer.textContent = "";
    perbaruiTimer();
    intervalTimer = window.setInterval(perbaruiTimer, 1000);
    tampilkanSoal();
  }

  function teksPilihan(question, optionId) {
    var input = Array.from(question.querySelectorAll("input[type=radio]"))
      .find(function (item) { return item.value === optionId; });
    return input ? input.parentElement.querySelector("span").textContent : "Belum dijawab";
  }

  function kumpulkanTryout(expired) {
    if (tryoutSelesai) return;
    tryoutSelesai = true;
    hentikanTimer();
    var correct = daftarSoalAktif.filter(function (question) {
      return jawabanSiswa[question.dataset.questionId] === question.dataset.correctOption;
    }).length;
    var answered = hitungJawaban();
    var score = Math.round((correct / daftarSoalAktif.length) * 100);
    window.SiapLulusProgress.recordAttempt({
      type: "tryout",
      title: paketAktif.title,
      score: score,
      correct: correct,
      total: daftarSoalAktif.length,
      answered: answered,
      topicResults: daftarSoalAktif.map(function (question) {
        return {
          topicId: question.dataset.topicId,
          correct: jawabanSiswa[question.dataset.questionId] === question.dataset.correctOption ? 1 : 0,
          total: 1,
          answered: jawabanSiswa[question.dataset.questionId] ? 1 : 0
        };
      })
    });

    sesiSoal.hidden = true;
    hasilTryout.hidden = false;
    nilaiTryout.textContent = score + " / 100";
    ringkasanTryout.textContent =
      correct + " dari " + daftarSoalAktif.length + " soal benar · " +
      answered + " dari " + daftarSoalAktif.length + " soal dijawab" +
      (expired ? " · Waktu habis, tryout dikumpulkan otomatis." : "");
    pembahasanTryout.replaceChildren();
    daftarSoalAktif.forEach(function (question, index) {
      var review = salinTemplate("tryout-review-template");
      review.classList.toggle("bg-success-subtle",
        jawabanSiswa[question.dataset.questionId] === question.dataset.correctOption);
      review.querySelector("[data-review-prompt]").textContent =
        "Soal " + (index + 1) + ": " + question.querySelector("[data-question-prompt]").textContent;
      review.querySelector("[data-review-answer]").textContent =
        "Jawabanmu: " + teksPilihan(question, jawabanSiswa[question.dataset.questionId]);
      review.querySelector("[data-review-correct]").textContent =
        "Jawaban benar: " + teksPilihan(question, question.dataset.correctOption);
      review.querySelector("[data-review-explanation]").textContent =
        question.querySelector("[data-question-explanation]").textContent;
      pembahasanTryout.appendChild(review);
    });
  }

  function filterTopik() {
    Array.from(pilihTopik.options).forEach(function (option) {
      option.hidden = option.value !== "all" &&
        (option.dataset.subjectId !== pilihMapel.value ||
          (jenjangAktif &&
            (option.dataset.levels || "").split(/\s+/).indexOf(jenjangAktif) === -1));
    });
    var firstTopic = Array.from(pilihTopik.options).find(function (option) {
      return !option.disabled && !option.hidden &&
        option.dataset.subjectId === pilihMapel.value;
    });
    var selectedTopic = pilihTopik.selectedOptions[0];
    if (!selectedTopic || selectedTopic.hidden || selectedTopic.disabled) {
      pilihTopik.value = firstTopic ? firstTopic.value : "all";
    }
  }
  pilihMapel.addEventListener("change", filterTopik);
  tombolPeriksaJawaban.addEventListener("click", periksaJawaban);
  tombolSoalBerikutnya.addEventListener("click", function () {
    if (indeksSoal < daftarSoalAktif.length - 1) {
      indeksSoal++;
      tampilkanSoal();
    } else {
      selesaikanLatihan();
    }
  });
  document.getElementById("practice-retry").addEventListener("click", function () {
    mulaiLatihan();
  });
  document.getElementById("practice-change-topic").addEventListener("click", function () {
    window.location.href = "latihan.html";
  });

  elemenDaftarSoal.addEventListener("change", function (event) {
    if (!event.target.matches("input[type=radio]")) return;
    var question = event.target.closest("[data-question-id]");
    jawabanSiswa[question.dataset.questionId] = event.target.value;
    if (jenisLatihan === "practice") tombolPeriksaJawaban.disabled = false;
    else {
      jumlahDijawab.textContent = hitungJawaban() + " dijawab";
      perbaruiGridSoal();
    }
  });
  document.querySelectorAll("[data-quiz-cancel]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (jenisLatihan === "tryout") hentikanTimer();
      window.location.href = jenisLatihan === "tryout"
        ? "latihan.html?menu=tryout"
        : "latihan.html";
    });
  });
  tombolSoalSebelumnya.addEventListener("click", function () {
    if (indeksSoal > 0) {
      indeksSoal--;
      tampilkanSoal();
    }
  });
  tombolTryoutBerikutnya.addEventListener("click", function () {
    if (indeksSoal < daftarSoalAktif.length - 1) {
      indeksSoal++;
      tampilkanSoal();
    }
  });
  document.getElementById("tryout-submit").addEventListener("click", function () {
    kumpulkanTryout(false);
  });
  gridSoalTryout.addEventListener("click", function (event) {
    var button = event.target.closest("[data-question-index]");
    if (!button) return;
    indeksSoal = Number(button.dataset.questionIndex);
    tampilkanSoal();
  });
  tombolTandaiSoal.addEventListener("click", function () {
    var questionId = daftarSoalAktif[indeksSoal].dataset.questionId;
    soalDitandai[questionId] = !soalDitandai[questionId];
    perbaruiGridSoal();
    perbaruiTombolTandai();
  });
  document.getElementById("tryout-retry").addEventListener("click", function () {
    mulaiTryout(paketAktif);
  });

  function mulaiDariAlamat(activeQuiz) {
    var route = new URLSearchParams(window.location.search);
    if (route.get("mode") === "tryout") {
      var packageId = route.get("paket");
      var quizPackage = activeQuiz.packages.find(function (item) {
        return item.id === packageId &&
          (!item.status || item.status === "published");
      });
      if (!quizPackage) {
        window.location.replace("latihan.html?menu=tryout");
        return;
      }
      if (!Array.isArray(quizPackage.questionIds)) {
        throw new Error("Data soal untuk paket Try Out tidak valid.");
      }
      mulaiTryout(quizPackage);
    } else {
      var requestedTopic = route.get("topik");
      var requestedSubject = route.get("mapel");
      if (requestedTopic) {
        var requestedOption = cariPilihanTopik(requestedTopic);
        if (!requestedSubject && requestedOption) {
          requestedSubject = requestedOption.dataset.subjectId;
        }
        var requestedSubjectOption = Array.from(pilihMapel.options)
          .find(function (option) { return option.value === requestedSubject; });
        if (!requestedSubject || !requestedSubjectOption) {
          window.location.replace("latihan.html");
          return;
        }
        pilihMapel.value = requestedSubject;
        filterTopik();
        if (requestedTopic !== "all" &&
            (!requestedOption || requestedOption.disabled ||
              requestedOption.dataset.subjectId !== requestedSubject)) {
          window.location.replace("latihan.html");
          return;
        }
        mulaiLatihan(requestedTopic, requestedSubject);
      } else {
        window.location.replace("latihan.html");
      }
    }
  }

  window.SiapLulusData.initialize(["siaplulusMateriaData", "siaplulusLatihanData"])
    .then(function () {
      var quizData = bacaDataTersimpan("siaplulusLatihanData");
      if (!quizData || !Array.isArray(quizData.questions) ||
          !Array.isArray(quizData.packages)) {
        throw new Error("Format data latihan tidak valid.");
      }

      var savedMaterials = bacaDataTersimpan("siaplulusMateriaData");
      perbaruiPilihanTopik(savedMaterials);
      perbaruiSoal(quizData, savedMaterials);
      document.getElementById("latihan-loading").hidden = true;
      mulaiDariAlamat(quizData);
    })
    .catch(function (error) {
      document.getElementById("latihan-loading").hidden = true;
      var loadError = document.getElementById("latihan-load-error");
      loadError.hidden = false;
      loadError.textContent =
        "Data soal gagal dimuat. Pastikan aplikasi dijalankan melalui web server, lalu muat ulang halaman.";
      console.error("Gagal memuat data latihan:", error);
    });
})();
