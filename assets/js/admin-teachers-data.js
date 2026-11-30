(function (global) {
  "use strict";

  var STORAGE_KEY = "siaplulusTeachers";

  function seed() {
    return [
      { name: "Hana Puspita, S.Pd.", subject: "Bahasa Inggris", active: true },
      { name: "Budi Santoso, M.Pd.", subject: "Matematika", active: true },
      { name: "Rina Kartika, S.Pd.", subject: "IPA", active: true },
      { name: "Dimas Prasetyo, S.Pd.", subject: "IPS", active: true },
      { name: "Sinta Maharani, S.Pd.", subject: "Bahasa Indonesia", active: true },
      { name: "Arif Nugraha, S.Pd.", subject: "Matematika", active: true },
      { name: "Yuni Astuti, S.Pd.", subject: "IPA", active: true },
      { name: "Fajar Ramadhan, S.Pd.", subject: "Bahasa Inggris", active: true },
      { name: "Maya Putri, S.Pd.", subject: "IPS", active: true },
      { name: "Eko Wibowo, S.Pd.", subject: "Matematika", active: false },
      { name: "Linda Kusuma, S.Pd.", subject: "Bahasa Indonesia", active: true },
      { name: "Andi Saputra, S.Pd.", subject: "IPA", active: true }
    ];
  }

  function isValid(teachers) {
    return Array.isArray(teachers) && teachers.every(function (teacher) {
      return teacher &&
        typeof teacher.name === "string" &&
        typeof teacher.subject === "string" &&
        typeof teacher.active === "boolean";
    });
  }

  function read() {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return seed();

    var teachers;
    try {
      teachers = JSON.parse(raw);
    } catch (error) {
      console.error("Data pengajar tersimpan tidak dapat dibaca.", error);
      throw new Error("Data pengajar tersimpan tidak dapat dibaca.");
    }
    if (!isValid(teachers)) {
      throw new Error("Format data pengajar tersimpan tidak valid.");
    }
    return teachers;
  }

  function save(teachers) {
    if (!isValid(teachers)) {
      throw new Error("Data pengajar yang akan disimpan tidak valid.");
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(teachers));
  }

  global.SiapLulusAdminTeachers = {
    read: read,
    save: save,
    seed: seed
  };
})(window);
