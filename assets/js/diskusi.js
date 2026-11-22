(function () {
  "use strict";

  var STORAGE_KEY = "siaplulusDiscussionThreads";
  var feed = document.getElementById("discussion-feed");
  var empty = document.getElementById("discussion-empty");
  var search = document.getElementById("discussion-search");
  var filter = document.getElementById("discussion-filter");
  var popular = document.getElementById("popular-topics");
  var composeForm = document.getElementById("compose-form");
  var openReplies = Object.create(null);

  function currentName() {
    return (
      localStorage.getItem("siaplulusUserName") ||
      localStorage.getItem("siaplulusFullName") ||
      "Siswa SiapLulus"
    ).trim();
  }

  function initials(name) {
    return name.split(/\s+/).filter(Boolean).slice(0, 2)
      .map(function (part) { return part.charAt(0).toUpperCase(); }).join("") || "S";
  }

  function seedThreads() {
    var now = Date.now();
    return [
      {
        id: "seed-1",
        subject: "Matematika",
        title: "Cara membedakan persamaan linear dua variabel?",
        body: "Aku masih bingung kapan suatu soal bisa diselesaikan dengan metode eliminasi atau substitusi. Ada tips cepatnya?",
        author: "Nanda Putri",
        createdAt: new Date(now - 18 * 60 * 1000).toISOString(),
        likes: 8,
        liked: false,
        replies: [
          { id: "reply-1", author: "Dimas Arif", body: "Coba pilih eliminasi jika koefisien salah satu variabel mudah disamakan. Kalau satu variabel sudah mudah dinyatakan dalam variabel lain, substitusi biasanya lebih cepat.", createdAt: new Date(now - 12 * 60 * 1000).toISOString() }
        ]
      },
      {
        id: "seed-2",
        subject: "Bahasa Inggris",
        title: "Perbedaan simple past dan present perfect",
        body: "Untuk soal naratif yang menyebutkan “yesterday”, biasanya lebih tepat memakai simple past ya? Mohon dikoreksi.",
        author: "Raka Maulana",
        createdAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
        likes: 14,
        liked: false,
        replies: [
          { id: "reply-2", author: "Bu Hana", body: "Betul. Yesterday menunjukkan waktu lampau yang spesifik, sehingga umumnya menggunakan simple past.", createdAt: new Date(now - 90 * 60 * 1000).toISOString() },
          { id: "reply-3", author: "Aulia", body: "Present perfect dipakai ketika waktunya tidak spesifik atau masih berhubungan dengan saat ini.", createdAt: new Date(now - 75 * 60 * 1000).toISOString() }
        ]
      },
      {
        id: "seed-3",
        subject: "Ilmu Pengetahuan Alam",
        title: "Apakah gravitasi bumi ada di luar angkasa?",
        body: "Saya menemukan penjelasan yang berbeda-beda. Apakah di luar angkasa gravitasi benar-benar hilang?",
        author: "Farhan",
        createdAt: new Date(now - 26 * 60 * 60 * 1000).toISOString(),
        likes: 5,
        liked: false,
        replies: []
      }
    ];
  }

  function readThreads() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : seedThreads();
    } catch (error) {
      return seedThreads();
    }
  }

  function writeThreads(threads) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function relativeTime(value) {
    var seconds = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
    if (seconds < 60) return "baru saja";
    var minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes + " menit";
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + " jam";
    var days = Math.floor(hours / 24);
    return days + " hari";
  }

  function subjectBadge(subject) {
    var classes = "text-bg-primary";
    if (subject === "Bahasa Inggris") classes = "text-bg-info";
    if (subject === "Bahasa Indonesia") classes = "text-bg-success";
    if (subject === "Ilmu Pengetahuan Alam") classes = "text-bg-warning";
    if (subject === "Ilmu Pengetahuan Sosial") classes = "text-bg-secondary";
    return '<span class="badge rounded-pill ' + classes + ' me-2">' + escapeHTML(subject) + "</span>";
  }

  function renderReplies(thread) {
    if (!openReplies[thread.id]) return "";
    var replies = thread.replies.map(function (reply) {
      return '<div class="diskusi-reply">' +
        '<span class="diskusi-reply-avatar" aria-hidden="true">' + escapeHTML(initials(reply.author)) + "</span>" +
        '<div class="min-w-0 flex-grow-1">' +
          '<div class="d-flex align-items-center gap-2 mb-1"><strong class="small">' + escapeHTML(reply.author) + '</strong><span class="text-secondary small">' + relativeTime(reply.createdAt) + " lalu</span></div>" +
          '<p class="small mb-0 text-break">' + escapeHTML(reply.body) + "</p>" +
        "</div></div>";
    }).join("");

    return '<div class="diskusi-replies px-3 px-md-4 pb-3">' +
      (replies || '<p class="text-secondary small mb-0 py-3">Belum ada balasan. Jadilah yang pertama menjawab.</p>') +
      '<form class="diskusi-reply-form" data-thread-id="' + escapeHTML(thread.id) + '">' +
        '<span class="diskusi-reply-avatar" aria-hidden="true">' + escapeHTML(initials(currentName())) + "</span>" +
        '<textarea class="form-control form-control-sm" name="reply" rows="1" maxlength="500" required placeholder="Tulis balasan..." aria-label="Tulis balasan"></textarea>' +
        '<button class="btn btn-primary btn-sm rounded-3" type="submit">Kirim</button>' +
      "</form></div>";
  }

  function renderThreads() {
    var threads = readThreads();
    var query = search.value.trim().toLocaleLowerCase("id");
    threads = threads.filter(function (thread) {
      var text = (thread.title + " " + thread.body + " " + thread.subject).toLocaleLowerCase("id");
      var matchesSearch = text.indexOf(query) !== -1;
      var matchesFilter =
        filter.value === "answered" ? thread.replies.length > 0 :
        filter.value === "unanswered" ? thread.replies.length === 0 : true;
      return matchesSearch && matchesFilter;
    });

    threads.sort(function (left, right) {
      if (filter.value === "popular") return (right.likes + right.replies.length) - (left.likes + left.replies.length);
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    });

    feed.replaceChildren();
    empty.hidden = threads.length > 0;

    threads.forEach(function (thread) {
      var article = document.createElement("article");
      article.className = "card diskusi-thread border-0 shadow-sm rounded-4";
      article.dataset.threadId = thread.id;
      var seed = String(thread.id).indexOf("seed-") === 0;
      article.innerHTML =
        '<div class="card-body p-3 p-md-4 pb-2">' +
          '<div class="diskusi-thread-head">' +
            '<span class="diskusi-author-avatar ' + (seed ? "seed" : "") + '" aria-hidden="true">' + escapeHTML(initials(thread.author)) + "</span>" +
            '<div class="min-w-0">' +
              '<div class="d-flex flex-wrap align-items-center mb-1">' +
                '<strong class="small me-2">' + escapeHTML(thread.author) + "</strong>" +
                '<span class="text-secondary small">' + relativeTime(thread.createdAt) + " lalu</span>" +
              "</div>" +
              subjectBadge(thread.subject) +
              (thread.replies.length ? '<span class="badge rounded-pill text-bg-light border text-secondary">Terjawab</span>' : "") +
            "</div>" +
          "</div>" +
          '<h2 class="diskusi-title h6 mt-3 mb-2">' + escapeHTML(thread.title) + "</h2>" +
          '<p class="diskusi-body small mb-3">' + escapeHTML(thread.body) + "</p>" +
          '<div class="d-flex align-items-center gap-2">' +
            '<button class="diskusi-action reply-toggle ' + (openReplies[thread.id] ? "active" : "") + '" type="button" data-action="reply" data-thread-id="' + escapeHTML(thread.id) + '" aria-expanded="' + Boolean(openReplies[thread.id]) + '">' +
              '<i class="bi bi-chat" aria-hidden="true"></i><span>' + thread.replies.length + "</span></button>" +
            '<button class="diskusi-action like-button ' + (thread.liked ? "active" : "") + '" type="button" data-action="like" data-thread-id="' + escapeHTML(thread.id) + '" aria-pressed="' + Boolean(thread.liked) + '">' +
              '<i class="bi ' + (thread.liked ? "bi-heart-fill" : "bi-heart") + '" aria-hidden="true"></i><span>' + thread.likes + "</span></button>" +
          "</div>" +
        "</div>" +
        renderReplies(thread);
      feed.appendChild(article);
    });

    renderPopularThreads(readThreads());
  }

  function renderPopularThreads(threads) {
    popular.replaceChildren();
    threads.slice().sort(function (left, right) {
      return (right.likes + right.replies.length) - (left.likes + left.replies.length);
    }).slice(0, 3).forEach(function (thread) {
      var link = document.createElement("a");
      link.className = "popular-topic";
      link.href = "#";
      link.dataset.threadId = thread.id;
      link.innerHTML = '<span class="d-block small text-secondary mb-1">' + escapeHTML(thread.subject) + '</span><strong class="small">' +
        escapeHTML(thread.title) + '</strong><span class="d-block small text-secondary mt-1">' +
        thread.replies.length + " balasan · " + thread.likes + " suka</span>";
      popular.appendChild(link);
    });
  }

  function handleFeedClick(event) {
    var actionButton = event.target.closest("[data-action]");
    if (!actionButton) {
      var popularLink = event.target.closest(".popular-topic");
      if (popularLink) {
        event.preventDefault();
        var threadId = popularLink.dataset.threadId;
        openReplies[threadId] = true;
        filter.value = "latest";
        search.value = "";
        renderThreads();
        var threadElement = document.querySelector('.diskusi-thread[data-thread-id="' + threadId + '"]');
        if (threadElement) threadElement.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    var id = actionButton.dataset.threadId;
    var threads = readThreads();
    var thread = threads.find(function (item) { return item.id === id; });
    if (!thread) return;

    if (actionButton.dataset.action === "like") {
      thread.liked = !thread.liked;
      thread.likes += thread.liked ? 1 : -1;
      writeThreads(threads);
    } else {
      openReplies[id] = !openReplies[id];
    }
    renderThreads();
  }

  composeForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var subject = document.getElementById("compose-subject").value;
    var title = document.getElementById("compose-title").value.trim();
    var body = document.getElementById("compose-body").value.trim();
    if (!subject || !title || !body) return;

    var threads = readThreads();
    var thread = {
      id: "thread-" + Date.now(),
      subject: subject,
      title: title,
      body: body,
      author: currentName(),
      createdAt: new Date().toISOString(),
      likes: 0,
      liked: false,
      replies: []
    };
    threads.unshift(thread);
    writeThreads(threads);
    composeForm.reset();
    bootstrap.Modal.getInstance(document.getElementById("composeModal")).hide();
    openReplies[thread.id] = true;
    filter.value = "latest";
    search.value = "";
    renderThreads();
  });

  feed.addEventListener("click", handleFeedClick);
  feed.addEventListener("submit", function (event) {
    var form = event.target.closest(".diskusi-reply-form");
    if (!form) return;
    event.preventDefault();
    var body = form.elements.reply.value.trim();
    if (!body) return;
    var threads = readThreads();
    var thread = threads.find(function (item) { return item.id === form.dataset.threadId; });
    if (!thread) return;
    thread.replies.push({
      id: "reply-" + Date.now(),
      author: currentName(),
      body: body,
      createdAt: new Date().toISOString()
    });
    writeThreads(threads);
    openReplies[thread.id] = true;
    renderThreads();
  });

  search.addEventListener("input", renderThreads);
  filter.addEventListener("change", renderThreads);

  var name = currentName();
  document.getElementById("compose-avatar").textContent = initials(name);
  popular.replaceChildren();
  renderThreads();
})();
