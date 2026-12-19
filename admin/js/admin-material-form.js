(function () {
  "use strict";

  var form = document.getElementById("material-form");
  var error = document.getElementById("material-form-error");
  var sections = document.getElementById("material-sections");
  var subjects = [
    { id: "matematika", name: "Matematika" },
    { id: "ipa", name: "Ilmu Pengetahuan Alam" },
    { id: "bahasa-indonesia", name: "Bahasa Indonesia" },
    { id: "bahasa-inggris", name: "Bahasa Inggris" }
  ];
  var subjectSelect = document.getElementById("material-subject");
  subjects.forEach(function (subject) {
    subjectSelect.appendChild(new Option(subject.name, subject.id));
  });

  function addSection() {
    var card = document.createElement("section");
    card.className = "card border rounded-3 p-3";
    card.innerHTML =
      '<label class="form-label fw-semibold">Judul bagian</label>' +
      '<input class="form-control mb-3 section-title" required>' +
      '<label class="form-label fw-semibold">Isi bagian</label>' +
      '<textarea class="form-control section-content" rows="3" required></textarea>';
    sections.appendChild(card);
  }

  function message(text, isError) {
    error.className = "alert " + (isError ? "alert-danger" : "alert-success");
    error.hidden = false;
    error.textContent = text;
  }

  addSection();
  document.getElementById("material-add-section").addEventListener("click", addSection);
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var levels = Array.from(document.querySelectorAll("#material-levels input:checked")).map(function (input) {
      return input.value;
    });
    if (!levels.length) {
      message("Pilih minimal satu jenjang.", true);
      return;
    }
    var cardCount = sections.querySelectorAll("section").length;
    if (!cardCount) return;
    message((new URLSearchParams(window.location.search).get("edit") ? "Perubahan materi" : "Materi baru") +
      " disimulasikan untuk halaman ini. Perubahan sementara dan hilang saat halaman dimuat ulang.", false);
  });
})();
