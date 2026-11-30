(function () {
  "use strict";

  var STORAGE_KEY = "siaplulusDiscussionThreads";
  var feed = document.getElementById("discussion-feed");
  var empty = document.getElementById("discussion-empty");
  var search = document.getElementById("discussion-search");
  var filter = document.getElementById("discussion-filter");
  var popular = document.getElementById("popular-topics");
  var composeForm = document.getElementById("compose-form");
  var errorMessage = document.getElementById("discussion-error");
  var openReplies = Object.create(null);
  var threads;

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

  function readSeedThreads() {
    return Array.prototype.slice.call(feed.querySelectorAll("[data-thread-id]"))
      .map(function (article) {
        var minutesAgo = Number(article.dataset.minutesAgo) || 0;
        var replies = Array.prototype.slice.call(article.querySelectorAll("[data-seed-reply]"))
          .map(function (reply, index) {
            return {
              id: article.dataset.threadId + "-reply-" + index,
              author: reply.dataset.author,
              body: reply.dataset.body,
              createdAt: new Date(Date.now() - (Number(reply.dataset.minutesAgo) || 0) * 60000).toISOString()
            };
          });
        return {
          id: article.dataset.threadId,
          subject: article.dataset.subject,
          title: article.querySelector("[data-thread-title]").textContent,
          body: article.querySelector("[data-thread-body]").textContent,
          author: article.dataset.author,
          createdAt: new Date(Date.now() - minutesAgo * 60000).toISOString(),
          likes: Number(article.dataset.likes) || 0,
          liked: false,
          replies: replies
        };
      });
  }

  function readThreads() {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return readSeedThreads();
    var parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error("Data diskusi tersimpan tidak valid.");
    return parsed;
  }

  function saveThreads() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
      errorMessage.hidden = true;
    } catch (error) {
      errorMessage.hidden = false;
      errorMessage.textContent = "Perubahan diskusi tidak dapat disimpan. Periksa ruang penyimpanan browser.";
      console.error("Gagal menyimpan diskusi:", error);
    }
  }

  function relativeTime(value) {
    var seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
    if (seconds < 60) return "baru saja";
    var minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes + " menit lalu";
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + " jam lalu";
    return Math.floor(hours / 24) + " hari lalu";
  }

  function findArticle(id) {
    return Array.prototype.slice.call(feed.querySelectorAll("[data-thread-id]"))
      .find(function (article) { return article.dataset.threadId === id; });
  }

  function createArticle() {
    return document.getElementById("discussion-thread-template")
      .content.firstElementChild.cloneNode(true);
  }

  function renderReplies(article, thread) {
    var replyList = article.querySelector("[data-reply-list]");
    var emptyReplies = article.querySelector("[data-no-replies]");
    var replyForm = article.querySelector("[data-reply-form]");
    var replyAvatar = article.querySelector("[data-reply-avatar]");
    replyList.replaceChildren();
    thread.replies.forEach(function (reply) {
      var item = document.getElementById("discussion-reply-template")
        .content.firstElementChild.cloneNode(true);
      item.querySelector("[data-reply-initials]").textContent = initials(reply.author);
      item.querySelector("[data-reply-author]").textContent = reply.author;
      item.querySelector("[data-reply-time]").textContent = relativeTime(reply.createdAt);
      item.querySelector("[data-reply-body]").textContent = reply.body;
      replyList.appendChild(item);
    });
    emptyReplies.hidden = thread.replies.length > 0;
    replyForm.dataset.threadId = thread.id;
    replyAvatar.textContent = initials(currentName());
    article.querySelector("[data-replies]").hidden = !openReplies[thread.id];
  }

  function updateArticle(thread) {
    var article = findArticle(thread.id);
    if (!article) {
      article = createArticle();
      feed.appendChild(article);
    }
    article.dataset.threadId = thread.id;
    article.dataset.subject = thread.subject;
    article.dataset.author = thread.author;
    article.querySelector("[data-thread-avatar]").textContent = initials(thread.author);
    article.querySelector("[data-thread-avatar]").classList.toggle("seed", thread.id.indexOf("seed-") === 0);
    article.querySelector("[data-thread-author]").textContent = thread.author;
    article.querySelector("[data-thread-time]").textContent = relativeTime(thread.createdAt);
    var subject = article.querySelector("[data-thread-subject]");
    subject.textContent = thread.subject;
    subject.className = "badge rounded-pill me-2 " + (
      thread.subject === "Bahasa Inggris" ? "text-bg-info" :
      thread.subject === "Bahasa Indonesia" ? "text-bg-success" :
      thread.subject === "Ilmu Pengetahuan Alam" ? "text-bg-warning" :
      thread.subject === "Ilmu Pengetahuan Sosial" ? "text-bg-secondary" : "text-bg-primary"
    );
    article.querySelector("[data-thread-title]").textContent = thread.title;
    article.querySelector("[data-thread-body]").textContent = thread.body;
    article.querySelector("[data-thread-answered]").hidden = thread.replies.length === 0;
    article.querySelector("[data-reply-count]").textContent = String(thread.replies.length);
    var likeButton = article.querySelector('[data-action="like"]');
    likeButton.setAttribute("aria-pressed", String(thread.liked));
    likeButton.classList.toggle("active", thread.liked);
    likeButton.querySelector("i").className = "bi " + (thread.liked ? "bi-heart-fill" : "bi-heart");
    article.querySelector("[data-like-count]").textContent = String(thread.likes);
    var replyButton = article.querySelector('[data-action="reply"]');
    replyButton.setAttribute("aria-expanded", String(Boolean(openReplies[thread.id])));
    replyButton.classList.toggle("active", Boolean(openReplies[thread.id]));
    renderReplies(article, thread);
    return article;
  }

  function renderPopularThreads() {
    var popularThreads = threads.slice().sort(function (left, right) {
      return (right.likes + right.replies.length) - (left.likes + left.replies.length);
    }).slice(0, 3);
    popular.replaceChildren();
    popularThreads.forEach(function (thread) {
      var link = document.getElementById("popular-topic-template")
        .content.firstElementChild.cloneNode(true);
      link.dataset.threadId = thread.id;
      link.querySelector("[data-popular-subject]").textContent = thread.subject;
      link.querySelector("[data-popular-title]").textContent = thread.title;
      link.querySelector("[data-popular-replies]").textContent = String(thread.replies.length);
      link.querySelector("[data-popular-likes]").textContent = String(thread.likes);
      popular.appendChild(link);
    });
  }

  function renderThreads() {
    var query = search.value.trim().toLocaleLowerCase("id");
    var visibleThreads = threads.filter(function (thread) {
      var text = (thread.title + " " + thread.body + " " + thread.subject).toLocaleLowerCase("id");
      var matchesSearch = text.indexOf(query) !== -1;
      var matchesFilter =
        filter.value === "answered" ? thread.replies.length > 0 :
        filter.value === "unanswered" ? thread.replies.length === 0 : true;
      return matchesSearch && matchesFilter;
    });
    visibleThreads.sort(function (left, right) {
      if (filter.value === "popular") {
        return (right.likes + right.replies.length) - (left.likes + left.replies.length);
      }
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    });
    var visibleIds = visibleThreads.map(function (thread) { return thread.id; });

    threads.forEach(function (thread) {
      var article = updateArticle(thread);
      article.hidden = visibleIds.indexOf(thread.id) === -1;
    });
    visibleThreads.forEach(function (thread) {
      feed.appendChild(findArticle(thread.id));
    });
    empty.hidden = visibleThreads.length > 0;
    renderPopularThreads();
  }

  function handleFeedClick(event) {
    var actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;
    var article = actionButton.closest("[data-thread-id]");
    var thread = threads.find(function (item) { return item.id === article.dataset.threadId; });
    if (!thread) return;

    if (actionButton.dataset.action === "like") {
      thread.liked = !thread.liked;
      thread.likes += thread.liked ? 1 : -1;
      saveThreads();
    } else {
      openReplies[thread.id] = !openReplies[thread.id];
    }
    renderThreads();
  }

  function handlePopularClick(event) {
    var link = event.target.closest(".popular-topic");
    if (!link) return;
    event.preventDefault();
    openReplies[link.dataset.threadId] = true;
    filter.value = "latest";
    search.value = "";
    renderThreads();
    var article = findArticle(link.dataset.threadId);
    if (article) article.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  composeForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var subject = document.getElementById("compose-subject").value;
    var title = document.getElementById("compose-title").value.trim();
    var body = document.getElementById("compose-body").value.trim();
    if (!subject || !title || !body) return;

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
    saveThreads();
    composeForm.reset();
    bootstrap.Modal.getInstance(document.getElementById("composeModal")).hide();
    openReplies[thread.id] = true;
    filter.value = "latest";
    search.value = "";
    renderThreads();
  });

  feed.addEventListener("click", handleFeedClick);
  feed.addEventListener("submit", function (event) {
    var form = event.target.closest("[data-reply-form]");
    if (!form) return;
    event.preventDefault();
    var body = form.elements.reply.value.trim();
    if (!body) return;
    var thread = threads.find(function (item) { return item.id === form.dataset.threadId; });
    if (!thread) return;
    thread.replies.push({
      id: "reply-" + Date.now(),
      author: currentName(),
      body: body,
      createdAt: new Date().toISOString()
    });
    saveThreads();
    openReplies[thread.id] = true;
    renderThreads();
  });

  search.addEventListener("input", renderThreads);
  filter.addEventListener("change", renderThreads);
  popular.addEventListener("click", handlePopularClick);

  try {
    var name = currentName();
    document.getElementById("compose-avatar").textContent = initials(name);
    threads = readThreads();
    renderThreads();
  } catch (error) {
    errorMessage.hidden = false;
    errorMessage.textContent = "Diskusi tidak dapat dimuat. Periksa penyimpanan browser lalu muat ulang halaman.";
    console.error("Gagal memuat diskusi:", error);
  }
})();
