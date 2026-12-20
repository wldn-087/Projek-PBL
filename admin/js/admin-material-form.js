(function () {
  "use strict";

  var form = document.getElementById("material-form");
  var error = document.getElementById("material-form-error");
  var sections = document.getElementById("material-sections");
  var subjects = [
    { id: "matematika", name: "Matematika" },
    { id: "ipa", name: "Ilmu Pengetahuan Alam" },
    { id: "bahasa-indonesia", name: "Bahasa Indonesia" },
    { id: "bahasa-inggris", name: "Bahasa Inggris" },
    { id: "ips", name: "Ilmu Pengetahuan Sosial" }
  ];
  var demoMaterials = [
    { id: "persamaan-linear", subjectId: "matematika", title: "Persamaan Linear Dua Variabel", duration: "15 menit", levels: ["smp", "sma"], status: "published", intro: "Pelajari cara mengenali dan menyelesaikan SPLDV.", summary: "SPLDV dapat diselesaikan dengan substitusi atau eliminasi.", sections: [{ title: "Konsep", content: "Persamaan linear dua variabel memuat dua variabel berpangkat satu." }] },
    { id: "operasi-bentuk-aljabar", subjectId: "matematika", title: "Operasi Bentuk Aljabar", duration: "12 menit", levels: ["smp", "sma"], status: "published", intro: "Pahami variabel, koefisien, dan suku sejenis.", summary: "Gabungkan suku sejenis untuk menyederhanakan bentuk aljabar.", sections: [{ title: "Konsep", content: "Suku sejenis memiliki variabel dan pangkat yang sama." }] },
    { id: "teorema-pythagoras", subjectId: "matematika", title: "Teorema Pythagoras", duration: "10 menit", levels: ["smp", "sma"], status: "published", intro: "Gunakan hubungan sisi segitiga siku-siku.", summary: "Kuadrat sisi miring sama dengan jumlah kuadrat dua sisi lain.", sections: [{ title: "Konsep", content: "Teorema Pythagoras berlaku pada segitiga siku-siku." }] },
    { id: "komponen-ekosistem", subjectId: "ipa", title: "Komponen Ekosistem", duration: "10 menit", levels: ["smp", "sma"], status: "published", intro: "Pelajari komponen biotik dan abiotik.", summary: "Ekosistem terbentuk dari komponen biotik dan abiotik.", sections: [{ title: "Konsep", content: "Makhluk hidup dan unsur tak hidup saling berinteraksi." }] },
    { id: "gagasan-utama", subjectId: "bahasa-indonesia", title: "Gagasan Utama dan Gagasan Pendukung", duration: "10 menit", levels: ["smp", "sma"], status: "published", intro: "Temukan inti dan detail pendukung paragraf.", summary: "Gagasan utama adalah inti paragraf.", sections: [{ title: "Konsep", content: "Gagasan pendukung menjelaskan gagasan utama." }] },
    { id: "simpulan-teks", subjectId: "bahasa-indonesia", title: "Menyimpulkan Isi Teks", duration: "10 menit", levels: ["smp", "sma"], status: "published", intro: "Rangkum informasi penting teks.", summary: "Simpulan dibuat berdasarkan isi teks.", sections: [{ title: "Konsep", content: "Simpulan harus ringkas dan sesuai teks." }] },
    { id: "simple-past", subjectId: "bahasa-inggris", title: "Simple Past Tense", duration: "12 menit", levels: ["smp", "sma"], status: "published", intro: "Gunakan bentuk lampau dalam kalimat.", summary: "Simple Past digunakan untuk kejadian lampau.", sections: [{ title: "Konsep", content: "Kalimat positif menggunakan verb 2." }] },
    { id: "present-continuous", subjectId: "bahasa-inggris", title: "Present Continuous Tense", duration: "10 menit", levels: ["smp", "sma"], status: "published", intro: "Ungkapkan kegiatan yang sedang berlangsung.", summary: "Gunakan am/is/are + verb-ing.", sections: [{ title: "Konsep", content: "Pilih to be sesuai subjek." }] },
    { id: "interaksi-sosial-sma", subjectId: "ips", title: "Bentuk Interaksi Sosial", duration: "12 menit", levels: ["sd", "smp", "sma"], status: "published", intro: "Pelajari bentuk hubungan antarindividu dan kelompok.", summary: "Interaksi sosial dapat berbentuk kerja sama dan konflik.", sections: [{ title: "Konsep", content: "Gotong royong adalah bentuk kerja sama." }] },
    { id: "kegiatan-ekonomi-sma", subjectId: "ips", title: "Pelaku dan Kegiatan Ekonomi", duration: "12 menit", levels: ["sd", "smp", "sma"], status: "published", intro: "Mengenali produksi, distribusi, dan konsumsi.", summary: "Kegiatan ekonomi melibatkan berbagai pelaku.", sections: [{ title: "Konsep", content: "Produksi menghasilkan barang atau jasa." }] }
  ];
  var editingId = new URLSearchParams(window.location.search).get("edit");
  var editingMaterial = demoMaterials.find(function (item) { return item.id === editingId; });
  var subjectSelect = document.getElementById("material-subject");
  subjects.forEach(function (subject) {
    subjectSelect.appendChild(new Option(subject.name, subject.id));
  });

  function addSection(section) {
    var card = document.createElement("section");
    card.className = "card border rounded-3 p-3";
    card.innerHTML =
      '<label class="form-label fw-semibold">Judul bagian</label>' +
      '<input class="form-control mb-3 section-title" required value="' + (section ? section.title : "") + '">' +
      '<label class="form-label fw-semibold">Isi bagian</label>' +
      '<textarea class="form-control section-content" rows="3" required>' + (section ? section.content : "") + '</textarea>';
    sections.appendChild(card);
  }

  function message(text, isError) {
    error.className = "alert " + (isError ? "alert-danger" : "alert-success");
    error.hidden = false;
    error.textContent = text;
  }

  if (editingMaterial) {
    subjectSelect.value = editingMaterial.subjectId;
    document.getElementById("material-title").value = editingMaterial.title;
    document.getElementById("material-duration").value = editingMaterial.duration;
    document.getElementById("material-intro").value = editingMaterial.intro;
    document.getElementById("material-summary").value = editingMaterial.summary;
    document.getElementById("material-status").value = editingMaterial.status;
    document.querySelectorAll("#material-levels input[type=checkbox]").forEach(function (input) {
      input.checked = editingMaterial.levels.indexOf(input.value) !== -1;
    });
    document.getElementById("material-form-heading").textContent = "Edit Materi";
    editingMaterial.sections.forEach(addSection);
  } else {
    addSection();
  }
  document.getElementById("material-add-section").addEventListener("click", function () { addSection(); });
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
