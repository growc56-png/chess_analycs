"""Regression tests for downloaded move-grade icons and final move counts."""
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
INDEX_JS = ROOT / "front" / "js" / "index.js"
INDEX_HTML = ROOT / "front" / "html" / "index.html"
ICON_DIR = ROOT / "img" / "move-icons"

EXPECTED_ICONS = {
    "brilliant": "brilliant.svg",
    "great": "great.svg",
    "best": "best.svg",
    "excellent": "excellent.svg",
    "good": "good.svg",
    "inaccuracy": "inaccuracy.svg",
    "mistake": "mistake.svg",
    "miss": "miss.svg",
    "blunder": "blunder.svg",
    "book": "book.svg",
    "forced": "forced.svg",
}


class BrilliantIconConsistencyTests(unittest.TestCase):
    def test_every_move_class_has_a_local_downloaded_svg(self):
        source = INDEX_JS.read_text(encoding="utf-8")
        for classification, filename in EXPECTED_ICONS.items():
            self.assertIn("key: '" + classification + "'", source)
            self.assertIn("iconFile: '" + filename + "'", source)
            asset = ICON_DIR / filename
            self.assertTrue(asset.is_file(), f"Missing move icon: {asset}")
            self.assertIn("<svg", asset.read_text(encoding="utf-8"))

        self.assertIn("const MOVE_ICON_ROOT = '/img/move-icons/';", source)

    def test_board_table_variations_and_summary_share_the_svg_helper(self):
        source = INDEX_JS.read_text(encoding="utf-8")
        checks = [
            ("function drawBoardBadge", "function renderEvalAdvantageDots"),
            ("function renderAnalysisSummary", "function updateAnalysisProgress"),
            ("function renderAnalysisVariationMoves", "function updateAnalysisVariationUIStateOnly"),
            ("function renderMoveTable", "function getAnalysisTrainingOpportunities"),
        ]
        for start_marker, end_marker in checks:
            start = source.index(start_marker)
            end = source.index(end_marker, start)
            self.assertIn("getMoveClassIconHTML", source[start:end])

    def test_final_summary_counts_each_class_separately_for_white_and_black(self):
        source = INDEX_JS.read_text(encoding="utf-8")
        html = INDEX_HTML.read_text(encoding="utf-8")
        start = source.index("function renderAnalysisSummary")
        end = source.index("function updateAnalysisProgress", start)
        summary = source[start:end]

        self.assertIn("statsSection.hidden = analysisMoves.length === 0", summary)
        self.assertIn("new Map(ANALYSIS_CLASS_ROWS.map(row => [row.key, 0]))", summary)
        self.assertIn("updatePlayerCard(whiteMoves, 'white')", summary)
        self.assertIn("updatePlayerCard(blackMoves, 'black')", summary)
        self.assertIn('id="whiteMoveBars"', html)
        self.assertIn('id="blackMoveBars"', html)
        self.assertIn('id="whitePlayerMoveTotal"', html)
        self.assertIn('id="blackPlayerMoveTotal"', html)


if __name__ == "__main__":
    unittest.main()
