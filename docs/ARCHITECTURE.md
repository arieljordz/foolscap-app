# Architecture note

## Shape

Two apps in one repository. The client is plain files once built; only the server holds secrets or
reaches the database.

```
client/   React            pages, TipTap editor, useAutosave
   |      JSON over HTTPS, with a sign-in token in the Authorization header
server/   Express
   |        routes/        check the input, call a service, return JSON
   |        services/      document and permission rules, file import, HTML cleaning
   |        models/        Mongoose schemas
MongoDB   a local server in development, Atlas when deployed
```

There are two collections: `users`, and `documents`. A document holds its owner, title, HTML,
version, and a `shares` list of who has access and their role. The list lives inside the document
because the two are always read together, and deleting a document then removes its access list in the
same step.

## What I prioritized

1. **Never losing someone's writing.** Autosave is where a document editor earns or loses trust.
   Unsaved text is kept until the server confirms it, network failures retry, and conflicts offer a
   choice.
2. **Access rules that hold on the server.** Every function in `services/documents.ts` checks the
   caller's role first. The client hides what you can't do, but nothing relies on that. A document
   you can't access returns the same 404 as one that doesn't exist.
3. **A coherent editing experience** over a long feature list.

## How a save works

1. The editor hands each change to `useAutosave`, which waits for a pause in typing.
2. It sends the HTML with the version the edit was based on. Only one save runs at a time.
3. The server checks the role and cleans the HTML. MongoDB then updates the document only if its
   version still matches, in one atomic step.
4. If the version has moved on, the server answers 409 and the editor asks the person what to do.
   If the server can't be reached, the text stays in the editor and is retried every five seconds.

Renaming doesn't change the version, so a rename never conflicts with someone typing.

## Key decisions

| Decision | Why | Cost |
| --- | --- | --- |
| Separate client and server | Each deploys on its own, and the client is served as static files | Two services to configure, and calls between two addresses |
| Sign-in token in a header, not a cookie | On Render the two apps have different `onrender.com` addresses, which browsers treat as unrelated sites and may block cookies between | A script running in the page could read the token, so stored HTML is strictly cleaned |
| Token kept per browser tab | Two tabs can be two people, which makes sharing easy to review | Closing the tab signs out |
| Version check on save, not live co-editing | Prevents silent overwrites with one integer and one atomic update. Live co-editing needs a merging data format and a socket server. | People editing together must resolve conflicts by hand |
| Store cleaned HTML | Imports and the editor share one format and one allowlist, so scripts can't get in through either | Harder to query or migrate than structured JSON |
| MongoDB with access lists inside documents | A document and its access list are one natural record | No foreign keys, so the app must keep user references valid |
| Two copies of the response types | The apps stay independent and need no shared build step | A change must be made in both `types.ts` files |

A production server refuses to start without its settings or its database, so a bad deploy fails
visibly.

## Testing

- **Server:** 31 tests send real HTTP requests to the Express app, backed by a real MongoDB. They
  cover each role's permissions, simultaneous saves and shares, unsafe HTML, tokens, and good and bad
  files of each type.
- **Client:** 7 tests cover the autosave hook, where a bug would lose writing: overlapping saves,
  retries, conflicts, lost access and leaving the page.

Screens and the full client-to-server path were checked by hand in a browser.

## Deliberately left out

Live cursors, comments, version history, export, folders, search, images and tables, email
invitations, and real accounts. [The roadmap](../ROADMAP.md) says which come next and why.
