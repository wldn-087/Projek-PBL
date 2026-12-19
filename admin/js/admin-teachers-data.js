(function (global) {
  "use strict";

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

  function read() {
    return seed();
  }

  function save(teachers) {
    return Array.isArray(teachers) ? teachers : seed();
  }

  global.SiapLulusAdminTeachers = {
    read: read,
    save: save,
    seed: seed
  };
})(window);
