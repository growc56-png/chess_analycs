(() => {
  const STORAGE_KEY = "roadmap-ege.diagnostic.v2";
  const THEME_KEY = "roadmap-ege.theme.v1";
  let subjects = [];
  let solved = {};
  const $ = id => document.getElementById(id);
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[char]));

  function parseNumbers(raw, max) {
    const value = String(raw || "").trim();
    if (!value) return { numbers: [], errors: [] };
    const tokens = value.split(/[,;\\s]+/).filter(Boolean);
    const numbers = new Set();
    const errors = [];
    for (const token of tokens) {
      const match = /^(\\d+)(?:-(\\d+))?$/.exec(token);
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
        version: 2,
        solved,
        savedAt: new Date().toISOString()
      }));
    } catch (error) {
      console.warn("Не удалось сохранить номера заданий:", error);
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

  function loadSaved() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (saved && saved.version === 2 && saved.solved && typeof saved.solved === "object") solved = saved.solved;
    } catch (error) {
      console.warn("Не удалось загрузить сохранённые номера:", error);
      solved = {};
    }
  }

  function loadDraft() {
    try {
      const draft = JSON.parse(localStorage.getItem(STORAGE_KEY + ".draft") || "{}");
      for (const subject of subjects) {
        const input = $(subject.id + "Input");
        input.value = typeof draft[subject.id] === "string" ? draft[subject.id] :
          Array.isArray(solved[subject.id]) ? solved[subject.id].join(", ") : "";
      }
    } catch (error) {
      console.warn("Не удалось загрузить черновик:", error);
    }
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

  function renderRoadmap() {
    if (!allInputsValid()) {
      const firstInvalid = document.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const solvedNow = {};
    for (const subject of subjects) solvedNow[subject.id] = readSubjectInput(subject).numbers;
    solved = solvedNow;
    save();
    saveDraft();

    const totalTasks = subjects.reduce((sum, subject) => sum + subject.tasksCount, 0);
    const totalSolved = subjects.reduce((sum, subject) => sum + solved[subject.id].length, 0);
    setText("resultSummary", "Ты отметил " + totalSolved + " из " + totalTasks + " заданий как освоенные. Оставшиеся " + (totalTasks-totalSolved) + " заданий войдут в маршрут.");

    $("resultSubjects").innerHTML = subjects.map(subject => {
      const known = new Set(solved[subject.id]);
      const remaining = subject.tasks.filter(task => !known.has(task[0]));
      const groups = [
        { title:"Базовые", tasks:remaining.filter(task => task[2] === "B") },
        { title:"Повышенные", tasks:remaining.filter(task => task[2] === "P") },
        { title:"Высокие", tasks:remaining.filter(task => task[2] === "V") }
      ].filter(group => group.tasks.length);
      const groupHtml = groups.length ? groups.map(group =>
        '<div class="difficulty-line"><span>' + group.title + '</span><strong>' +
        group.tasks.map(task => task[0]).join(", ") + '</strong></div>'
      ).join("") : '<p class="all-done">Все задания этого предмета отмечены как освоенные.</p>';

      return '<article class="result-subject"><div class="result-subject-head"><h3>' +
        escapeHtml(subject.name) + '</h3><span>' + known.size + ' / ' + subject.tasksCount + '</span></div>' +
        '<div class="result-columns"><div class="known-line"><span>Уже умеешь</span><strong>' +
        (known.size ? [...known].join(", ") : "Пока нет отмеченных") +
        '</strong></div><div class="remaining-block"><span class="remaining-label">ДОБАВЛЕНО В ROADMAP</span>' +
        groupHtml + '</div></div></article>';
    }).join("");

    $("roadmapResult").hidden = false;
    $("roadmapResult").scrollIntoView({ behavior:"smooth", block:"start" });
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
      $("roadmapResult").hidden = true;
      $("informaticsInput").focus();
      window.scrollTo({ top:0, behavior:"smooth" });
    });
    $("themeToggle").addEventListener("click", () => {
      applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });
  }

  async function init() {
    try {
      const response = await fetch("/js/ege-tasks-2027.json", { cache:"no-store" });
      if (!response.ok) throw new Error("Не удалось загрузить список заданий (HTTP " + response.status + ").");
      const payload = await response.json();
      if (!payload || !Array.isArray(payload.subjects)) throw new Error("Файл заданий имеет неверный формат.");
      subjects = payload.subjects;
      const expected = { informatics:27, russian:27, math:19 };
      for (const [id, count] of Object.entries(expected)) {
        const subject = subjects.find(item => item.id === id);
        if (!subject || subject.tasks.length !== count) throw new Error("Неверное количество заданий: " + id);
      }
      loadSaved();
      loadDraft();
      bindEvents();
      updateSummary();
      let theme = "light";
      try { theme = localStorage.getItem(THEME_KEY) || "light"; } catch (error) { /* Use default theme. */ }
      applyTheme(theme);
      $("buildRoadmap").disabled = false;
    } catch (error) {
      console.error("Не удалось запустить Roadmap ЕГЭ:", error);
      $("buildRoadmap").disabled = true;
      $("buildRoadmap").textContent = "Ошибка загрузки заданий";
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
