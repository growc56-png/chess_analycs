/* Rebuilt analysis workspace navigation. Keeps the existing analysis engine untouched. */
(() => {
  function initialiseAnalysisWorkspace() {
    const buttons = Array.from(document.querySelectorAll('[data-analysis-panel]'));
    const analysisPanel = document.getElementById('analysisPanelContent');
    const gamesPanel = document.getElementById('myGamesPanel');

    if (!buttons.length || !analysisPanel || !gamesPanel) return;

    function activatePanel(name) {
      const showGames = name === 'games';
      analysisPanel.hidden = showGames;
      gamesPanel.hidden = !showGames;

      buttons.forEach(button => {
        const active = button.dataset.analysisPanel === name;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-selected', active ? 'true' : 'false');
        button.tabIndex = active ? 0 : -1;
      });

      if (!showGames && window.analysisBoard && typeof window.analysisBoard.resize === 'function') {
        requestAnimationFrame(() => window.analysisBoard.resize());
      }
    }

    buttons.forEach(button => {
      button.addEventListener('click', () => activatePanel(button.dataset.analysisPanel));
    });

    // Selecting a concrete game switches back to the analysis view after the
    // existing game-selection handler has consumed the click.
    ['chesscomGamesList', 'lichessGamesList', 'analysisPgnGamesList'].forEach(id => {
      const list = document.getElementById(id);
      if (!list) return;
      list.addEventListener('click', event => {
        const item = event.target.closest('button, a, [role="button"], [data-game-index]');
        if (!item) return;
        window.setTimeout(() => activatePanel('analysis'), 0);
      }, true);
    });

    // "Latest game" buttons launch analysis immediately.
    ['analyzeLatestBtn', 'analyzeLichessLatestBtn'].forEach(id => {
      const button = document.getElementById(id);
      if (!button) return;
      button.addEventListener('click', () => {
        window.setTimeout(() => activatePanel('analysis'), 0);
      }, true);
    });

    activatePanel('analysis');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialiseAnalysisWorkspace, { once: true });
  } else {
    initialiseAnalysisWorkspace();
  }
})();
