(function (global) {
  "use strict";

  var STORAGE_KEY = "siaplulusProgress";

  function emptyState() {
    return { completedTopics: [], attempts: [] };
  }

  function read() {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return emptyState();

    var state;
    try {
      state = JSON.parse(raw);
    } catch (error) {
      console.error("Data progres tersimpan tidak dapat dibaca.", error);
      throw error;
    }

    if (!state ||
        !Array.isArray(state.completedTopics) ||
        !Array.isArray(state.attempts)) {
      throw new Error("Format data progres tersimpan tidak valid.");
    }
    return state;
  }

  function isTopicCompleted(topicId) {
    return read().completedTopics.indexOf(topicId) !== -1;
  }

  function setTopicCompleted(topicId, completed) {
    if (typeof topicId !== "string" || !topicId) {
      throw new Error("ID submateri untuk progres tidak valid.");
    }

    var state = read();
    state.completedTopics = state.completedTopics.filter(function (id) {
      return id !== topicId;
    });
    if (completed) state.completedTopics.push(topicId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function recordAttempt(attempt) {
    if (!attempt ||
        ["practice", "tryout"].indexOf(attempt.type) === -1 ||
        typeof attempt.title !== "string" ||
        !Number.isFinite(attempt.score) ||
        !Number.isFinite(attempt.correct) ||
        !Number.isFinite(attempt.total) ||
        !Number.isFinite(attempt.answered) ||
        !Array.isArray(attempt.topicResults) ||
        attempt.total <= 0 ||
        attempt.correct < 0 ||
        attempt.correct > attempt.total ||
        attempt.answered < 0 ||
        attempt.answered > attempt.total) {
      throw new Error("Ringkasan percobaan belajar tidak valid.");
    }

    var state = read();
    var savedAttempt = {
      id: Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      type: attempt.type,
      title: attempt.title,
      completedAt: new Date().toISOString(),
      score: Math.round(attempt.score),
      correct: attempt.correct,
      total: attempt.total,
      answered: attempt.answered,
      topicResults: attempt.topicResults.map(function (result) {
        if (typeof result.topicId !== "string" ||
            typeof result.correct !== "number" ||
            typeof result.total !== "number" ||
            typeof result.answered !== "number" ||
            result.correct < 0 ||
            result.correct > result.total ||
            result.answered < 0 ||
            result.answered > result.total ||
            result.total <= 0) {
          throw new Error("Ringkasan hasil submateri tidak valid.");
        }
        return {
          topicId: result.topicId,
          correct: result.correct,
          total: result.total,
          answered: result.answered
        };
      })
    };
    state.attempts.push(savedAttempt);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return savedAttempt;
  }

  global.SiapLulusProgress = {
    read: read,
    isTopicCompleted: isTopicCompleted,
    setTopicCompleted: setTopicCompleted,
    recordAttempt: recordAttempt
  };
})(window);
