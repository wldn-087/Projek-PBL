(function () {
  "use strict";

  var dataAwal = {
    siaplulusMateriaData: {
      file: "../data/materi.json",
      isValid: function (data) {
        return data && Array.isArray(data.subjects);
      }
    },
    siaplulusLatihanData: {
      file: "../data/latihan.json",
      isValid: function (data) {
        return data && Array.isArray(data.questions) && Array.isArray(data.packages);
      }
    }
  };

  function initialize(key) {
    var item = dataAwal[key];
    if (!item) return Promise.reject(new Error("Kunci penyimpanan tidak dikenal: " + key));

    return Promise.resolve().then(function () {
      if (localStorage.getItem(key) !== null) return;

      return fetch(item.file)
        .then(function (response) {
          if (!response.ok) throw new Error("Data awal gagal dimuat: HTTP " + response.status);
          return response.json();
        })
        .then(function (data) {
          if (!item.isValid(data)) {
            throw new Error("Format data awal untuk " + key + " tidak valid.");
          }
          localStorage.setItem(key, JSON.stringify(data));
        });
    });
  }

  window.SiapLulusData = {
    initialize: function (keys) {
      return Promise.all(keys.map(initialize));
    }
  };
})();
