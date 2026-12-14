<div align="center">

# HabitHero

**Set a weekly goal, check in each day and see which habits stick.**

[**Open the live demo ↗**](https://habithero-frontend.onrender.com/) · [Screenshots](#screenshots) · [Backend & API](https://github.com/MahmoudAboAyyash/HabitHero-Backend) · [Run locally](#development)

[![Frontend tests and build](https://github.com/MahmoudAboAyyash/HabitHero-Frontend/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/MahmoudAboAyyash/HabitHero-Frontend/actions/workflows/tests.yml)
[![Backend tests](https://github.com/MahmoudAboAyyash/HabitHero-Backend/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/MahmoudAboAyyash/HabitHero-Backend/actions/workflows/tests.yml)

<a href="https://habithero-frontend.onrender.com/"><img src="docs/walkthrough.gif" width="840" alt="Creating a weekly walk, checking it off and reaching the weekly goal in HabitHero"></a>

*Interactive demo in German · No sign-up required · Preview uses sample data*

</div>

## Try it in 30 seconds

1. Choose **Neue Gewohnheit**, enter a name and select **1** for the weekly goal.
2. Click **Speichern**, then the round checkmark next to your new habit. The card now shows **Ziel erreicht** (goal reached).
3. Open **Statistik** and select today's square to see what you completed. Back in **Übersicht**, click the checkmark again to undo.

The public list is shared. Use **Anmelden → Neues Konto** for a personal list. You can edit or remove your own demo entry through its **•••** menu.

## Screenshots

<table>
<tr><th>Daily dashboard</th><th>Dark mode</th></tr>
<tr>
<td><a href="docs/dashboard.webp"><img src="docs/dashboard.webp" alt="Daily checklist with weekly progress and a bar chart"></a></td>
<td><a href="docs/dark.webp"><img src="docs/dark.webp" alt="The same dashboard in dark mode"></a></td>
</tr>
<tr><th>Activity and streaks</th><th>Mobile layout</th></tr>
<tr>
<td align="center"><a href="docs/statistics.webp"><img src="docs/statistics.webp" alt="53-week activity calendar, weekly targets and streaks"></a></td>
<td align="center"><a href="docs/mobile.webp"><img src="docs/mobile.webp" width="160" alt="Mobile view of the habit list and filters"></a></td>
</tr>
</table>

## How progress works

- **Today** — filter by all, open or completed habits. Each habit has one reversible check-in per day.
- **This week** — a target of three means three different days between Monday and Sunday, using Berlin time.
- **Streaks** — an unfinished current week preserves the previous streak. Meeting the target extends it. A missed full week breaks it.
- **History** — explore 15 weeks on the dashboard or 53 in statistics. Past weeks are evaluated against current targets.

## Architecture

![Vue 3](https://img.shields.io/badge/Vue_3-35495E?logo=vuedotjs)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-397621?logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?logo=postgresql&logoColor=white)
![Render](https://img.shields.io/badge/Render-162D28?logo=render&logoColor=white)

```mermaid
flowchart LR
  A["Vue 3 dashboard"] <-->|JSON over HTTPS| B["Spring Boot API"]
  B <-->|Spring Data JPA| C[("PostgreSQL")]
```

The [API](https://github.com/MahmoudAboAyyash/HabitHero-Backend#api-reference) stores accounts, habits and completion dates. The browser [calculates progress](src/tracking.js) from those dates and remembers the theme and habit icons on this device.

## Development

<details>
<summary><strong>Run the frontend locally</strong> · Node.js 24 and npm</summary>

Start the [local backend](https://github.com/MahmoudAboAyyash/HabitHero-Backend#development) first. Use the same frontend origin in both projects.

```sh
git clone https://github.com/MahmoudAboAyyash/HabitHero-Frontend.git
cd HabitHero-Frontend
npm ci
VITE_API_BASE_URL=http://localhost:8080 npm run dev -- --port 5173 --strictPort
```

Open [localhost:5173](http://localhost:5173). For a persistent setting, put `VITE_API_BASE_URL=http://localhost:8080` in `.env.local`. Omit the trailing slash and `/api`. Without this variable the app calls the deployed API.

</details>

<details>
<summary><strong>Run tests and build</strong></summary>

```sh
npm test
npm run build
```

[GitHub Actions](.github/workflows/tests.yml) runs both commands on pushes and pull requests. The [tracking tests](tests/tracking.test.js) cover calendar boundaries, weekly totals and streaks.

</details>

---

Built by [Mahmoud Abo Ayyash](https://github.com/MahmoudAboAyyash) for the Webtech course at HTW Berlin.

## Test guide

Run `npm ci` with Node 24. Use `npm test` for six calendar tests and fourteen Vue tests. The Vue suite simulates HTTP responses to exercise errors, retry, editing, check-ins, deletion, filters and account forms without a live service. Run `npm run coverage` to open the report at `coverage/index.html` after the run. GitHub Actions also publishes **frontend-coverage**.

For the five browser tests, install JDK 17 and clone the backend next to this repository as `../HabitHero-Backend` (or set `HABIT_BACKEND` to its path). On Linux or macOS run:

```sh
npx playwright install chromium --only-shell
npm run e2e
```

Playwright starts Vue on port 4173 and Spring Boot on port 18080 with a temporary H2 database. Leave both ports free. Each test registers a separate local account. Browser checks cover weekly goal changes, check-in and undo, deletion, logout and login, and filters. The workflow pins the backend to the submitted revision for reproducibility. Update its checkout ref when the API changes.
