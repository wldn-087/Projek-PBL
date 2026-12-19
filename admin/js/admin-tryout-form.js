(function () {
  "use strict";

  var form = document.getElementById("tryout-form");
  var error = document.getElementById("tryout-form-error");
  var search = document.getElementById("tryout-question-search");
  var select = document.getElementById("tryout-question-select");
  var addButton = document.getElementById("tryout-add-question");
  var list = document.getElementById("tryout-question-list");
  var empty = document.getElementById("tryout-question-selected-empty");
  var questions = [
    { id: "q-persamaan-1", text: "Matematika · Persamaan Linear Dua Variabel" },
    { id: "q-aljabar-1", text: "Matematika · Operasi Bentuk Aljabar" },
    { id: "q-pythagoras-1", text: "Matematika · Teorema Pythagoras" }
  ];
  var selected = [];

  function renderOptions() {
    var query = search.value.trim().toLocaleLowerCase("id");
    select.replaceChildren(new Option("Pilih soal", ""));
    questions.forEach(function (question) {
      if (selected.indexOf(question.id) === -1 && question.text.toLocaleLowerCase("id").indexOf(query) !== -1) {
        select.appendChild(new Option(question.text, question.id));
      }
    });
    addButton.disabled = true;
  }

  function renderSelected() {
    list.replaceChildren();
    selected.forEach(function (id) {
      var question = questions.find(function (item) { return item.id === id; });
      if (!question) return;
      var row = document.createElement("div");
      row.className = "d-flex justify-content-between align-items-center gap-2 border rounded-3 p-3";
      row.innerHTML = "<span>" + question.text + "</span>" +
        '<button class="btn btn-sm btn-outline-danger" type="button" data-remove="' + id + '">Hapus</button>';
      list.appendChild(row);
    });
    empty.hidden = selected.length > 0;
    document.getElementById("tryout-question-count").textContent = String(selected.length);
  }

  search.addEventListener("input", renderOptions);
  select.addEventListener("change", function () { addButton.disabled = !select.value; });
  addButton.addEventListener("click", function () {
    if (!select.value) return;
    selected.push(select.value);
    renderSelected();
    renderOptions();
  });
  list.addEventListener("click", function (event) {
    var button = event.target.closest("[data-remove]");
    if (!button) return;
    selected = selected.filter(function (id) { return id !== button.dataset.remove; });
    renderSelected();
    renderOptions();
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!selected.length) {
      error.className = "alert alert-danger";
      error.hidden = false;
      error.textContent = "Pilih minimal satu soal.";
      return;
    }
    error.className = "alert alert-success";
    error.hidden = false;
    error.textContent = (new URLSearchParams(window.location.search).get("edit") ? "Perubahan paket" : "Paket baru") +
      " disimulasikan untuk halaman ini. Perubahan sementara dan hilang saat halaman dimuat ulang.";
  });
  renderOptions();
  renderSelected();
})();
