(function (global) {
  "use strict";

  var state = {
    completedTopics: ["persamaan-linear", "tata-surya"],
    attempts: [
      {
        id: "demo-practice-1",
        type: "practice",
        title: "Persamaan Linear Dua Variabel",
        completedAt: "2026-12-18T09:00:00.000Z",
        score: 80,
        correct: 4,
        total: 5,
        answered: 5,
        topicResults: [{ topicId: "persamaan-linear", correct: 4, total: 5, answered: 5 }]
      },
      {
        id: "demo-tryout-1",
        type: "tryout",
        title: "Try Out Matematika",
        completedAt: "2026-12-17T10:30:00.000Z",
        score: 75,
        correct: 3,
        total: 4,
        answered: 4,
        topicResults: [{ topicId: "persamaan-linear", correct: 3, total: 4, answered: 4 }]
      }
    ]
  };

  function read() {
    return state;
  }

  function isTopicCompleted(topicId) {
    return state.completedTopics.indexOf(topicId) !== -1;
  }

  function setTopicCompleted(topicId, completed) {
    state.completedTopics = state.completedTopics.filter(function (id) { return id !== topicId; });
    if (completed) state.completedTopics.push(topicId);
  }

  function recordAttempt(attempt) {
    var savedAttempt = {
      id: "attempt-" + Date.now(),
      type: attempt.type,
      title: attempt.title,
      completedAt: new Date().toISOString(),
      score: Math.round(attempt.score),
      correct: attempt.correct,
      total: attempt.total,
      answered: attempt.answered,
      topicResults: attempt.topicResults || []
    };
    state.attempts.push(savedAttempt);
    return savedAttempt;
  }

  global.SiapLulusProgress = {
    read: read,
    isTopicCompleted: isTopicCompleted,
    setTopicCompleted: setTopicCompleted,
    recordAttempt: recordAttempt
  };
})(window);
