# AI workflow note

## Tools

Claude Code (Claude Opus 5.6) in the Claude desktop app, including its built-in browser for testing
the running app.

## How the work was split

I gave Claude Code the assignment brief. It proposed the scope and architecture, wrote the
application code, tests and first drafts of these documents, and tested the app in a browser.

I chose the MERN stack (MongoDB, Express, React and Node.js), with separate client and server folders to
match how I deploy, then deployed the app to Render myself. I also recorded the walkthrough.

## Where AI sped things up

- Producing the API, data layer and interface together with consistent types and error messages.
- Working through failure cases, such as saves that overlap or fail partway.

## AI output that was changed or rejected

| Problem in the AI's earlier output | How it was found | Fix |
| --- | --- | --- |
| Clicking in a document, without typing, triggered a save. This could cause false conflicts. | Browser test | Turned off the editor helper that adds an empty last paragraph |
| When two actions waited on the same save, the second gave up. "All documents" could do nothing. | Rereading the code | The wait now loops until it is clear to save, and a test covers it |
| "New document" became clickable again before the page changed, so a slow load could create duplicates | Browser test | The button stays disabled until navigation |
| Lockfiles lacked the build tool's platform files, which would break fresh installs | Running the tests | Regenerated them from an empty folder |
| The client was one large file, so the sign-in page downloaded the whole editor | Production build output | The editor now loads only when a document is opened |

## How it was verified

- **Automated:** 31 server tests against a real MongoDB, and 7 tests of the autosave hook.
  [The architecture note](ARCHITECTURE.md#testing) lists what they cover.
- **By hand, in a browser, on the production builds:** two accounts in two tabs, formatting, sharing,
  a real edit conflict, importing a Word file, view-only access and a phone-sized screen. Deletion was
  checked in development mode.
- **Static:** the type check and production builds pass.
