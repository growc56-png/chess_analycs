"""Regression tests for the same-origin Chess.com API proxy."""
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
FRONT_JS = ROOT / "front" / "js" / "index.js"


class ChessComFrontendProxyTests(unittest.TestCase):
    def test_chesscom_game_loading_uses_the_local_backend(self):
        source = FRONT_JS.read_text(encoding="utf-8")
        self.assertIn("fetchChessComGamesFromServer", source)
        self.assertIn("'/api/chesscom/'", source)
        self.assertIn("cache: 'no-store'", source)
        self.assertNotIn("https://api.chess.com/pub/player/", source)

    def test_latest_game_and_game_list_share_the_same_proxy(self):
        source = FRONT_JS.read_text(encoding="utf-8")
        list_handler = source.index("document.getElementById('loadGamesBtn').onclick")
        latest_handler = source.index("document.getElementById('analyzeLatestBtn').onclick")
        start_analysis = source.index("function startAnalysis(gameData)")
        self.assertIn("fetchChessComGamesFromServer(username, 20)", source[list_handler:latest_handler])
        self.assertIn("fetchChessComGamesFromServer(username, 1)", source[latest_handler:start_analysis])


if __name__ == "__main__":
    unittest.main()
