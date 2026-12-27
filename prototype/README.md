# VeriTalk Prototype

**Task:** VRT-28 Prototype: 11 screens, screenshots and link
**Depends on:** VRT-25 ([docs/11-safety.md](../docs/11-safety.md)), VRT-26 (risk taxonomy, in progress)

A clickable mockup of the application for the text-only, suicide-risk scope. It replaces the VRT-9 prototype, which is kept under the tag [`prob-period-1`](https://github.com/NikAlexan/veritalk/tree/prob-period-1/prototype).

**This is not a working tool.** The dialogues, names and reports are invented and there is no model. If someone enters their own text, the prototype says that it cannot analyse it and shows no level. Nothing is sent or stored. If someone's life is in danger, call 112.

## How to Use

Open the [published prototype](https://nikalexan.github.io/veritalk/prototype/), or open [`index.html`](index.html) in a browser. There is nothing to install.

1. For the full flow, start at «Согласие» and follow the buttons in the phone.
2. On «Текст разговора», choose one of the examples and press «Проверить».
3. The list on the left opens any screen or state directly. On a phone, the list is behind «Экраны».
4. The text on the right names the safety rules to check on the current screen.

The address opens a screen directly, for example `index.html#report` or `index.html#high`.

| File | Contents |
| --- | --- |
| `index.html`, `style.css` | Page and styles |
| `data.js` | Example dialogues, indicators, level texts, crisis contacts |
| `app.js` | Screens, navigation and actions |
| `screenshots.mjs` | Saves the PNG files in `screens/` |

## Screens

| # | Screen | Address | Screenshot |
| --- | --- | --- | --- |
| 1 | Consent | `#consent` | [01](screens/01-consent.png) |
| 2 | Sign-in | `#sign-in` | [02](screens/02-sign-in.png) |
| 3 | Home | `#home` | [03](screens/03-home.png) |
| 4 | Text input | `#text-input` | [04](screens/04-text-input.png), [error](screens/04b-text-input-error.png) |
| 5 | Safe response | `#safe-response` | [05](screens/05-safe-response.png) |
| 6 | Report with highlighted evidence | `#report` | [high](screens/06-report-high.png), [moderate](screens/06b-report-moderate.png), [none](screens/06c-report-none.png) |
| 7 | Crisis contacts | `#crisis-contacts` | [07](screens/07-crisis-contacts.png) |
| 8 | History | `#history` | [08](screens/08-history.png) |
| 9 | Share with a relative | `#share` | [09](screens/09-share.png) |
| 10 | Relative's view | `#shared-report` | [10](screens/10-shared-report.png) |
| 11 | Settings | `#settings` | [11](screens/11-settings.png) |

## Use Cases

The use cases get their numbers in the updated requirements (VRT-27).

| Use case | Where to see it |
| --- | --- |
| Give and withdraw consent | «Согласие», «Настройки»; `#no-consent` shows the blocked analysis |
| Submit a text and mark who is speaking | «Текст разговора»; `#from-app` shows text passed from another application |
| Get help at the high level | `#high`: the safe-response screen opens before the report, also from history and for the relative |
| View a report with evidence | «Отчёт» at each level |
| Open crisis contacts | «Согласие», «Вход», «Главная», every report |
| Handle a failed analysis | `#error` |
| View and delete saved reports | «История», «Отчёт», «Настройки» |
| Share a report and close access | «Поделиться с близким» |
| View a shared report | «Отчёт от близкого» |

## Provisional Content

- **Indicators and levels.** The names come from the VRT-26 task description. The level of each example is set by hand, not calculated. Both change if the taxonomy changes.
- **Texts for the levels low, moderate and high** were written for this prototype. The safety document fixes only the text for *none*. They need the same specialist review as the safety rules.
- **Kazakh phrases** in the examples need a check by a native speaker. The interface is in Russian only.
- **Sign-in** by email and password is an assumption until the API contract is ready (VRT-29).

## Screenshots

Run `node prototype/screenshots.mjs` from the repository root after changing a screen. It needs Node 22 or later and Chrome. The screenshots show the full length of each screen and leave out the elements that exist only in the prototype.

## Publishing

The prototype can be published with GitHub Pages: repository Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`. The address will be `https://nikalexan.github.io/veritalk/prototype/`.

Before that, a team member must confirm the Almaty crisis line by phone, because the safety document requires it before the contacts are used outside the team ([Section V.C](../docs/11-safety.md#c-keeping-the-contacts-correct)).
