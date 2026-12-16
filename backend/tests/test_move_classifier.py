"""Regression tests for move-quality and sacrifice classification.

Run from the backend directory:
    python -m unittest discover -s tests
"""

import unittest

import chess

from services.move_classifier import (
    classify_move,
    get_sacrifice_details,
    is_true_sacrifice,
)
from services.game_analyzer import (
    _classify_game_phase,
    _parse_time_control,
    _forced_mate_in_for,
    get_tactical_motifs,
)
from services.stockfish import (
    calc_expected_points,
    get_position_analysis,
    format_multipv_infos,
    accuracy_from_centipawn_loss,
)


class SacrificeDetectionTests(unittest.TestCase):
    def test_quiet_rook_offer_with_legal_pawn_capture_is_a_sacrifice(self):
        board = chess.Board("7k/8/8/1p6/8/8/8/R6K w - - 0 1")
        move = board.parse_san("Ra4")

        details = get_sacrifice_details(board, move)

        self.assertIsNotNone(details)
        self.assertEqual(details["piece"], "rook")
        self.assertEqual(details["recapture_san"], "bxa4")
        self.assertEqual(details["material_difference"], 5)
        self.assertTrue(is_true_sacrifice(board, move))

    def test_checking_queen_offer_is_detected_without_immediate_legal_capture(self):
        board = chess.Board("4k3/4r3/2PQ4/8/8/8/8/4R2K w - - 0 1")
        move = board.parse_san("Qd7+")

        details = get_sacrifice_details(board, move)

        self.assertIsNotNone(details)
        self.assertEqual(details["piece"], "queen")
        self.assertEqual(details["capture_uci"], [])

    def test_offer_captured_by_more_valuable_piece_is_still_checked(self):
        board = chess.Board("7k/8/8/8/7q/5N2/8/K7 w - - 0 1")
        move = board.parse_san("Ng5")
        details = get_sacrifice_details(board, move)

        self.assertIsNotNone(details)
        self.assertIn("Qxg5", [reply["san"] for reply in details["capture_replies"]])
        self.assertEqual(details["cheaper_capture_uci"], [])

    def test_king_protected_check_interposition_is_not_a_sacrifice(self):
        board = chess.Board(
            "r1b1kbnr/pp1n2pp/3qQp2/3p3b/3P3P/3B1P1N/PPPN2P1/R1B2K1R b - - 0 11"
        )
        move = board.parse_san("Ne7")

        self.assertIsNone(get_sacrifice_details(board, move))
        self.assertFalse(is_true_sacrifice(board, move))

    def test_capture_followed_by_recapture_is_not_a_sacrifice(self):
        board = chess.Board("7k/8/8/8/pr6/8/8/R6K w - - 0 1")
        move = board.parse_san("Rxa4")

        self.assertIsNone(get_sacrifice_details(board, move))
        self.assertFalse(is_true_sacrifice(board, move))

    def test_taking_a_pawn_with_every_non_king_piece_is_not_a_sacrifice(self):
        # The black rook on a8 attacks a7 after the white piece captures
        # the pawn there. None of these ordinary pawn captures is a sacrifice.
        cases = (
            ("bishop", "r6k/p7/1B6/8/8/8/8/7K w - - 0 1", "Bxa7"),
            ("knight", "r6k/p7/8/1N6/8/8/8/7K w - - 0 1", "Nxa7"),
            ("rook", "r6k/p7/8/8/8/8/8/R6K w - - 0 1", "Rxa7"),
            ("queen", "r6k/p7/1Q6/8/8/8/8/7K w - - 0 1", "Qxa7"),
            ("pawn", "r6k/p7/1P6/8/8/8/8/7K w - - 0 1", "bxa7"),
        )

        for piece_name, fen, san in cases:
            with self.subTest(piece=piece_name):
                board = chess.Board(fen)
                move = board.parse_san(san)
                self.assertIsNone(get_sacrifice_details(board, move))
                self.assertFalse(is_true_sacrifice(board, move))

    def test_pawn_move_is_not_a_brilliant_material_sacrifice(self):
        board = chess.Board("7k/8/8/1p6/8/8/P7/7K w - - 0 1")
        move = board.parse_san("a4")
        self.assertIsNone(get_sacrifice_details(board, move))


class MoveClassificationTests(unittest.TestCase):
    def test_brilliant_requires_a_confirmed_sacrifice_and_low_loss(self):
        self.assertEqual(
            classify_move(
                win_percent_loss=0.008,
                is_best=True,
                is_sacrifice=True,
                is_forced=False,
                prev_eval=0.0,
                curr_eval=0.0,
                second_best_gap=0.0,
            ),
            "brilliant",
        )

    def test_verified_sacrifice_that_forces_mate_remains_brilliant(self):
        self.assertEqual(
            classify_move(
                win_percent_loss=0.0,
                is_best=True,
                is_sacrifice=True,
                is_forced=False,
                prev_eval=0.0,
                curr_eval=100.0,
                second_best_gap=0.0,
                is_mate=True,
                mate_won=True,
            ),
            "brilliant",
        )

    def test_verified_mate_trap_is_brilliant_even_when_multipv_missed_the_move(self):
        self.assertEqual(
            classify_move(
                win_percent_loss=0.015,
                is_best=False,
                is_sacrifice=True,
                is_forced=False,
                prev_eval=0.0,
                curr_eval=0.0,
                second_best_gap=0.0,
                verified_mate_trap=True,
            ),
            "brilliant",
        )

    def test_mate_trap_does_not_override_a_large_objective_loss(self):
        self.assertEqual(
            classify_move(
                win_percent_loss=0.15,
                is_best=False,
                is_sacrifice=True,
                is_forced=False,
                prev_eval=0.0,
                curr_eval=-2.0,
                second_best_gap=0.0,
                verified_mate_trap=True,
            ),
            "mistake",
        )

    def test_an_ordinary_capture_cannot_become_brilliant_without_sacrifice_flag(self):
        result = classify_move(
            win_percent_loss=0.001,
            is_best=True,
            is_sacrifice=False,
            is_forced=False,
            prev_eval=0.0,
            curr_eval=0.0,
            second_best_gap=0.0,
        )
        self.assertEqual(result, "best")

    def test_missed_tactic_is_distinct_from_a_blunder(self):
        self.assertEqual(
            classify_move(
                win_percent_loss=0.06,
                is_best=False,
                is_sacrifice=False,
                is_forced=False,
                prev_eval=0.5,
                curr_eval=-0.5,
                second_best_gap=0.0,
                missed_tactic=True,
            ),
            "miss",
        )
        self.assertEqual(
            classify_move(
                win_percent_loss=0.25,
                is_best=False,
                is_sacrifice=False,
                is_forced=False,
                prev_eval=0.5,
                curr_eval=-2.0,
                second_best_gap=0.0,
                missed_tactic=True,
            ),
            "blunder",
        )

    def test_forced_move_is_not_penalized(self):
        self.assertEqual(
            classify_move(
                win_percent_loss=0.8,
                is_best=False,
                is_sacrifice=False,
                is_forced=True,
                prev_eval=0.0,
                curr_eval=-5.0,
                second_best_gap=0.0,
            ),
            "forced",
        )


class KnightForkDetectionTests(unittest.TestCase):
    def test_knight_check_forking_queen_is_a_winning_fork(self):
        board = chess.Board("3q3k/8/8/4N3/8/8/8/K7 w - - 0 1")
        move = board.parse_san("Nf7+")
        self.assertIn("fork", get_tactical_motifs(board, move))

    def test_knight_fork_is_rejected_when_bishop_can_capture_knight(self):
        board = chess.Board("3q3k/8/4b3/4N3/8/8/8/K7 w - - 0 1")
        move = board.parse_san("Nf7+")
        self.assertNotIn("fork", get_tactical_motifs(board, move))

    def test_rook_double_attack_is_not_labeled_as_knight_fork(self):
        board = chess.Board("k2q3r/8/8/4R3/8/8/8/K7 w - - 0 1")
        move = board.parse_san("Re8")
        self.assertNotIn("fork", get_tactical_motifs(board, move))


class AnalysisMetricTests(unittest.TestCase):
    def test_time_control_parses_increment(self):
        self.assertEqual(_parse_time_control("600+5"), (600.0, 5.0))
        self.assertEqual(_parse_time_control("300+0"), (300.0, 0.0))

    def test_time_control_parses_multi_stage_base(self):
        self.assertEqual(_parse_time_control("40/7200:3600"), (7200.0, 0.0))

    def test_time_control_missing_or_unusual_is_safe(self):
        self.assertEqual(_parse_time_control(""), (None, 0.0))
        self.assertEqual(_parse_time_control("unknown"), (None, 0.0))

    def test_accuracy_uses_centipawn_loss_and_is_monotonic(self):
        self.assertEqual(accuracy_from_centipawn_loss(0), 100.0)
        self.assertAlmostEqual(accuracy_from_centipawn_loss(50), 74.1, places=1)
        self.assertAlmostEqual(accuracy_from_centipawn_loss(100), 54.9, places=1)
        self.assertAlmostEqual(accuracy_from_centipawn_loss(200), 30.1, places=1)
        self.assertGreater(accuracy_from_centipawn_loss(50), accuracy_from_centipawn_loss(100))
        self.assertGreater(accuracy_from_centipawn_loss(100), accuracy_from_centipawn_loss(200))

    def test_expected_points_are_monotonic_and_symmetric(self):
        self.assertGreater(calc_expected_points(100), calc_expected_points(0))
        self.assertGreater(calc_expected_points(0), calc_expected_points(-100))
        self.assertAlmostEqual(
            calc_expected_points(100) + calc_expected_points(-100),
            1.0,
            places=8,
        )

    def test_phase_detection(self):
        self.assertEqual(_classify_game_phase(chess.Board()), "opening")
        kings_only = chess.Board("7k/8/8/8/8/8/8/K7 w - - 0 40")
        self.assertEqual(_classify_game_phase(kings_only), "endgame")

    def test_multipv_fallback_recovers_three_unique_lines(self):
        board = chess.Board()

        class FakeEngine:
            def __init__(self):
                self.calls = 0

            def analyse(self, position, limit, multipv=1, root_moves=None):
                self.calls += 1
                roots = list(root_moves) if root_moves is not None else list(position.legal_moves)
                infos = []
                for index, move in enumerate(roots):
                    score = chess.engine.PovScore(
                        chess.engine.Cp(200 - index * 25),
                        chess.WHITE,
                    )
                    infos.append({"pv": [move], "score": score})
                return infos[:1] if self.calls == 1 else infos[:multipv]

        engine = FakeEngine()
        infos = get_position_analysis(engine, board)

        self.assertEqual(len(infos), 3)
        self.assertEqual(len({info["pv"][0].uci() for info in infos}), 3)
        self.assertEqual(engine.calls, 2)

        lines = format_multipv_infos(board, infos)
        self.assertEqual(len(lines), 3)
        self.assertEqual(lines[0]["rank"], 1)
        self.assertEqual(lines[0]["uci"], infos[0]["pv"][0].uci())

    def test_forced_mate_helper_uses_the_player_perspective(self):
        winning_for_white = chess.engine.PovScore(chess.engine.Mate(3), chess.WHITE)
        losing_for_white = chess.engine.PovScore(chess.engine.Mate(-2), chess.WHITE)
        self.assertEqual(_forced_mate_in_for(winning_for_white, chess.WHITE), 3)
        self.assertIsNone(_forced_mate_in_for(winning_for_white, chess.BLACK))
        self.assertIsNone(_forced_mate_in_for(losing_for_white, chess.WHITE))

    def test_expected_points_loss_uses_the_moving_players_perspective(self):
        from services.game_analyzer import _calculate_loss_metrics

        # Scores returned by Stockfish are White-relative. A White move that
        # drops +1.50 to +0.50 and a Black move that drops Black's position
        # from -1.50 to -2.50 must both report a positive loss.
        cases = (
            (chess.WHITE, 150, 50, 150, 50),
            (chess.BLACK, 150, 250, -150, -250),
        )
        for mover, before_cp_expected, after_cp_expected, before_pov, after_pov in cases:
            with self.subTest(mover="white" if mover == chess.WHITE else "black"):
                before = chess.engine.PovScore(
                    chess.engine.Cp(before_cp_expected), chess.WHITE
                )
                after = chess.engine.PovScore(
                    chess.engine.Cp(after_cp_expected), chess.WHITE
                )
                loss, cp_loss, before_cp, after_cp = _calculate_loss_metrics(
                    before, after, mover
                )
                self.assertGreater(loss, 0)
                self.assertEqual(cp_loss, 100)
                self.assertEqual(before_cp, before_pov)
                self.assertEqual(after_cp, after_pov)

    def test_black_improving_position_is_not_counted_as_a_loss(self):
        from services.game_analyzer import _calculate_loss_metrics

        # White's advantage falls from +1.50 to +0.50: this is good for Black.
        before = chess.engine.PovScore(chess.engine.Cp(150), chess.WHITE)
        after = chess.engine.PovScore(chess.engine.Cp(50), chess.WHITE)
        loss, cp_loss, before_cp, after_cp = _calculate_loss_metrics(
            before, after, chess.BLACK
        )
        self.assertEqual(loss, 0.0)
        self.assertEqual(cp_loss, 0)
        self.assertEqual(before_cp, -150)
        self.assertEqual(after_cp, -50)


if __name__ == "__main__":
    unittest.main()
