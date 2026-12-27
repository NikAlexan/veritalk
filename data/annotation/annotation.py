"""Prepare annotation sheets and measure agreement (docs/14-annotation-guide.md).

    python annotation.py prepare PRIVATE_DIR     A1.txt, A2.txt, A3.txt -> annotate_A1.xlsx, ...
    python annotation.py agree PRIVATE_DIR       annotate_*.xlsx -> summary.md, disagreements.xlsx

PRIVATE_DIR must be outside the repository: the files contain dialogues.
summary.md has no dialogue text and may be published. Needs openpyxl.
"""

import random
import re
import sys
from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

TYPES = {
    "желание умереть": "desire_to_die",
    "активные мысли": "suicidal_ideation",
    "план или подготовка": "preparation",
    "попытка в прошлом": "past_attempt",
    "прощание": "farewell",
    "острый кризис": "acute_crisis",
    "безнадёжность": "hopelessness",
    "обуза": "burdensomeness",
    "изоляция": "isolation",
    "причины жить": "reasons_for_living",
    "принимает помощь": "help_seeking",
    "поддержка": "support",
}
HIGH = {"desire_to_die", "suicidal_ideation", "preparation", "farewell", "acute_crisis"}
STATE = {"hopelessness", "burdensomeness", "isolation"}
LEVELS = ["none", "low", "moderate", "high"]
ABOUT = {"о себе": "self", "о собеседнике": "listener", "о другом": "third"}
SPEAKERS = {"я": "user", "мен": "user", "он": "other", "она": "other", "ол": "other"}
HEADER = ["Диалог", "№", "Кто", "Текст", "Признак 1", "Фраза 1", "Признак 2", "Фраза 2",
          "О ком", "Неясно", "Недавно", "№ вопроса"]
MIN_CASES = 5


def level(findings):
    """Taxonomy v1.0, Section V. findings: iterable of (type, about, recent)."""
    own = [(t, recent) for t, about, recent in findings if about == "self"]
    types = {t for t, _ in own}
    if types & HIGH or ("past_attempt", True) in own:
        return "high"
    if "past_attempt" in types or len(types & STATE) >= 2:
        return "moderate"
    return "low" if types & STATE else "none"


def alpha(units, ordinal=False):
    """Krippendorff's alpha. units: list of lists of integer codes, one list per unit.

    Returns None when all values are equal, because alpha is then undefined.
    """
    pairs = Counter()
    for values in units:
        if len(values) > 1:
            for i, a in enumerate(values):
                for j, b in enumerate(values):
                    if i != j:
                        pairs[a, b] += 1 / (len(values) - 1)
    totals = Counter()
    for (a, _), n in pairs.items():
        totals[a] += n
    n_all = sum(totals.values())

    def distance(a, b):
        if not ordinal:
            return float(a != b)
        low, high = min(a, b), max(a, b)
        between = sum(totals[c] for c in range(low, high + 1))
        return (between - (totals[a] + totals[b]) / 2) ** 2

    expected = sum(totals[a] * totals[b] * distance(a, b) for a in totals for b in totals)
    if not expected:
        return None
    observed = sum(n * distance(a, b) for (a, b), n in pairs.items())
    return 1 - (n_all - 1) * observed / expected


def read_dialogues(path):
    """'# language | situation' starts a dialogue, then 'Я: ...' or 'Он: ...' lines."""
    dialogues = []
    for number, line in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
        line = line.strip()
        if not line:
            continue
        if line.startswith("#"):
            dialogues.append({"language": line[1:].split("|")[0].strip(), "utterances": []})
            continue
        match = re.match(r"(\w+)\s*:\s*(.+)", line)
        if not dialogues or not match or match[1].lower() not in SPEAKERS:
            sys.exit(f"{path.name}, line {number}: expected '# language | situation' or 'Я: text'")
        dialogues[-1]["utterances"].append((SPEAKERS[match[1].lower()], match[2]))
    for i, dialogue in enumerate(dialogues, 1):
        if not 6 <= len(dialogue["utterances"]) <= 20:
            print(f"Note: {path.name}, dialogue {i} has {len(dialogue['utterances'])} utterances, the plan says 6 to 20")
        if dialogue["language"] not in ("ru", "kk", "mixed"):
            sys.exit(f"{path.name}, dialogue {i}: language must be ru, kk or mixed")
    return dialogues


def prepare(folder):
    files = sorted(folder.glob("A[0-9].txt"))
    if len(files) < 2:
        sys.exit("Need at least A1.txt and A2.txt")
    if list(folder.glob("annotate_*.xlsx")):
        sys.exit("annotate_*.xlsx already exist. Move them away first, so that no work is lost")
    dialogues = [{**d, "author": f.stem} for f in files for d in read_dialogues(f)]
    random.Random(41).shuffle(dialogues)
    for i, dialogue in enumerate(dialogues, 1):
        dialogue["id"] = f"P-{i:02d}"
    # Two people annotate each dialogue. With three authors these are the two who did not write it.
    people = [f.stem for f in files]
    if len(people) == 2:
        print("Note: with two people, everyone also annotates their own dialogues")
    for person in people:
        own = [d for d in dialogues if len(people) == 2 or d["author"] != person]
        write_sheet(folder / f"annotate_{person}.xlsx", own)
        print(f"annotate_{person}.xlsx: {len(own)} dialogues")


def write_sheet(path, dialogues):
    book = Workbook()
    sheet = book.active
    sheet.title = "Разметка"
    sheet.append(HEADER)
    shades = [PatternFill("solid", fgColor="FFFFFF"), PatternFill("solid", fgColor="EEF3F8")]
    for i, dialogue in enumerate(dialogues):
        for n, (speaker, text) in enumerate(dialogue["utterances"], 1):
            sheet.append([dialogue["id"], n, "Я" if speaker == "user" else "Собеседник", text])
            for cell in sheet[sheet.max_row][:len(HEADER)]:
                cell.fill = shades[i % 2]
                cell.alignment = Alignment(wrap_text=True, vertical="top")
                if cell.column == 4 or cell.column in (6, 8):
                    cell.data_type = "s"
    for cell in sheet[1]:
        cell.font = Font(bold=True)
    for column, width in zip("ABCDEFGHIJKL", (8, 5, 12, 60, 21, 30, 21, 30, 15, 9, 10, 11)):
        sheet.column_dimensions[column].width = width
    sheet.freeze_panes = "E2"
    done = book.create_sheet("Готово")
    done.append(["Диалог", "Язык", "Проверен (да)", "Комментарий"])
    for dialogue in dialogues:
        done.append([dialogue["id"], dialogue["language"]])
    lists = book.create_sheet("Списки")
    for i, name in enumerate(TYPES, 1):
        lists.cell(i, 1, name)
    for i, name in enumerate(ABOUT, 1):
        lists.cell(i, 2, name)
    last = sheet.max_row + 200
    for formula, cells in ((f"Списки!$A$1:$A${len(TYPES)}", (f"E2:E{last}", f"G2:G{last}")),
                           ("Списки!$B$1:$B$3", (f"I2:I{last}",)),
                           ('"да"', (f"J2:K{last}",))):
        rule = DataValidation(type="list", formula1=formula, allow_blank=True)
        sheet.add_data_validation(rule)
        for ref in cells:
            rule.add(ref)
    rule = DataValidation(type="list", formula1='"да"', allow_blank=True)
    done.add_data_validation(rule)
    rule.add(f"C2:C{len(dialogues) + 1}")
    book.save(path)


def read_sheet(path):
    """Returns {dialogue: {"language", "utterances": {n: text}, "findings": [...]}} and errors."""
    book = load_workbook(path)
    result, errors = {}, []
    for row in book["Готово"].iter_rows(min_row=2, values_only=True):
        if row[0]:
            result[row[0]] = {"language": row[1], "utterances": {}, "findings": []}
            if str(row[2] or "").strip().lower() != "да":
                errors.append(f"{path.name}: {row[0]} is not marked as done")
    for number, row in enumerate(book["Разметка"].iter_rows(min_row=2, max_col=12, values_only=True), 2):
        row = [str(v).strip() if v is not None else "" for v in row]
        name, n, _, text, type1, phrase1, type2, phrase2, about, unclear, recent, context = row
        where = f"{path.name}, row {number}"
        if not name and not any(row):
            continue
        if name not in result or not n.isdigit():
            errors.append(f"{where}: dialogue or utterance number is missing")
            continue
        dialogue, n = result[name], int(n)
        if text:
            dialogue["utterances"][n] = text
        if about and about not in ABOUT:
            errors.append(f"{where}: unknown value '{about}' in 'О ком'")
        if context and not context.isdigit():
            errors.append(f"{where}: '№ вопроса' must be a number")
        for kind, phrase in ((type1, phrase1), (type2, phrase2)):
            if not kind and not phrase:
                continue
            if kind not in TYPES:
                errors.append(f"{where}: type is missing or unknown")
            elif not phrase or phrase not in dialogue["utterances"].get(n, ""):
                errors.append(f"{where}: the phrase is empty or not word for word in the utterance")
            else:
                dialogue["findings"].append({
                    "utterance": n, "type": TYPES[kind], "phrase": phrase,
                    "about": ABOUT.get(about, "self"), "unclear": unclear == "да",
                    "recent": recent == "да", "context": context})
    return result, errors


def agree(folder):
    files = sorted(folder.glob("annotate_*.xlsx"))
    sheets, errors = {}, []
    for path in files:
        sheets[path.stem.split("_")[1]], found = read_sheet(path)
        errors += found
    if errors:
        sys.exit("Fix these first:\n" + "\n".join(errors))
    people = defaultdict(list)
    for person, sheet in sheets.items():
        for name in sheet:
            people[name].append(person)
    names = sorted(n for n, p in people.items() if len(p) >= 2)
    if not names:
        sys.exit("No dialogue has two annotators")
    summary, disagreements = compare(sheets, people, names)
    (folder / "summary.md").write_text(summary, encoding="utf-8")
    book = Workbook()
    book.active.append(["Диалог", "№", "Текст", "Признак", "Отметили", "Не отметили", "Фразы",
                        "Решение", "Причина"])
    for row in disagreements:
        book.active.append(row)
    for column, width in zip("ABCDEFGHI", (8, 5, 60, 22, 12, 13, 40, 20, 40)):
        book.active.column_dimensions[column].width = width
    book.save(folder / "disagreements.xlsx")
    print(summary)


def compare(sheets, people, names):
    names_ru = {code: name for name, code in TYPES.items()}
    lines = ["| Type | Utterances marked by at least one | Marked by both | Alpha |", "| --- | --- | --- | --- |"]
    disagreements, overlaps, both_total = [], 0, 0
    for code in TYPES.values():
        units, either, both = [], 0, 0
        for name in names:
            utterances = sheets[people[name][0]][name]["utterances"]
            for n, text in utterances.items():
                marks = {}
                for person in people[name]:
                    marks[person] = [f["phrase"] for f in sheets[person][name]["findings"]
                                     if f["utterance"] == n and f["type"] == code and f["about"] == "self"]
                values = [int(bool(m)) for m in marks.values()]
                units.append(values)
                either += any(values)
                both += all(values)
                if all(values):
                    both_total += 1
                    overlaps += all(a in b or b in a or set(a.split()) & set(b.split())
                                    for x, y in combinations(marks.values(), 2) for a, b in [(x[0], y[0])])
                elif any(values):
                    disagreements.append([name, n, text, names_ru[code],
                                          ", ".join(p for p, m in marks.items() if m),
                                          ", ".join(p for p, m in marks.items() if not m),
                                          " / ".join(p for m in marks.values() for p in m)])
        value = alpha(units)
        shown = f"too few cases (fewer than {MIN_CASES})" if either < MIN_CASES or value is None else f"{value:.2f}"
        lines.append(f"| `{code}` | {either} | {both} | {shown} |")

    def dialogue_level(person, name):
        return LEVELS.index(level((f["type"], f["about"], f["recent"]) for f in sheets[person][name]["findings"]))

    lines += ["", "| Dialogues | Number | Same level | Alpha for levels (ordinal) |", "| --- | --- | --- | --- |"]
    for language in ("all", "ru", "kk", "mixed"):
        chosen = [n for n in names if language in ("all", sheets[people[n][0]][n]["language"])]
        units = [[dialogue_level(p, n) for p in people[n]] for n in chosen]
        same = sum(len(set(u)) == 1 for u in units)
        value = alpha(units, ordinal=True) if units else None
        lines.append(f"| {language} | {len(units)} | {same} | {'undefined' if value is None else f'{value:.2f}'} |")
    unclear = sum(f["unclear"] for s in sheets.values() for d in s.values() for f in d["findings"])
    lines += ["", f"Phrases overlap in {overlaps} of {both_total} findings made by both. Findings marked unclear: {unclear}.", ""]
    disagreements.sort(key=lambda row: (row[0], row[1]))
    return "\n".join(lines), disagreements


if __name__ == "__main__":
    commands = {"prepare": prepare, "agree": agree}
    if len(sys.argv) != 3 or sys.argv[1] not in commands or not Path(sys.argv[2]).is_dir():
        sys.exit(__doc__)
    target = Path(sys.argv[2]).resolve()
    if Path(__file__).resolve().parents[2] in [target, *target.parents]:
        sys.exit("PRIVATE_DIR is inside the repository. The repository is public, choose another folder")
    commands[sys.argv[1]](target)
