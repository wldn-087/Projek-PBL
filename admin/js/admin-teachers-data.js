(function (global) {
  "use strict";

  var STORAGE_KEY = "siaplulusTeachers";

  function seed() {
    return [
      { name: "Taylor Swift", subject: "Bahasa Inggris", active: true },
      { name: "Cristiano Ronaldo", subject: "Matematika", active: true },
      { name: "Naruto Uzumaki", subject: "IPA", active: true },
      { name: "Prabowo Subianto", subject: "IPS", active: true },
      { name: "Justin Bieber", subject: "Bahasa Indonesia", active: true },
      { name: "Lionel Messi", subject: "Matematika", active: true },
      { name: "Lisa", subject: "IPA", active: true },
      { name: "MrBeast", subject: "Bahasa Inggris", active: true },
      { name: "Hermione Granger", subject: "IPS", active: true },
      { name: "Monkey D. Luffy", subject: "Matematika", active: false },
      { name: "Raisa Andriana", subject: "Bahasa Indonesia", active: true },
      { name: "SpongeBob SquarePants", subject: "IPA", active: true }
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
