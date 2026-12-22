"""Regression tests for the simplified Roadmap ЕГЭ input flow."""
import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
DATA_FILE = ROOT / "front" / "js" / "ege-tasks-2027.json"
HTML_FILE = ROOT / "front" / "html" / "index.html"
JS_FILE = ROOT / "front" / "js" / "roadmap.js"
CSS_FILE = ROOT / "front" / "css" / "roadmap.css"


class EgeRoadmapDiagnosticTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        cls.subjects = {subject["id"]: subject for subject in cls.data["subjects"]}

    def test_official_subject_task_counts(self):
        self.assertEqual(len(self.subjects["informatics"]["tasks"]), 27)
        self.assertEqual(len(self.subjects["russian"]["tasks"]), 27)
        self.assertEqual(len(self.subjects["math"]["tasks"]), 19)
        self.assertEqual(sum(len(s["tasks"]) for s in self.subjects.values()), 73)

    def test_official_difficulty_counts_match_fipi_2027(self):
        expected = {
            "informatics": {"B": 11, "P": 11, "V": 5},
            "russian": {"B": 24, "P": 3, "V": 0},
            "math": {"B": 7, "P": 10, "V": 2},
        }
        for subject_id, levels in expected.items():
            tasks = self.subjects[subject_id]["tasks"]
            actual = {level: sum(1 for task in tasks if task[2] == level) for level in ("B", "P", "V")}
            self.assertEqual(actual, levels, subject_id)

    def test_known_2027_task_positions(self):
        info = self.subjects["informatics"]["tasks"]
        self.assertIn("текстового процессора", info[9][1].lower())
        self.assertIn("маска подсети", info[12][1].lower())
        self.assertIn("символьной", info[23][1].lower())
        self.assertIn("сортировки", info[25][1].lower())

    def test_homepage_has_only_three_number_inputs(self):
        html = HTML_FILE.read_text(encoding="utf-8")
        for input_id in ("informaticsInput", "russianInput", "mathInput"):
            self.assertIn('id="' + input_id + '"', html)
        self.assertEqual(html.count('class="task-input"'), 3)
        self.assertIn('id="themeToggle"', html)
        self.assertNotIn("data-answer-id", html)

    def test_simple_input_and_theme_switch_are_wired(self):
        source = JS_FILE.read_text(encoding="utf-8")
        self.assertIn("function parseNumbers(raw, max)", source)
        self.assertIn(r"value.split(/[,;\\s]+/)", source)
        self.assertIn(r"/^(\\d+)(?:-(\\d+))?$/", source)
        self.assertIn("localStorage.setItem(STORAGE_KEY", source)
        self.assertIn("localStorage.setItem(THEME_KEY", source)
        self.assertIn("document.documentElement.dataset.theme = selected", source)
        self.assertIn('task[2] === "B"', source)
        self.assertIn('task[2] === "P"', source)
        self.assertIn('task[2] === "V"', source)
        self.assertNotIn("function renderTasks()", source)

    def test_styles_are_grayscale(self):
        css = CSS_FILE.read_text(encoding="utf-8")
        self.assertIn("--bg: #ffffff", css)
        self.assertIn("--bg: #111111", css)
        self.assertNotIn("#70a9ec", css.lower())


if __name__ == "__main__":
    unittest.main()
