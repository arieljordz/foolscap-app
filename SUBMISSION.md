# Submission: Foolscap

**Candidate:** Ariel P. Sueno

| | |
| --- | --- |
| Live app | https://foolscap-app.onrender.com (the first visit can take a minute while the server wakes up) |
| Walkthrough video | https://drive.google.com/file/d/1wiOsNRO4bouhdxdwoI_Wqz7s6P32BlMf/view?usp=sharing |
| Sign-in | Choose Maya, Jonas or Priya. No password. |

## Included

| Item | Contents |
| --- | --- |
| `README.md` | Setup, project structure, demo accounts, a two-minute sharing review |
| `client/` | React app and its tests |
| `server/` | Express API and its tests |
| `docs/ARCHITECTURE.md` | Priorities, key decisions and tradeoffs |
| `docs/API.md` | Every endpoint |
| `docs/DEPLOYMENT.md` | Render and MongoDB Atlas, step by step |
| `docs/AI_WORKFLOW.md` | AI tools used, what was changed or rejected, verification |
| `ROADMAP.md` | What is done, what comes next, and why |
| `WALKTHROUGH_VIDEO.txt` | Video link |
| `render.yaml` | Render deployment settings |
| `samples/` | Files to try importing |
| `screenshots/` | Document list, editor, sharing, edit conflict |

## Status

**Working:** creating, renaming, editing, autosaving, reopening and deleting documents; rich-text
formatting; importing `.txt`, `.md` and `.docx`; sharing with view or edit access; edit-conflict
protection.

**Partial**

- Sign-in is simulated with three demo accounts.
- Co-editing isn't live. Changes appear when a window regains focus, and conflicts are resolved by
  choosing a version.
- Imports drop images and flatten tables.

**Next, with another 2-4 hours:** version history, Markdown export, and an automated browser test.
