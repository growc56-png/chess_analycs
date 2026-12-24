(() => {
  const STORAGE_KEY = "roadmap-ege.weekly-plan.v1";
  const days = [
    {
      id: "mon", short: "ПН", name: "Понедельник", focus: "Профильная математика",
      subjectId: "math", subjectLabel: "Профмат",
      description: "Начни с темы, в которой чаще всего ошибаешься.",
      tasks: [
        { id: "theory", title: "Разобрать теорию по одной слабой теме или номеру", minutes: 30 },
        { id: "practice", title: "Решить 3–5 задач и разобрать каждую ошибку", minutes: 30 }
      ]
    },
    {
      id: "tue", short: "ВТ", name: "Вторник", focus: "Информатика",
      subjectId: "informatics", subjectLabel: "Информатика",
      description: "Практика на Python: не просто прочитай решение, а напиши код самостоятельно.",
      tasks: [
        { id: "code", title: "Решить одну задачу ЕГЭ на Python по текущей теме", minutes: 40 },
        { id: "test", title: "Проверить код на разных данных и записать ошибки", minutes: 20 }
      ]
    },
    {
      id: "wed", short: "СР", name: "Среда", focus: "Русский язык",
      subjectId: "russian", subjectLabel: "Русский",
      description: "Одна тема за раз: правило, примеры и самостоятельная практика.",
      tasks: [
        { id: "rule", title: "Повторить одно правило и разобрать примеры", minutes: 30 },
        { id: "words", title: "Решить задания по теме и повторить трудные слова", minutes: 30 }
      ]
    },
    {
      id: "thu", short: "ЧТ", name: "Четверг", focus: "Профильная математика",
      subjectId: "math", subjectLabel: "Профмат",
      description: "Второй день математики — закрепи материал на задачах другого типа.",
      tasks: [
        { id: "second-topic", title: "Разобрать ещё один тип задач: уравнения, геометрия, производная и т. д.", minutes: 35 },
        { id: "solutions", title: "Решить задачи без подсказок и проверить ход решения", minutes: 25 }
      ]
    },
    {
      id: "fri", short: "ПТ", name: "Пятница", focus: "Информатика",
      subjectId: "informatics", subjectLabel: "Информатика",
      description: "Закрепи программирование и алгоритмы на самостоятельном решении.",
      tasks: [
        { id: "algorithm", title: "Порешать одну тему: алгоритмы, таблицы, графы или программирование", minutes: 40 },
        { id: "independent", title: "Решить задачу самостоятельно и разобрать ошибки", minutes: 20 }
      ]
    },
    {
      id: "sat", short: "СБ", name: "Суббота", focus: "Русский язык",
      subjectId: "russian", subjectLabel: "Русский",
      description: "Чередуй орфографию, пунктуацию и работу с текстом.",
      tasks: [
        { id: "text", title: "Повторить пунктуацию, орфографию или анализ текста", minutes: 35 },
        { id: "mini-test", title: "Решить мини-подборку из 5 заданий и проверить ответы", minutes: 25 }
      ]
    },
    {
      id: "sun", short: "ВС", name: "Воскресенье", focus: "Повторение недели",
      subjectId: null, subjectLabel: "Все предметы",
      description: "Новых тем сегодня не добавляем. Повтори материал и найди, что нужно подтянуть.",
      tasks: [
        { id: "math-review", title: "Повторить ошибки и формулы по профмату", minutes: 15 },
        { id: "informatics-review", title: "Повторить один алгоритм или задачу по информатике", minutes: 15 },
        { id: "russian-review", title: "Повторить правила и трудные слова по русскому", minutes: 15 },
        { id: "next-week", title: "Записать темы, которые нужно повторить на следующей неделе", minutes: 5 }
      ]
    }
  ];

  const $ = id => document.getElementById(id);
  let selectedDayId = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date().getDay()];
  let weekState = { weekKey: "", completed: {} };

  function mondayOf(date) {
    const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return monday;
  }

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function weekLabel() {
    const start = mondayOf(new Date());
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    const startMonth = start.toLocaleDateString("ru-RU", { month: "long" });
    const endMonth = end.toLocaleDateString("ru-RU", { month: "long" });
    if (start.getMonth() === end.getMonth()) {
      return start.getDate() + "–" + end.getDate() + " " + endMonth + " " + end.getFullYear();
    }
    return start.getDate() + " " + startMonth + " — " + end.getDate() + " " + endMonth + " " + end.getFullYear();
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  function loadState() {
    const currentWeek = dateKey(mondayOf(new Date()));
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && saved.weekKey === currentWeek && saved.completed && typeof saved.completed === "object") {
        weekState = saved;
      } else {
        weekState = { weekKey: currentWeek, completed: {} };
      }
    } catch (error) {
      weekState = { weekKey: currentWeek, completed: {} };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(weekState));
    } catch (error) {
      console.warn("Не удалось сохранить расписание:", error);
    }
  }

  function completedFor(day) {
    const stored = Array.isArray(weekState.completed[day.id]) ? weekState.completed[day.id] : [];
    return stored.filter(id => day.tasks.some(task => task.id === id));
  }

  function totalProgress() {
    let total = 0;
    let done = 0;
    for (const day of days) {
      total += day.tasks.length;
      done += completedFor(day).length;
    }
    return { done, total };
  }

  function renderNavigation() {
    const nav = $("weekDayNavigation");
    nav.innerHTML = days.map(day => {
      const done = completedFor(day).length;
      const active = day.id === selectedDayId;
      return '<button type="button" class="week-day-button' + (active ? ' active' : '') +
        '" data-week-day="' + day.id + '" aria-pressed="' + String(active) + '">' +
        '<span class="week-day-short">' + day.short + '</span>' +
        '<span class="week-day-name">' + day.name + '</span>' +
        '<span class="week-day-focus">' + day.subjectLabel + '</span>' +
        '<span class="week-day-count">' + done + '/' + day.tasks.length + '</span>' +
        '</button>';
    }).join("");
  }

  function renderDay() {
    const day = days.find(item => item.id === selectedDayId) || days[0];
    const doneIds = new Set(completedFor(day));
    const doneCount = doneIds.size;
    const minutes = day.tasks.reduce((sum, task) => sum + task.minutes, 0);
    const progress = day.tasks.length ? Math.round(doneCount / day.tasks.length * 100) : 0;
    const taskHtml = day.tasks.map(task => {
      const checked = doneIds.has(task.id);
      return '<label class="week-task' + (checked ? ' is-done' : '') + '">' +
        '<input type="checkbox" data-week-task="' + escapeHtml(task.id) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="week-task-copy"><strong>' + escapeHtml(task.title) + '</strong>' +
        '<small>' + task.minutes + ' минут</small></span>' +
        '</label>';
    }).join("");

    const linkHtml = day.subjectId
      ? '<button type="button" class="week-open-subject" data-open-subject="' + day.subjectId + '">' +
        'Перейти к заданиям: ' + escapeHtml(day.subjectLabel) + ' <span aria-hidden="true">→</span></button>'
      : '<span class="week-review-note">Сегодня без новой темы — только повторение.</span>';

    $("weekDayContent").innerHTML =
      '<article class="week-detail-card">' +
        '<div class="week-detail-heading">' +
          '<div><p class="week-detail-kicker">' + day.name.toUpperCase() + ' · ПЛАН НА ДЕНЬ</p>' +
          '<h3>' + escapeHtml(day.focus) + '</h3>' +
          '<p class="week-detail-description">' + escapeHtml(day.description) + '</p></div>' +
          '<div class="week-day-progress"><strong>' + doneCount + '/' + day.tasks.length + '</strong><span>выполнено</span></div>' +
        '</div>' +
        '<div class="week-day-progress-track"><span style="width:' + progress + '%"></span></div>' +
        '<div class="week-task-list">' + taskHtml + '</div>' +
        '<div class="week-detail-footer"><span>Плановое время: ' + minutes + ' минут</span>' + linkHtml + '</div>' +
      '</article>';

    renderNavigation();
    const overall = totalProgress();
    $("weekTotalProgress").textContent = overall.done + " из " + overall.total;
    $("weekTotalProgressBar").style.width = (overall.total ? overall.done / overall.total * 100 : 0) + "%";
    $("weekDateRange").textContent = weekLabel();
  }

  function bindEvents() {
    $("weekDayNavigation").addEventListener("click", event => {
      const button = event.target.closest("[data-week-day]");
      if (!button) return;
      selectedDayId = button.dataset.weekDay;
      renderDay();
    });

    $("weekDayContent").addEventListener("change", event => {
      const checkbox = event.target.closest("[data-week-task]");
      if (!checkbox) return;
      const day = days.find(item => item.id === selectedDayId);
      if (!day) return;
      const taskId = checkbox.dataset.weekTask;
      const current = completedFor(day);
      weekState.completed[day.id] = checkbox.checked
        ? [...new Set([...current, taskId])]
        : current.filter(id => id !== taskId);
      saveState();
      renderDay();
    });

    $("weekDayContent").addEventListener("click", event => {
      const button = event.target.closest("[data-open-subject]");
      if (!button) return;
      const subjectButton = document.querySelector('#subjectNavigation [data-subject-id="' + button.dataset.openSubject + '"]');
      if (subjectButton) {
        subjectButton.click();
        const taskList = $("taskList");
        if (taskList) taskList.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  function init() {
    if (!$("weekDayNavigation") || !$("weekDayContent")) return;
    loadState();
    bindEvents();
    renderDay();
  }

  document.addEventListener("DOMContentLoaded", init);
})();