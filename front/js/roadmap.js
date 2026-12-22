(() => {
  const STORAGE_KEY = "roadmap-ege.diagnostic.v3";
  const LEGACY_STORAGE_KEY = "roadmap-ege.diagnostic.v2";
  const STATUS_KEY = "roadmap-ege.progress.v1";
  const THEME_KEY = "roadmap-ege.theme.v1";
  const FIPI_URL = "https://fipi.ru/ege/otkrytyy-bank-zadaniy-ege";
  let subjects = [];
  let solved = {};
  let completed = {};
  let activeSubjectId = "informatics";
  let activeFilter = "all";
  let hasSavedPlan = false;
  const $ = id => document.getElementById(id);
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[char]));

  function parseNumbers(raw, max) {
    const value = String(raw || "").trim();
    if (!value) return { numbers: [], errors: [] };
    const tokens = value.split(/[,;\s]+/).filter(Boolean);
    const numbers = new Set();
    const errors = [];
    for (const token of tokens) {
      const match = /^(\d+)(?:-(\d+))?$/.exec(token);
      if (!match) {
        errors.push(token);
        continue;
      }
      const start = Number(match[1]);
      const end = match[2] ? Number(match[2]) : start;
      if (start < 1 || end > max || start > end) {
        errors.push(token);
        continue;
      }
      for (let number = start; number <= end; number += 1) numbers.add(number);
    }
    return { numbers: [...numbers].sort((a,b) => a-b), errors };
  }

  function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 3,
        solved,
        savedAt: new Date().toISOString()
      }));
    } catch (error) {
      console.warn("Не удалось сохранить начальные номера:", error);
    }
  }

  function saveDraft() {
    const draft = {};
    for (const subject of subjects) draft[subject.id] = $(subject.id + "Input").value;
    try {
      localStorage.setItem(STORAGE_KEY + ".draft", JSON.stringify(draft));
    } catch (error) {
      console.warn("Не удалось сохранить черновик:", error);
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STATUS_KEY, JSON.stringify({
        version: 1,
        completed,
        savedAt: new Date().toISOString()
      }));
    } catch (error) {
      console.warn("Не удалось сохранить прогресс:", error);
    }
  }

  function loadSaved() {
    try {
      const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      const legacy = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) || "null");
      const saved = current || legacy;
      if (saved && saved.solved && typeof saved.solved === "object") {
        solved = saved.solved;
        hasSavedPlan = true;
      }
    } catch (error) {
      console.warn("Не удалось загрузить сохранённые номера:", error);
      solved = {};
      hasSavedPlan = false;
    }
  }

  function loadDraft() {
    try {
      const draft = JSON.parse(
        localStorage.getItem(STORAGE_KEY + ".draft") ||
        localStorage.getItem(LEGACY_STORAGE_KEY + ".draft") || "{}"
      );
      for (const subject of subjects) {
        const input = $(subject.id + "Input");
        input.value = typeof draft[subject.id] === "string" ? draft[subject.id] :
          Array.isArray(solved[subject.id]) ? solved[subject.id].join(", ") : "";
      }
    } catch (error) {
      console.warn("Не удалось загрузить черновик:", error);
    }
  }

  function loadProgress() {
    let savedProgress = null;
    try {
      savedProgress = JSON.parse(localStorage.getItem(STATUS_KEY) || "null");
    } catch (error) {
      savedProgress = null;
    }
    for (const subject of subjects) {
      const validNumbers = new Set(subject.tasks.map(task => task[0]));
      const stored = savedProgress && savedProgress.completed &&
        Array.isArray(savedProgress.completed[subject.id])
        ? savedProgress.completed[subject.id].filter(number => validNumbers.has(number))
        : null;
      completed[subject.id] = stored || (
        Array.isArray(solved[subject.id]) ? solved[subject.id].filter(number => validNumbers.has(number)) : []
      );
    }
    if (!savedProgress) saveProgress();
  }

  function readSubjectInput(subject) {
    const result = parseNumbers($(subject.id + "Input").value, subject.tasksCount);
    const errorElement = $(subject.id + "Error");
    const inputElement = $(subject.id + "Input");
    if (result.errors.length) {
      errorElement.hidden = false;
      errorElement.textContent = "Проверь: " + result.errors.join(", ") + ". Допустимые номера — от 1 до " + subject.tasksCount + ".";
      inputElement.setAttribute("aria-invalid", "true");
    } else {
      errorElement.hidden = true;
      errorElement.textContent = "";
      inputElement.removeAttribute("aria-invalid");
    }
    setText(subject.id + "Count", result.numbers.length + " из " + subject.tasksCount);
    return result;
  }

  function allInputsValid() {
    return subjects.every(subject => readSubjectInput(subject).errors.length === 0);
  }

  function updateSummary() {
    let count = 0;
    for (const subject of subjects) count += readSubjectInput(subject).numbers.length;
    const total = subjects.reduce((sum, subject) => sum + subject.tasksCount, 0);
    setText("knownTotal", count + " из " + total);
  }

  function getSubjectProgress(subject) {
    const done = new Set(completed[subject.id] || []);
    return subject.tasks.filter(task => done.has(task[0])).length;
  }

  function renderNavigation() {
    $("subjectNavigation").innerHTML = subjects.map(subject => {
      const done = getSubjectProgress(subject);
      const active = subject.id === activeSubjectId ? " active" : "";
      return '<button type="button" class="subject-nav-button' + active +
        '" data-subject-id="' + escapeHtml(subject.id) + '">' +
        '<span>' + escapeHtml(subject.shortName || subject.name) + '</span>' +
        '<span class="subject-nav-count">' + done + '/' + subject.tasksCount + '</span></button>';
    }).join("");
  }

  function renderOverallProgress() {
    let done = 0;
    let total = 0;
    for (const subject of subjects) {
      done += getSubjectProgress(subject);
      total += subject.tasksCount;
    }
    setText("overallProgressText", done + " из " + total);
    $("overallProgressBar").style.width = (total ? done / total * 100 : 0) + "%";
  }

  function resourceLinks(subject) {
    return '<a class="resource-link" href="' + escapeHtml(subject.youtubeChannelUrl) +
      '" target="_blank" rel="noopener noreferrer">YouTube · ' + escapeHtml(subject.youtubeChannelName) + '</a>' +
      '<a class="resource-link" href="' + escapeHtml(subject.practiceUrl) +
      '" target="_blank" rel="noopener noreferrer">Практика · Решу ЕГЭ</a>' +
      '<a class="resource-link" href="' + FIPI_URL +
      '" target="_blank" rel="noopener noreferrer">Открытый банк ФИПИ</a>';
  }

  function renderTaskCard(subject, task, isDone) {
    const number = task[0];
    const title = task[1];
    const levelNames = { B:"базовый уровень", P:"повышенный уровень", V:"высокий уровень" };
    const searchText = "ЕГЭ " + subject.name + " задание " + number + " " + title + " " + subject.youtubeChannelName;
    const videoUrl = "https://www.youtube.com/results?search_query=" + encodeURIComponent(searchText);
    const example = !isDone && task[3]
      ? '<p class="task-example">Пример: (' + escapeHtml(task[3]) + ')</p>'
      : "";
    const status = isDone ? "Сделано" : "Не сделано";
    return '<article class="task-card' + (isDone ? " is-done" : "") + '">' +
      '<div class="task-card-main"><div class="task-title-row">' +
      '<span class="task-number">№ ' + number + '</span>' +
      '<h3 class="task-title">' + escapeHtml(title) + '</h3>' +
      '<span class="task-level">' + escapeHtml(levelNames[task[2]] || "") + '</span>' +
      '<span class="task-status-label">' + status + '</span></div>' + example +
      '<div class="task-links">' +
      '<a href="' + escapeHtml(videoUrl) + '" target="_blank" rel="noopener noreferrer">Видео по теме на YouTube</a>' +
      '<a href="' + escapeHtml(subject.practiceUrl) + '" target="_blank" rel="noopener noreferrer">Решать задания</a>' +
      '<a href="' + FIPI_URL + '" target="_blank" rel="noopener noreferrer">Банк ФИПИ</a>' +
      '</div></div>' +
      '<button type="button" class="task-toggle" data-toggle-task="' + number + '">' +
      (isDone ? "Вернуть в план" : "Отметить сделанным") + '</button></article>';
  }

  function renderTaskSection(title, tasks, subject, doneSet) {
    if (!tasks.length) return "";
    return '<section class="task-section"><h3 class="task-section-title">' +
      title + ' <span>' + tasks.length + '</span></h3><div class="task-cards">' +
      tasks.map(task => renderTaskCard(subject, task, doneSet.has(task[0]))).join("") +
      '</div></section>';
  }

  function renderDashboard() {
    const subject = subjects.find(item => item.id === activeSubjectId) || subjects[0];
    if (!subject) return;
    activeSubjectId = subject.id;
    const doneSet = new Set(completed[subject.id] || []);
    const doneCount = subject.tasks.filter(task => doneSet.has(task[0])).length;
    const remaining = subject.tasks.filter(task => !doneSet.has(task[0]));
    const doneTasks = subject.tasks.filter(task => doneSet.has(task[0]));
    setText("selectedSubjectTitle", subject.name);
    setText("subjectProgressText", doneCount + " из " + subject.tasksCount + " заданий выполнено");
    $("resourceBar").innerHTML = resourceLinks(subject);

    let taskHtml = "";
    if (activeFilter === "all" || activeFilter === "todo") {
      taskHtml += renderTaskSection("Не сделано", remaining, subject, doneSet);
    }
    if (activeFilter === "all" || activeFilter === "done") {
      taskHtml += renderTaskSection("Сделано", doneTasks, subject, doneSet);
    }
    if (!taskHtml) taskHtml = '<div class="empty-tasks">В этой категории пока нет заданий.</div>';
    $("taskList").innerHTML = taskHtml;

    document.querySelectorAll("[data-filter]").forEach(button => {
      button.classList.toggle("active", button.dataset.filter === activeFilter);
    });
    renderNavigation();
    renderOverallProgress();
  }

  function openDashboard() {
    $("startScreen").hidden = true;
    $("dashboard").hidden = false;
    renderDashboard();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderRoadmap() {
    if (!allInputsValid()) {
      const firstInvalid = document.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const solvedNow = {};
    for (const subject of subjects) solvedNow[subject.id] = readSubjectInput(subject).numbers;
    solved = solvedNow;
    completed = {};
    for (const subject of subjects) completed[subject.id] = [...solvedNow[subject.id]];
    save();
    saveDraft();
    saveProgress();
    openDashboard();
  }

  function applyTheme(theme) {
    const selected = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = selected;
    const dark = selected === "dark";
    $("themeToggle").textContent = dark ? "Белая тема" : "Чёрная тема";
    $("themeToggle").setAttribute("aria-label", dark ? "Включить белую тему" : "Включить чёрную тему");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#111111" : "#ffffff";
    try { localStorage.setItem(THEME_KEY, selected); } catch (error) { /* Theme still works for this page. */ }
  }

  function bindEvents() {
    for (const subject of subjects) {
      $(subject.id + "Input").addEventListener("input", () => {
        updateSummary();
        saveDraft();
      });
    }

    $("buildRoadmap").addEventListener("click", renderRoadmap);
    $("editAnswers").addEventListener("click", () => {
      $("dashboard").hidden = true;
      $("startScreen").hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
      $("informaticsInput").focus();
    });
    $("themeToggle").addEventListener("click", () => {
      applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });
    $("subjectNavigation").addEventListener("click", event => {
      const button = event.target.closest("[data-subject-id]");
      if (!button) return;
      activeSubjectId = button.dataset.subjectId;
      activeFilter = "all";
      renderDashboard();
    });
    $("taskFilters").addEventListener("click", event => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;
      activeFilter = button.dataset.filter;
      renderDashboard();
    });
    $("taskList").addEventListener("click", event => {
      const button = event.target.closest("[data-toggle-task]");
      if (!button) return;
      const number = Number(button.dataset.toggleTask);
      const list = completed[activeSubjectId] || [];
      completed[activeSubjectId] = list.includes(number)
        ? list.filter(item => item !== number)
        : [...list, number].sort((a, b) => a - b);
      saveProgress();
      renderDashboard();
    });
  }

  async function init() {
    try {
      const response = await fetch("/js/ege-tasks-2027.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Не удалось загрузить список заданий (HTTP " + response.status + ").");
      const payload = await response.json();
      if (!payload || !Array.isArray(payload.subjects)) throw new Error("Файл заданий имеет неверный формат.");
      subjects = payload.subjects;
      const expected = { informatics: 27, russian: 27, math: 19 };
      for (const [id, count] of Object.entries(expected)) {
        const subject = subjects.find(item => item.id === id);
        if (!subject || subject.tasks.length !== count) throw new Error("Неверное количество заданий: " + id);
        if (subject.tasks.some(task => !task[3])) throw new Error("Не заполнен пример для задания: " + id);
      }
      loadSaved();
      loadDraft();
      loadProgress();
      bindEvents();
      updateSummary();
      let theme = "light";
      try { theme = localStorage.getItem(THEME_KEY) || "light"; } catch (error) { /* Use default theme. */ }
      applyTheme(theme);
      $("buildRoadmap").disabled = false;
      if (hasSavedPlan) openDashboard();
    } catch (error) {
      console.error("Не удалось запустить Roadmap ЕГЭ:", error);
      $("buildRoadmap").disabled = true;
      $("buildRoadmap").textContent = "Ошибка загрузки заданий";
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();