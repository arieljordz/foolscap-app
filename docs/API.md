# API

Every address starts with the server's URL: `http://localhost:5000` in development. Requests and
responses are JSON, except file import.

## Signing in

`POST /api/auth/login` returns a token that lasts seven days. Send it with every `/api/documents`
request:

```
Authorization: Bearer <token>
```

## Errors

Errors have a matching HTTP status and a message that can be shown to the user:

```json
{ "error": "You have view-only access to this document." }
```

| Status | Meaning |
| --- | --- |
| 400 | The input is missing or invalid |
| 401 | Not signed in, or the token is invalid or has expired |
| 403 | Your role doesn't allow this |
| 404 | It doesn't exist, or you have no access. The two look the same on purpose. |
| 409 | Someone else saved first |
| 413 | The document or file is too large |
| 415 | Unsupported file type |
| 422 | The file can't be read |

## Endpoints

| Request | Who | Success |
| --- | --- | --- |
| `GET /api/health` | Anyone | 200, or 503 if the database is unavailable |
| `GET /api/auth/users` | Anyone | 200, the demo accounts |
| `POST /api/auth/login` | Anyone | 200, `{ token, user }` |
| `GET /api/documents` | Signed in | 200, documents you own or that are shared with you |
| `POST /api/documents` | Signed in | 201, `{ id }` |
| `POST /api/documents/import` | Signed in | 201, `{ id }` |
| `GET /api/documents/:id` | Owner, editor, viewer | 200, the document |
| `PATCH /api/documents/:id` | Owner, editor | 200, see below |
| `DELETE /api/documents/:id` | Owner | 204 |
| `PUT /api/documents/:id/shares` | Owner | 200, `{ collaborators }` |
| `DELETE /api/documents/:id/shares/:userId` | Owner | 200, `{ collaborators }` |

### Sign in

```json
{ "userId": "maya" }
```

The accounts are `maya`, `jonas` and `priya`.

### Create a document

Both fields are optional. A title can have up to 200 characters, and content up to 1,000,000.

```json
{ "title": "Launch plan", "content": "<p>First draft</p>" }
```

### Read a document

```json
{
  "id": "b2f0…",
  "title": "Launch plan",
  "content": "<p>First draft</p>",
  "version": 1,
  "updatedAt": "2026-01-15T09:30:00.000Z",
  "role": "owner",
  "owner": { "id": "maya", "name": "Maya Okafor", "email": "maya@foolscap.test" },
  "collaborators": [
    { "id": "jonas", "name": "Jonas Lind", "email": "jonas@foolscap.test", "role": "editor" }
  ]
}
```

Items in the list have an `excerpt` and `collaboratorCount` instead of `content`, `version` and
`collaborators`.

### Rename or save

Rename, which returns the saved `{ title }`:

```json
{ "title": "New name" }
```

Save content, which returns the new `{ version }`. `baseVersion` is the version you last read. If
someone has saved since then, the answer is 409 and nothing changes.

```json
{ "content": "<p>Second draft</p>", "baseVersion": 1 }
```

The server removes any markup the editor can't produce, such as scripts.

### Import a file

Send `multipart/form-data` with the file in a field named `file`. It can be `.txt`, `.md` or `.docx`,
up to 2 MB. The file name becomes the title.

### Share

Adds someone, or changes the role they already have. `role` is `editor` or `viewer`.

```json
{ "email": "jonas@foolscap.test", "role": "editor" }
```
