(function () {
  "use strict";

  function initialize(SUBJECTS) {
    var subjectNav = document.getElementById("materi-subject-nav");
    var chaptersElement = document.getElementById("materi-chapters");
    var searchInput = document.getElementById("materi-search");
    var levelFilter = document.getElementById("materi-level-filter");
    var resultCount = document.getElementById("materi-result-count");
    var emptyMessage = document.getElementById("materi-empty");
    var topicCount = document.getElementById("materi-count");
    var breadcrumb = document.getElementById("materi-breadcrumb");
    var subjectBadge = document.getElementById("materi-subject-badge");
    var duration = document.getElementById("materi-duration");
    var levelsBadge = document.getElementById("materi-levels");
    var topicTitle = document.getElementById("materi-topic-title");
    var topicIntro = document.getElementById("materi-topic-intro");
    var topicContent = document.getElementById("materi-topic-content");
    var topicSummary = document.getElementById("materi-topic-summary");
    var previousButton = document.getElementById("materi-previous");
    var nextButton = document.getElementById("materi-next");
    var completeToggle = document.getElementById("materi-complete-toggle");
    var activeSubject;
    var activeTopic;

    function element(tag, className, text) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function topicsFor(subject) {
      return subject.chapters.reduce(function (all, chapter) {
        return all.concat(chapter.topics);
      }, []);
    }

    function matchesLevel(topic) {
      return levelFilter.value === "all" || topic.levels.indexOf(levelFilter.value) !== -1;
    }

    function recommendedTopics(subject) {
      return topicsFor(subject).filter(matchesLevel);
    }

    function levelLabel(level) {
      return { smp: "SMP", sma: "SMA / MA", smk: "SMK" }[level];
    }

    function findTopic(id) {
      for (var i = 0; i < SUBJECTS.length; i++) {
        var subjectTopics = topicsFor(SUBJECTS[i]);
        for (var j = 0; j < subjectTopics.length; j++) {
          if (subjectTopics[j].id === id) {
            return { subject: SUBJECTS[i], topic: subjectTopics[j] };
          }
        }
      }
      return null;
    }

    function renderSubjects() {
      subjectNav.replaceChildren();
      SUBJECTS.forEach(function (subject) {
        var button = element("button", "nav-link text-start d-flex align-items-center gap-2", "");
        button.type = "button";
        button.dataset.subjectId = subject.id;
        button.appendChild(element("i", "bi " + subject.icon, ""));
        button.appendChild(element("span", "", subject.name));
        button.setAttribute("aria-pressed", subject.id === activeSubject.id ? "true" : "false");
        if (subject.id === activeSubject.id) button.classList.add("active");
        subjectNav.appendChild(button);
      });
    }

    function renderChapters() {
      chaptersElement.replaceChildren();
      var query = searchInput.value.trim().toLocaleLowerCase("id");
      var matches = 0;

      activeSubject.chapters.forEach(function (chapter, chapterIndex) {
        var matchingTopics = chapter.topics.filter(function (topic) {
          return matchesLevel(topic) &&
            (chapter.name + " " + topic.title).toLocaleLowerCase("id").indexOf(query) !== -1;
        });
        if (!matchingTopics.length) return;
        matches += matchingTopics.length;

        var item = element("div", "accordion-item");
        var headingId = "heading-" + activeSubject.id + "-" + chapter.id;
        var panelId = "panel-" + activeSubject.id + "-" + chapter.id;
        var expanded = query !== "" || matchingTopics.some(function (topic) {
          return topic.id === activeTopic.id;
        });
        var heading = element("h3", "accordion-header");
        var toggle = element("button", "accordion-button" + (expanded ? "" : " collapsed"), "Bab " + (chapterIndex + 1) + " · " + chapter.name);
        toggle.type = "button";
        toggle.dataset.bsToggle = "collapse";
        toggle.dataset.bsTarget = "#" + panelId;
        toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
        toggle.setAttribute("aria-controls", panelId);
        toggle.id = headingId;
        heading.appendChild(toggle);
        item.appendChild(heading);

        var panel = element("div", "accordion-collapse collapse" + (expanded ? " show" : ""));
        panel.id = panelId;
        panel.setAttribute("aria-labelledby", headingId);
        panel.dataset.bsParent = "#materi-chapters";
        var list = element("div", "list-group list-group-flush");
        matchingTopics.forEach(function (topic) {
          var link = element("button", "list-group-item list-group-item-action py-3 text-start");
          link.type = "button";
          link.dataset.topicId = topic.id;
          link.classList.toggle("active", topic.id === activeTopic.id);
          link.setAttribute("aria-current", topic.id === activeTopic.id ? "true" : "false");
          link.appendChild(element("span", "d-block fw-semibold", topic.title));
          link.appendChild(element("span", "d-block small opacity-75 mt-1", topic.duration));
          list.appendChild(link);
        });
        panel.appendChild(list);
        item.appendChild(panel);
        chaptersElement.appendChild(item);
      });

      resultCount.textContent = matches + " submateri";
      emptyMessage.textContent = searchInput.value.trim()
        ? "Tidak ada submateri yang cocok. Coba kata kunci lain."
        : "Belum ada submateri yang direkomendasikan untuk jenjang ini pada mata pelajaran ini. Pilih Semua jenjang untuk melihat seluruh materi.";
      emptyMessage.hidden = matches !== 0;
    }

    function renderBreadcrumb(chapter, topic) {
      breadcrumb.replaceChildren();
      breadcrumb.appendChild(element("li", "breadcrumb-item", "Materi"));
      breadcrumb.appendChild(element("li", "breadcrumb-item", activeSubject.name));
      breadcrumb.appendChild(element("li", "breadcrumb-item", chapter.name));
      var current = element("li", "breadcrumb-item active", topic.title);
      current.setAttribute("aria-current", "page");
      breadcrumb.appendChild(current);
    }

    function renderTopic() {
      var chapter = activeSubject.chapters.find(function (item) {
        return item.topics.some(function (topic) { return topic.id === activeTopic.id; });
      });
      var topicIndex = topicsFor(activeSubject).findIndex(function (topic) {
        return topic.id === activeTopic.id;
      });

      renderBreadcrumb(chapter, activeTopic);
      subjectBadge.textContent = activeSubject.name;
      levelsBadge.textContent = "Disarankan: " + activeTopic.levels.map(levelLabel).join(", ");
      duration.replaceChildren();
      var clockIcon = element("i", "bi bi-clock me-1", "");
      clockIcon.setAttribute("aria-hidden", "true");
      duration.appendChild(clockIcon);
      duration.appendChild(document.createTextNode(activeTopic.duration));
      topicTitle.textContent = activeTopic.title;
      topicIntro.textContent = activeTopic.intro;
      topicContent.replaceChildren();

      activeTopic.sections.forEach(function (section) {
        var sectionElement = element("section", "mb-4");
        sectionElement.appendChild(element("h3", "h5 mb-2", section.title));
        (section.paragraphs || []).forEach(function (paragraph) {
          sectionElement.appendChild(element("p", "text-secondary lh-lg mb-2", paragraph));
        });
        if (section.bullets) {
          var list = element("ul", "text-secondary lh-lg mb-0");
          section.bullets.forEach(function (bullet) {
            list.appendChild(element("li", "", bullet));
          });
          sectionElement.appendChild(list);
        }
        topicContent.appendChild(sectionElement);
      });

      topicSummary.textContent = activeTopic.summary;
      previousButton.disabled = topicIndex <= 0;
      nextButton.disabled = topicIndex >= topicsFor(activeSubject).length - 1;
      topicCount.textContent = levelFilter.value === "all"
        ? recommendedTopics(activeSubject).length + " submateri"
        : recommendedTopics(activeSubject).length + " rekomendasi submateri";
      var isCompleted = window.SiapLulusProgress.isTopicCompleted(activeTopic.id);
      completeToggle.setAttribute("aria-pressed", isCompleted ? "true" : "false");
      completeToggle.textContent = isCompleted ? "Batalkan selesai" : "Tandai selesai";
      completeToggle.classList.toggle("btn-success", isCompleted);
      completeToggle.classList.toggle("btn-outline-success", !isCompleted);
      renderSubjects();
      renderChapters();
    }

    function selectTopic(topic) {
      activeTopic = topic;
      renderTopic();
      var url = new URL(window.location.href);
      url.searchParams.set("topik", topic.id);
      window.history.replaceState(null, "", url);
    }

    function selectSubject(subject) {
      activeSubject = subject;
      searchInput.value = "";
      selectTopic(recommendedTopics(subject)[0] || topicsFor(subject)[0]);
    }

    var requestedTopic = new URLSearchParams(window.location.search).get("topik");
    var requested = requestedTopic ? findTopic(requestedTopic) : null;
    var registeredLevel = localStorage.getItem("siaplulusLevel");
    if (["smp", "sma", "smk"].indexOf(registeredLevel) !== -1) levelFilter.value = registeredLevel;
    activeSubject = requested ? requested.subject : SUBJECTS[0];
    activeTopic = requested
      ? requested.topic
      : (recommendedTopics(activeSubject)[0] || topicsFor(activeSubject)[0]);

    subjectNav.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-subject-id]");
      if (!button) return;
      var subject = SUBJECTS.find(function (item) { return item.id === button.dataset.subjectId; });
      if (subject) selectSubject(subject);
    });

    chaptersElement.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-topic-id]");
      if (!button) return;
      var topic = topicsFor(activeSubject).find(function (item) { return item.id === button.dataset.topicId; });
      if (topic) selectTopic(topic);
    });

    searchInput.addEventListener("input", renderChapters);
    levelFilter.addEventListener("change", function () {
      var recommendations = recommendedTopics(activeSubject);
      if (recommendations.length && !recommendations.some(function (topic) {
        return topic.id === activeTopic.id;
      })) {
        searchInput.value = "";
        selectTopic(recommendations[0]);
      } else {
        renderTopic();
      }
    });

    completeToggle.addEventListener("click", function () {
      var isCompleted = !window.SiapLulusProgress.isTopicCompleted(activeTopic.id);
      window.SiapLulusProgress.setTopicCompleted(activeTopic.id, isCompleted);
      renderTopic();
    });

    previousButton.addEventListener("click", function () {
      var topics = topicsFor(activeSubject);
      var index = topics.findIndex(function (topic) { return topic.id === activeTopic.id; });
      if (index > 0) selectTopic(topics[index - 1]);
    });

    nextButton.addEventListener("click", function () {
      var topics = topicsFor(activeSubject);
      var index = topics.findIndex(function (topic) { return topic.id === activeTopic.id; });
      if (index < topics.length - 1) selectTopic(topics[index + 1]);
    });

    renderTopic();
  }

  fetch("../data/materi.json")
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Permintaan data materi gagal: HTTP " + response.status);
      }
      return response.json();
    })
    .then(function (data) {
      var saved = localStorage.getItem("siaplulusMateriaData");
      if (saved) data = JSON.parse(saved);
      if (!data || !Array.isArray(data.subjects) || data.subjects.length === 0 ||
          data.subjects.some(function (subject) {
            return !Array.isArray(subject.chapters) || subject.chapters.some(function (chapter) {
              return !Array.isArray(chapter.topics);
            });
          })) {
        throw new Error("Format data materi tidak valid.");
      }
      var publishedSubjects = data.subjects.map(function (subject) {
        return {
          id: subject.id,
          name: subject.name,
          icon: subject.icon,
          chapters: subject.chapters.map(function (chapter) {
            return {
              id: chapter.id,
              name: chapter.name,
              topics: chapter.topics.filter(function (topic) {
                return !topic.status || topic.status === "published";
              })
            };
          }).filter(function (chapter) {
            return chapter.topics.length > 0;
          })
        };
      }).filter(function (subject) {
        return subject.chapters.length > 0;
      });
      if (!publishedSubjects.length) {
        throw new Error("Belum ada materi yang diterbitkan.");
      }
      initialize(publishedSubjects);
    })
    .catch(function (error) {
      var message = document.getElementById("materi-load-error");
      if (message) {
        message.hidden = false;
        message.textContent = "Data materi tidak dapat dimuat. Jalankan halaman melalui server lokal, lalu coba lagi.";
      }
      console.error("Gagal memuat data materi:", error);
    });
})();