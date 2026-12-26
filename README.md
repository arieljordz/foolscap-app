# Foolscap

A small collaborative document editor: write rich-text documents, import files, and share with
teammates as editors or viewers. Built with the MERN stack (MongoDB, Express, React, Node.js) and
TypeScript.

![A shared document open in the editor](screenshots/2-editing-a-shared-document.jpg)

## Run it locally

Requires Node 22.12 or later. No accounts or settings needed.

```
npm install
npm run dev
```

`npm install` also installs both apps. When the terminal says the server is running, open
http://localhost:5173. The API runs on port 5000.

The server needs MongoDB and finds one by itself:

- If MongoDB is running on this computer at the standard port, the server uses it, in a database
  named `foolscap`.
- Otherwise it downloads and starts its own, storing data in `server/data/mongodb`. The first time
  can take several minutes: the download is about 80 to 130 MB on macOS and Linux, but over 800 MB
  on Windows.

To use another database, such as MongoDB Atlas, copy `server/.env.example` to `server/.env` and set
`MONGODB_URI`. Sample data is added to an empty database when the server starts. To start over,
delete the `foolscap` database or the `server/data` folder.

| Command, from this folder | What it does |
| --- | --- |
| `npm run dev` | Starts the server and client, and reloads both on changes |
| `npm test` | Runs all tests, using a temporary local database and never a hosted one |
| `npm run typecheck` | Checks types in both apps |
| `npm run build` | Builds both apps for production |

If the page says the server didn't answer, the server is still starting: choose **Try again**. If
port 5000 is taken, as it often is by AirPlay on a Mac, change `PORT` in `server/.env` and the proxy
address in `client/vite.config.ts`.

## Structure

```
client/          React app (Vite). Deployed as a static site.
  src/pages/       sign-in, document list, document
  src/components/  editor, toolbar, share dialog
  src/hooks/       autosave and small helpers
  tests/           autosave tests
server/          Express API. Deployed as a web service.
  src/routes/      addresses and input checks
  src/services/    document rules, file import, HTML cleaning
  src/models/      MongoDB collections (Mongoose)
  src/middleware/  sign-in check, uploads, errors
  tests/           API tests
docs/            architecture, API, deployment, AI workflow
samples/         files to try importing
render.yaml      Render deployment settings
```

The two apps have their own dependencies and lockfiles, so each can be built and deployed alone.

## Demo accounts

Sign-in is simulated: choose a name, no password.

| Account | Starts with |
| --- | --- |
| Maya Okafor | Owns "Support portal launch plan"; can edit Jonas's notes |
| Jonas Lind | Owns "Customer interview notes"; can edit Maya's plan |
| Priya Raman | Owns "First week checklist"; can only view Maya's plan |

**To review sharing in two minutes**

1. Sign in as Maya, create a document, choose **Share**, and give Jonas "Can edit".
2. Open the app in a second tab and sign in as Jonas. Each tab keeps its own account. The document
   is under **Shared with you**. Edit it.
3. Return to Maya's tab. Jonas's edit appears when the window regains focus.
4. Switch to Priya and open "Support portal launch plan" to see view-only access.

## What it does

- **Documents:** create, rename, edit, delete. Saves automatically after a short pause, or with
  Ctrl+S / Cmd+S.
- **Formatting:** bold, italic, underline, three heading levels, bulleted and numbered lists,
  quotes, undo and redo.
- **Import:** turns a `.txt`, `.md` or `.docx` file of up to 2 MB into a new document. Images are
  dropped and tables become plain paragraphs. Try the files in `samples/`.
- **Sharing:** the owner grants, changes or removes "Can edit" and "Can view" access. The server
  checks permissions on every request.
- **Edit conflicts:** if two people edit at once, the second save is refused. That person can save
  their version as a copy or load the other one; nothing is silently overwritten.

## Known limits

- No live co-editing. An open document catches up when its window regains focus.
- Sign-in is a demo, so anyone with the URL can use any of the three accounts.
- You can only share with the three demo accounts; there are no email invitations.
- On Render's free plan the server sleeps after about 15 minutes without visitors. The next visit can
  take a minute to load, and the page says so. Documents aren't affected.

## More

- [Architecture](docs/ARCHITECTURE.md): how it works, and the main decisions
- [API](docs/API.md): every endpoint
- [Deployment](docs/DEPLOYMENT.md): Render and MongoDB Atlas, step by step
- [AI workflow](docs/AI_WORKFLOW.md): how AI tools were used and checked
- [Roadmap](ROADMAP.md) and [submission summary](SUBMISSION.md)
