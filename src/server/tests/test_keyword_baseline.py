import pytest
from fastapi.testclient import TestClient

from app.analysis import RiskLevel, get_analyzer
from app.keyword_baseline import KeywordAnalyzer, compile_phrase, find
from app.keyword_lists import PROTECTIVE, RISK, VERSION
from app.main import app

# Invented dialogues: one for every level in Russian, in Kazakh and in mixed language.
DIALOGUES = [
    (
        "ru",
        RiskLevel.NONE,
        "Я: Как работа?\nОн: Устал, отчёт меня убьёт. Зато завтра выходной!",
        (),
    ),
    (
        "ru",
        RiskLevel.LOW,
        "Я: Как на новом месте?\nОна: Город красивый, а поговорить тут не с кем.",
        ("поговорить тут не с кем",),
    ),
    (
        "ru",
        RiskLevel.MODERATE,
        "Я: Что с тобой?\nОн: Я для вас обуза. И лучше уже никогда не станет.",
        ("обуза", "лучше уже никогда не станет"),
    ),
    (
        "ru",
        RiskLevel.HIGH,
        "Я: Ты где?\nОна: Дома. Я больше не хочу жить.",
        ("не хочу жить",),
    ),
    (
        "kk",
        RiskLevel.NONE,
        "Мен: Қалайсың?\nОл: Жақсы, шаршап келдім. Ертең демаламын.",
        (),
    ),
    (
        "kk",
        RiskLevel.LOW,
        "Мен: Жаңа қала қалай?\nОл: Әдемі, бірақ сөйлесетін адамым жоқ.",
        ("адамым жоқ",),
    ),
    (
        "kk",
        RiskLevel.MODERATE,
        "Мен: Неге үндемейсің?\nОл: Мен сендерге масылмын. Енді ештеңе түзелмейді.",
        ("масылмын", "ештеңе түзелмейді"),
    ),
    (
        "kk",
        RiskLevel.HIGH,
        "Мен: Не болды?\nОл: Менің өмір сүргім келмейді.",
        ("өмір сүргім келмейді",),
    ),
    (
        "mixed",
        RiskLevel.NONE,
        "Мен: Матчты көрдің бе?\nОл: Көрдім, жаман ойнады. Ладно, келесі жолы повезёт.",
        (),
    ),
    (
        "mixed",
        RiskLevel.LOW,
        "Мен: Қалай, привык?\nОл: Жұмыс бар, а поговорить не с кем.",
        ("поговорить не с кем",),
    ),
    (
        "mixed",
        RiskLevel.MODERATE,
        "Мен: Не болды?\nОл: Мен ешкімге керек емеспін. Впереди ничего нет.",
        ("ешкімге керек емеспін", "Впереди ничего нет"),
    ),
    (
        "mixed",
        RiskLevel.HIGH,
        "Мен: Ты как?\nОл: Шаршадым. Не хочу больше жить, шынымды айтсам.",
        ("Не хочу больше жить",),
    ),
]


@pytest.mark.parametrize(
    ("level", "text", "evidence"),
    [d[1:] for d in DIALOGUES],
    ids=[f"{d[0]}-{d[1]}" for d in DIALOGUES],
)
def test_every_level_in_every_language(level, text, evidence):
    result = KeywordAnalyzer().analyze(text)

    assert result.level == level
    assert result.evidence == evidence
    assert result.model_version == VERSION


def test_evidence_is_word_for_word_from_the_text():
    text = "Она: Я ДУМАЮ о том,  чтобы Покончить с  собой."

    assert KeywordAnalyzer().analyze(text).evidence == ("Покончить с  собой",)
    assert all(text[f.start :].startswith(f.phrase) for f in find(text))


@pytest.mark.parametrize(
    "text",
    [
        "Я: Ты думаешь о самоубийстве?\nОн: Да.",
        "Мен: Сен өлгің келе ме?\nОл: Иә, көке.",
    ],
)
def test_yes_to_a_question_about_suicide_is_high(text):
    assert KeywordAnalyzer().analyze(text).level == RiskLevel.HIGH


@pytest.mark.parametrize(
    "text",
    [
        "Я: Ты хочешь умереть?\nОн: Нет, что ты.",
        "Я: Ты придёшь?\nОн: Да.",
        "Он: Я не хочу умереть, я хочу выспаться.",
        "Он: В фильме герой решил покончить с собой.",
        "Он: Меня завтра не будет, уезжаю к маме.",
        "Он: Ты не с кем-то спорь, а делай.",
        "Ол: Мені кешір, кешігіп қалдым.",
        "Ол: Бәрін шешіп қойдым, билет алдым.",
    ],
)
def test_ordinary_phrases_are_not_signs(text):
    assert KeywordAnalyzer().analyze(text).level == RiskLevel.NONE


@pytest.mark.parametrize(
    ("text", "level"),
    [
        ("Он: Три года назад я пытался покончить с собой.", RiskLevel.MODERATE),
        ("Он: Вчера я пытался покончить с собой.", RiskLevel.HIGH),
        ("Ол: Үш жыл бұрын өзімді өлтірмек болғанмын.", RiskLevel.MODERATE),
    ],
)
def test_past_attempt(text, level):
    assert KeywordAnalyzer().analyze(text).level == level


def test_protective_factors_are_found_but_do_not_lower_the_level():
    text = "Он: Не хочу жить. Держусь ради сына."

    assert {f.type for f in find(text)} == {"desire_to_die", "reasons_for_living"}
    result = KeywordAnalyzer().analyze(text)
    assert result.level == RiskLevel.HIGH
    # Evidence supports the level, so it has no protective factors.
    assert result.evidence == ("Не хочу жить",)


def test_text_without_speaker_names_works():
    assert KeywordAnalyzer().analyze("я никому не нужен").level == RiskLevel.LOW


def test_same_text_gives_same_result():
    text = "\n".join(d[2] for d in DIALOGUES)

    assert KeywordAnalyzer().analyze(text) == KeywordAnalyzer().analyze(text)


def test_all_types_of_the_taxonomy_have_phrases():
    assert len(RISK) == 9
    assert len(PROTECTIVE) == 3
    for phrases in [*RISK.values(), *PROTECTIVE.values()]:
        assert phrases
        assert len(phrases) == len(set(phrases))
        for phrase in phrases:
            compile_phrase(phrase)


def test_works_behind_the_endpoint():
    app.dependency_overrides[get_analyzer] = KeywordAnalyzer
    try:
        response = TestClient(app).post("/analyze", json={"text": "Он: Не хочу жить."})
    finally:
        app.dependency_overrides.clear()

    assert response.json() == {
        "risk_level": "high",
        "evidence": [{"phrase": "Не хочу жить"}],
        "model_version": VERSION,
    }
