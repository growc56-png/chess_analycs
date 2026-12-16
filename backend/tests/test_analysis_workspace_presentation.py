"""Regression tests for the analysis sidebar layout and per-move evaluations."""
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
FRONT_HTML = ROOT / "front" / "html" / "index.html"
FRONT_JS = ROOT / "front" / "js" / "index.js"
FRONT_CSS = ROOT / "front" / "css" / "analysis-workspace.css"


class AnalysisWorkspacePresentationTests(unittest.TestCase):
    def test_progress_bar_is_under_stockfish_in_the_analysis_sidebar(self):
        html = FRONT_HTML.read_text(encoding="utf-8")
        analysis_panel_start = html.index('id="analysisPanelContent"')
        games_panel_start = html.index('id="myGamesPanel"')
        panel = html[analysis_panel_start:games_panel_start]
        engine = panel.index('class="analysis-engine-card"')
        progress = panel.index('id="analysisJobProgress"')
        history = panel.index('class="move-list-container analysis-move-history"')
        self.assertLess(engine, progress)
        self.assertLess(progress, history)

    def test_move_table_shows_evaluation_after_each_move(self):
        source = FRONT_JS.read_text(encoding="utf-8")
        self.assertIn("formatMoveEvaluation(move)", source)
        self.assertIn("class=\"move-eval ' + evaluationClass", source)
        self.assertIn("eval_after_white", source)
        self.assertIn("Ты", source)
        self.assertIn("Противник", source)

    def test_progress_shows_percent_and_estimated_remaining_time(self):
        source = FRONT_JS.read_text(encoding="utf-8")
        self.assertIn("fill.style.width = percent + '%'", source)
        self.assertIn("'Осталось примерно ' + formatAnalysisDuration(eta)", source)
        css = FRONT_CSS.read_text(encoding="utf-8")
        self.assertIn(".analysis-job-progress-track", css)


if __name__ == "__main__":
    unittest.main()
