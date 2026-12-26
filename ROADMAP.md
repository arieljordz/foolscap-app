# Roadmap

What has been built, what comes next, and why in that order.

## Done

| Phase | Result |
| --- | --- |
| 1. Monorepo setup | Separate `client` and `server` apps with pinned dependencies and shared commands |
| 2. Server foundation | Express, MongoDB, demo sign-in with signed tokens, consistent errors |
| 3. Documents and sharing | Owner, editor and viewer roles, edit-conflict protection, HTML cleaning |
| 4. File import | `.txt`, `.md` and `.docx` |
| 5. React client | Sign-in and the document list |
| 6. Editor | Rich text, autosave and the share dialog |
| 7. Deployment setup | Render settings for both apps |
| 8. Documentation | Setup, architecture, API, deployment and AI workflow |

Each phase has its own commit, with its tests.

## To finish the submission

- [x] Deploy to Render and test the live URL
- [x] Complete the personal section of `docs/AI_WORKFLOW.md`
- [x] Record the walkthrough video
- [x] Add both links to `SUBMISSION.md`

## Next: another 2-4 hours

1. **Version history.** Keep a snapshot when a document is saved and let people restore one. This
   protects writing better than anything else on the list, and saves already carry a version number.
2. **Export to Markdown.** People can bring files in but can't yet take them out.
3. **Automated browser test** of the main path: sign in, write, share, and open as someone else.

## Later: needed before real use

1. **Real sign-in.** Today anyone with the URL can use any demo account. This blocks everything else
   in this section.
2. **Invitations by email,** so documents can be shared beyond the three demo accounts.
3. **Search and paging** for the document list, which currently loads every document.
4. **Error monitoring and backups.**

## Only if people need it

- **Live co-editing.** It would remove edit conflicts, but it needs a different storage format and a
  permanent connection to each browser. First find out how often conflicts happen.
- **Comments and suggestions.** Best built after live co-editing, because both must track positions in
  text that keeps changing.
- **Images and tables,** in the editor and in imports.

## Not planned

Matching Google Docs feature for feature, offline editing, and folders. Search is likely to serve a
small team better than folders.
