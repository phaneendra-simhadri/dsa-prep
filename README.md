# Skyline

A study app for data structures and algorithms in Python, from zero to contest level. It plans every day, teaches 42 topics, links to 569 LeetCode problems and brings each one back for revision at the right time.

## Open it

1. On the GitHub page, choose **Code**, then **Download ZIP**.
2. Extract the ZIP before you open anything in it. On Windows, right-click it and choose **Extract All**.
3. Open the new folder and double-click `index.html`.

There is nothing to install. It is tested in Chrome and Edge, and other up-to-date browsers should work too.

## How a day works

1. **Today** shows what to revise, learn and solve, in that order, for the time you have.
2. A lesson explains the idea, runs it step by step on your own input, and gives you the Python template.
3. "Open on LeetCode" takes you to the problem. Come back and say how it went.
4. Your answer decides when the problem returns: tomorrow if you failed, weeks later if it was easy.

Miss a day and the plan moves by itself. Every problem is a window in your city. It lights up when you solve it and fades as you forget it.

## What is inside

| Page | What it is for |
| --- | --- |
| Today | The plan for the day |
| Calendar | What you did, and what is coming, for every day until you reach your goal |
| Path | 42 topics in the order in which they build on each other |
| Practice | Name the pattern, find the bug, mock interview |
| Problems | All 569 problems with LeetCode links, filters, search and your notes |
| Progress | Time, streak, strong and weak topics |
| Reference | Input limits, Python costs, snippets and templates |
| Plan | Goal, study time, target date, days off, reminders, backup |

Press `Ctrl K` or `/` anywhere to search. It knows topics, techniques ("kadane", "dsu", "top k"), problem names and LeetCode numbers. Before you type, it shows what is left for today and what you opened last.

## Finding your way

- **Back and Forward** return to the exact place you left: the same row of a list, the same filters, the same step of a dry run. Use the arrows next to the logo, the buttons of your browser, or the keys.
- Every lesson and problem says which page Back leads to, and has the ones before and after it at the top right and at the end. If you came from Today, these are the tasks of the day. If you came from a filtered list, they follow that list.
- What you left in the middle waits for you. A lesson continues at the part where you stopped, also days later. A practice round waits at its open question until you close the tab.
- After "Open on LeetCode", a small card with the stopwatch stays on every page. When you return, it asks how it went.

| Key | What it does |
| --- | --- |
| `Alt ←` `Alt →` | Back and forward (on a Mac: `⌘ [` and `⌘ ]`) |
| `N` `P` | Next and previous lesson or problem |
| `T` | Today |
| `O` | Open the problem on LeetCode |
| `1` to `4` | Answer in "Which pattern?" |
| `?` | Show all keys |

## Your progress

Everyone who opens Skyline has their own plan and progress. It is saved in the browser you use and nowhere else, so nobody else can see it, and another browser or computer does not have it.

To move to another browser or computer, go to **Plan**, save a backup there and restore it on the other side. Clearing the browser's site data deletes the progress, so save a backup now and then.

Without internet, the app only misses LeetCode, the videos and its own fonts.

The same files also run as a claude.ai artifact. There, the progress is saved to the account, and Claude answers questions inside the lessons.

## Changing something

There is nothing to build. The page loads the files in `js` in the order listed in `index.html`.

- `js/lessons-1.js` to `lessons-7.js`: the lessons
- `js/problems.js`: the problems, with hints and approaches
- `js/scenes-1.js` to `scenes-3.js`: the dry runs
- `js/bugs.js`: made by `tests/make-bugs.mjs`, so run that again after changing a template
- `js/engine.js`: the daily plan and the revision dates
- `js/trail.js`: Back and Forward, what comes before and after, the card and the keys

Tests need Node and Python:

```powershell
node tests/engine.mjs
node tests/store.mjs
node tests/templates.mjs
node tests/scenes.mjs
node tests/reference.mjs
```

`tests/ui.html` checks the pages themselves, also inside a stand-in for claude.ai. It needs a local server:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8765/tests/ui.html>. It refuses to run where you have saved progress.
