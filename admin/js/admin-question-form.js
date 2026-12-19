(function () {
  "use strict";

  var form = document.getElementById("question-form");
  var error = document.getElementById("question-form-error");
  var topicSelect = document.getElementById("question-topic");
  var container = document.getElementById("question-options");
  [
    ["persamaan-linear", "Persamaan Linear Dua Variabel"],
    ["operasi-bentuk-aljabar", "Operasi Bentuk Aljabar"],
    ["teorema-pythagoras", "Teorema Pythagoras"]
  ].forEach(function (topic) {
    topicSelect.appendChild(new Option(topic[1], topic[0]));
  });

  ["a", "b", "c", "d"].forEach(function (id, index) {
    var row = document.createElement("div");
    row.className = "input-group";
    row.innerHTML =
      '<span class="input-group-text">' + id.toUpperCase() + '</span>' +
      '<input class="form-control" id="question-option-' + id + '" required>' +
      '<span class="input-group-text"><input class="form-check-input m-0" type="radio" name="question-correct-option" value="' + id + '"' +
      (index === 0 ? " checked" : "") + ' aria-label="Jawaban ' + id.toUpperCase() + '"></span>';
    container.appendChild(row);
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var prompt = document.getElementById("question-prompt").value.trim();
    var explanation = document.getElementById("question-explanation").value.trim();
    if (!prompt || !explanation) {
      error.className = "alert alert-danger";
      error.hidden = false;
      error.textContent = "Pertanyaan dan pembahasan wajib diisi.";
      return;
    }
    error.className = "alert alert-success";
    error.hidden = false;
    error.textContent = (new URLSearchParams(window.location.search).get("edit") ? "Perubahan soal" : "Soal baru") +
      " disimulasikan untuk halaman ini. Perubahan sementara dan hilang saat halaman dimuat ulang.";
  });
})();
