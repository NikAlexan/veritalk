"""Run: python -m unittest discover -s data/annotation"""

import tempfile
import unittest
from itertools import product
from pathlib import Path

from openpyxl import load_workbook

import annotation as an


class Rules(unittest.TestCase):
    def test_every_combination_has_one_level_and_risk_never_lowers_it(self):
        types = list(an.TYPES.values())
        for mask in product((0, 1), repeat=len(types)):
            for recent in (False, True):
                found = [(t, "self", recent) for t, m in zip(types, mask) if m]
                now = an.LEVELS.index(an.level(found))
                for t in types:
                    self.assertGreaterEqual(an.LEVELS.index(an.level([*found, (t, "self", recent)])), now)

    def test_only_self_counts(self):
        self.assertEqual(an.level([("desire_to_die", "third", False)]), "none")

    def test_alpha(self):
        self.assertEqual(an.alpha([[1, 1], [0, 0]]), 1)
        self.assertIsNone(an.alpha([[0, 0], [0, 0]]))
        # Krippendorff (2011), "Computing Krippendorff's Alpha-Reliability", example A: 0.095
        a, b = [0, 1, 0, 0, 0, 0, 0, 0, 1, 0], [1, 1, 1, 0, 0, 1, 0, 0, 0, 0]
        self.assertAlmostEqual(an.alpha(list(map(list, zip(a, b)))), 0.095, places=3)


class Workflow(unittest.TestCase):
    def test_prepare_and_agree(self):
        with tempfile.TemporaryDirectory() as name:
            folder = Path(name)
            for person in ("A1", "A2", "A3"):
                lines = [f"# ru | {person}"] + [f"Я: Вопрос {person} {i}\nОн: Ответ {person} {i}" for i in range(3)]
                (folder / f"{person}.txt").write_text("\n".join(lines), encoding="utf-8")
            an.prepare(folder)
            for path in folder.glob("annotate_*.xlsx"):
                book = load_workbook(path)
                sheet, person = book["Разметка"], path.stem[-2:]
                texts = [row[3].value for row in sheet.iter_rows(min_row=2) if row[3].value]
                self.assertEqual(len(texts), 12)
                self.assertFalse(any(person in t for t in texts), "nobody annotates their own dialogue")
                sheet["E3"], sheet["F3"] = "изоляция", sheet["D3"].value
                for row in book["Готово"].iter_rows(min_row=2):
                    row[2].value = "да"
                book.save(path)
            an.agree(folder)
            summary = (folder / "summary.md").read_text(encoding="utf-8")
            self.assertIn("| all | 3 |", summary)
            self.assertNotIn("Ответ", summary)
            self.assertTrue((folder / "disagreements.xlsx").exists())
            with self.assertRaises(SystemExit):
                an.prepare(folder)

    def test_wrong_phrase_is_reported(self):
        with tempfile.TemporaryDirectory() as name:
            path = Path(name) / "annotate_A1.xlsx"
            an.write_sheet(path, [{"id": "P-01", "language": "ru", "utterances": [("other", "Мне одиноко")]}])
            book = load_workbook(path)
            book["Разметка"]["E2"], book["Разметка"]["F2"] = "изоляция", "мне грустно"
            book.save(path)
            _, errors = an.read_sheet(path)
            self.assertEqual(len(errors), 2)


if __name__ == "__main__":
    unittest.main()
