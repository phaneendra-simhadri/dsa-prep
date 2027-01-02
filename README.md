# Skyline

A study app for data structures and algorithms in Python, from zero to contest level. It plans every day, teaches 42 topics, links to 569 LeetCode problems and brings each one back for revision at the right time. 319 of the problems can be solved and tested right in the app.

## Open it

1. On the GitHub page, choose **Code**, then **Download ZIP**.
2. Extract the ZIP before you open anything in it. On Windows, right-click it and choose **Extract All**.
3. Open the new folder and double-click `index.html`.

There is nothing to install. It is tested in Chrome and Edge, and other up-to-date browsers should work too.

## How a day works

1. **Today** shows what to revise, learn and solve, in that order, for the time you have.
2. A lesson takes you there in small steps, see below.
3. Write your solution next to the problem and press **Check**, or open it on LeetCode. Then say how it went.
4. Your answer decides when the problem returns: tomorrow if you failed, weeks later if it was easy.

Every problem is a window in your city. It lights up when you solve it and fades as you forget it.

## How a lesson works

On a laptop, a new lesson has seven steps. You can jump between them, or put everything on one page.

1. **Think first**: a small question, the slow solution most people write, and what it does again and again. That leads to the idea.
2. **The idea**: how it works, why it is correct, and how to recognise it in a problem.
3. **Watch it run**: every step on an example or on your own input. You can also predict the next value.
4. **The code**: the Python template, its traps, and what it costs.
5. **Write it yourself**: the same code from memory. The app runs it and says what is wrong.
6. **Check yourself**: a short quiz and three questions an interviewer asks, to answer out loud.
7. **Problems**: the ones to solve first.

## When you cannot finish

The plan adjusts itself, and Today says what changed and why.

- What you did not finish comes first on the next day.
- After several short days the plan gets lighter. When you finish your days again, it grows back.
- After a break of four or more study days, most of your time goes to revision for up to two weeks. Otherwise revisions take about half, so something new comes every day.
- The finish date already counts on mistakes: some problems will not work the first time, and some things you will forget.
- If two problems of a topic go wrong, its lesson comes back first and its harder problems wait.
- If your target date gets too close, the essential problems come first.
- On Today you can also set the time for this one day, put a task off with "Not today", or stop early.

You can switch this off under **Plan**.

## Solving inside the app

On a laptop, every problem page has a Python editor. For 319 problems of the first two levels it also has tests:

- **Run** tries the examples and inputs of your own.
- **Check** tries about 120 more inputs and, where speed matters, a very large one. It shows the smallest input that breaks your code and explains errors in plain words.
- **Step through** goes through your code line by line and shows every variable.
- When all tests pass, the app suggests an honest rating from your time, attempts and hints.

A **practice session** picks one problem after the other: first what went wrong or is fading, then new ones, harder when it goes well and easier when it does not. The **mock interview** has the same editor next to the clock. The **Python pad** is an empty page for trying things out, and every template of a lesson can be run there.

Before you type, the page asks how fast the solution has to be and lets you note your plan. When your code passes, it asks what an interviewer asks next: what does it cost, why does it work, what if the input changes?

Python runs in your browser. It is loaded from the internet the first time, which takes a few seconds.

## Getting ready for interviews

Solving is only one part of an interview. The **Interview** page follows six skills: see the pattern, solve it alone, write it from memory, explain it, work against the clock, and remember it weeks later. It shows where you are, what is far enough, and what to train next, also for every topic. Below that, it explains how to use the 45 minutes, what to ask first and what to do when you are stuck.

**This week** on Today lists the short exercises that belong to it. They do not count against your plan.

## What is inside

| Page | What it is for |
| --- | --- |
| Today | The plan for the day |
| Calendar | What you did, and what is coming, for every day until you reach your goal |
| Path | 42 topics in the order in which they build on each other |
| Practice | Practice session, name the pattern, questions out loud, find the bug, mock interview, Python pad |
| Interview | What you can already do, what is missing, and how the interview goes (on a laptop) |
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
| `1` to `4` | Answer in "Which pattern?" and "Questions out loud" |
| `→` `←` | Next and previous step of a lesson |
| `Ctrl '` `Ctrl Enter` | Run and check your code |
| `Alt ↑` `Alt ↓` | Move a line of code |
| `Ctrl /` | Turn lines into comments and back |
| `Esc`, then `Tab` | Leave the editor |
| `?` | Show all keys |

## Your progress

Everyone who opens Skyline has their own plan and progress. It is saved in the browser you use and nowhere else, so nobody else can see it, and another browser or computer does not have it.

To move to another browser or computer, go to **Plan**, save a backup there and restore it on the other side. Clearing the browser's site data deletes the progress, so save a backup now and then.

Without internet, the app only misses LeetCode, the videos, its own fonts, and Python for running your code.

The same files also run as a claude.ai artifact. There, the progress is saved to the account, and Claude answers questions inside the lessons.

## Changing something

There is nothing to build. The page loads the files in `js` in the order listed in `index.html`.

- `js/lessons-1.js` to `lessons-7.js`: the lessons
- `js/depth-1.js` to `depth-5.js`: how each topic is found, why it is correct, and the interview questions
- `js/drills.js`: the calls that check code from memory, made by `tests/make-drills.mjs`. Run that again after changing a template
- `js/coach.js`: writing from memory, questions out loud, thinking before and explaining after a problem, and the week
- `js/problems.js`: the problems, with hints and approaches
- `js/scenes-1.js` to `scenes-3.js`: the dry runs
- `js/bugs.js`: made by `tests/make-bugs.mjs`, so run that again after changing a template
- `js/engine.js`: the daily plan, how it adjusts, the revision dates and the practice sessions
- `js/judge-1.js` to `judge-6.js`: the problems with tests, and `js/judge.js`, which checks the answers
- `js/python.js`, `js/editor.js`, `js/bench.js`: Python in the browser, the code editor, and everything around it
- `js/tries.js`: a small call for every template
- `js/trail.js`: Back and Forward, what comes before and after, the card and the keys

Tests need Node and Python:

```powershell
node tests/engine.mjs
node tests/store.mjs
node tests/templates.mjs
node tests/scenes.mjs
node tests/reference.mjs
node tests/judge.mjs
node tests/tries.mjs
node tests/depth.mjs
node tests/editor.mjs
```

`tests/ui.html` checks the pages themselves, also inside a stand-in for claude.ai. It needs a local server:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8765/tests/ui.html>. It refuses to run where you have saved progress.
