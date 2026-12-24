(() => {
  const STORAGE_KEY = "roadmap-ege.weekly-plan.v1";
  const days = [
    {
      id: "mon", short: "ПН", name: "Понедельник", focus: "Профильная математика",
      subjectId: "math", subjectLabel: "Профмат",
      description: "100 минут удели профмату, затем коротко повтори информатику и запиши ошибки.",
      schedule: "100 минут профмат · 15 минут информатика · 5 минут разбор ошибок",
      tasks: [
        { id: "mon-main-theory", type: "Основной предмет · Профмат", title: "Разобрать теорию и примеры по одной слабой теме профмата", minutes: 50 },
        { id: "mon-main-practice", type: "Основной предмет · Профмат", title: "Решить 3–5 задач по этой теме самостоятельно", minutes: 50 },
        { id: "mon-mini-review", type: "Мини-повторение · Информатика", title: "Повторить один алгоритм или решить короткую задачу на Python", minutes: 15 },
        { id: "mon-errors", type: "Разбор ошибок", title: "Записать ошибки дня и правильный способ решения", minutes: 5 }
      ]
    },
    {
      id: "tue", short: "ВТ", name: "Вторник", focus: "Информатика",
      subjectId: "informatics", subjectLabel: "Информатика",
      description: "Основное время — информатика и самостоятельное программирование. В конце повтори русский.",
      schedule: "100 минут информатика · 15 минут русский · 5 минут разбор ошибок",
      tasks: [
        { id: "tue-main-theory", type: "Основной предмет · Информатика", title: "Разобрать тему: алгоритмы, системы счисления, таблицы или программирование", minutes: 50 },
        { id: "tue-main-practice", type: "Основной предмет · Информатика", title: "Решить задачу ЕГЭ на Python самостоятельно и проверить её на разных данных", minutes: 50 },
        { id: "tue-mini-review", type: "Мини-повторение · Русский", title: "Повторить одно правило и решить 2–3 коротких задания", minutes: 15 },
        { id: "tue-errors", type: "Разбор ошибок", title: "Записать ошибки дня и что нужно повторить", minutes: 5 }
      ]
    },
    {
      id: "wed", short: "СР", name: "Среда", focus: "Русский язык",
      subjectId: "russian", subjectLabel: "Русский",
      description: "Разбери одно правило русского языка и закрепи его практикой. В конце — профмат.",
      schedule: "100 минут русский · 15 минут профмат · 5 минут разбор ошибок",
      tasks: [
        { id: "wed-main-theory", type: "Основной предмет · Русский", title: "Разобрать одно правило орфографии, пунктуации или грамматики", minutes: 50 },
        { id: "wed-main-practice", type: "Основной предмет · Русский", title: "Решить подборку заданий по правилу и проверить каждое решение", minutes: 50 },
        { id: "wed-mini-review", type: "Мини-повторение · Профмат", title: "Повторить формулу и решить 1–2 задачи по уже изученной теме", minutes: 15 },
        { id: "wed-errors", type: "Разбор ошибок", title: "Записать ошибки дня и правило, которое их исправляет", minutes: 5 }
      ]
    },
    {
      id: "thu", short: "ЧТ", name: "Четверг", focus: "Профильная математика",
      subjectId: "math", subjectLabel: "Профмат",
      description: "Второй большой день профмата: возьми другой тип задач и решай без подсказок.",
      schedule: "100 минут профмат · 15 минут информатика · 5 минут разбор ошибок",
      tasks: [
        { id: "thu-main-topic", type: "Основной предмет · Профмат", title: "Разобрать второй тип задач: уравнения, геометрия, производная или вероятность", minutes: 50 },
        { id: "thu-main-practice", type: "Основной предмет · Профмат", title: "Решить задачи без подсказок и проверить полное оформление", minutes: 50 },
        { id: "thu-mini-review", type: "Мини-повторение · Информатика", title: "Повторить алгоритм или решить одну небольшую задачу на Python", minutes: 15 },
        { id: "thu-errors", type: "Разбор ошибок", title: "Записать ошибки дня и способ не повторить их", minutes: 5 }
      ]
    },
    {
      id: "fri", short: "ПТ", name: "Пятница", focus: "Информатика",
      subjectId: "informatics", subjectLabel: "Информатика",
      description: "Закрепи программирование и алгоритмы, а затем удели немного времени русскому.",
      schedule: "100 минут информатика · 15 минут русский · 5 минут разбор ошибок",
      tasks: [
        { id: "fri-main-topic", type: "Основной предмет · Информатика", title: "Разобрать сложную тему или разобрать чужое решение по шагам", minutes: 50 },
        { id: "fri-main-practice", type: "Основной предмет · Информатика", title: "Решить задачу самостоятельно, протестировать код и объяснить алгоритм", minutes: 50 },
        { id: "fri-mini-review", type: "Мини-повторение · Русский", title: "Повторить трудные слова или одно правило и решить 2–3 задания", minutes: 15 },
        { id: "fri-errors", type: "Разбор ошибок", title: "Записать ошибки дня и вопросы, которые остались", minutes: 5 }
      ]
    },
    {
      id: "sat", short: "СБ", name: "Суббота", focus: "Русский язык",
      subjectId: "russian", subjectLabel: "Русский",
      description: "Закрепи русский на практике и не забудь коротко повторить профмат.",
      schedule: "100 минут русский · 15 минут профмат · 5 минут разбор ошибок",
      tasks: [
        { id: "sat-main-topic", type: "Основной предмет · Русский", title: "Разобрать тему: орфография, пунктуация, нормы или анализ текста", minutes: 50 },
        { id: "sat-main-practice", type: "Основной предмет · Русский", title: "Решить мини-вариант по выбранным темам и проверить ответы", minutes: 50 },
        { id: "sat-mini-review", type: "Мини-повторение · Профмат", title: "Повторить формулы и решить 1–2 короткие задачи", minutes: 15 },
        { id: "sat-errors", type: "Разбор ошибок", title: "Записать ошибки недели по русскому и правило для повторения", minutes: 5 }
      ]
    },
    {
      id: "sun", short: "ВС", name: "Воскресенье", focus: "Повторение недели",
      subjectId: null, subjectLabel: "Все предметы",
      description: "Новых тем не добавляем. Спокойно повтори все три предмета и выбери слабые места на следующую неделю.",
      schedule: "15 минут профмат · 15 минут информатика · 15 минут русский · 5 минут планирование",
      tasks: [
        { id: "math-review", type: "Повторение · Профмат", title: "Повторить формулы и ошибки по профмату", minutes: 15 },
        { id: "informatics-review", type: "Повторение · Информатика", title: "Повторить один алгоритм или задачу по информатике", minutes: 15 },
        { id: "russian-review", type: "Повторение · Русский", title: "Повторить правила и трудные слова по русскому", minutes: 15 },
        { id: "next-week", type: "Планирование", title: "Выбрать слабые темы, которые нужно разобрать на следующей неделе", minutes: 5 }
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
        '<span class="week-task-copy"><span class="week-task-type">' + escapeHtml(task.type || "Задача") + '</span>' +
        '<strong>' + escapeHtml(task.title) + '</strong>' +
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
          '<p class="week-detail-description">' + escapeHtml(day.description) + '</p>' +
          '<p class="week-detail-routine">' + escapeHtml(day.schedule) + '</p></div>' +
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