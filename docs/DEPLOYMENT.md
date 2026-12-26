# Deploy to Render with MongoDB Atlas

| Part | Where it runs | Render type |
| --- | --- | --- |
| `server/` | Render | Web Service |
| `client/` | Render | Static Site |
| Data | MongoDB Atlas | None |

All three have free plans that cover this app. The data is on Atlas because the disk on Render's free
plan is wiped whenever the server restarts.

## 1. Create the database

1. In MongoDB Atlas, create a free cluster.
2. Under **Database Access**, add a user with a generated password and permission to read and write.
3. Under **Network Access**, allow `0.0.0.0/0`. This lets any address try to connect, so the
   database password is what protects the data. For tighter access, allow only the outbound addresses
   that Render lists for your server.
4. Choose **Connect > Drivers** and copy the connection string (`mongodb+srv://...`). Put the
   password in it. Data goes in a database named `foolscap` unless the string names another.

Never commit the connection string. It belongs only in Render's settings and in `server/.env`, which
Git ignores.

## 2. Deploy both apps

Push the repository to GitHub first. It can be private. Then use one of these options.

### Option A: Blueprint

`render.yaml` describes both services, so Render can create them together.

1. In Render, choose **New > Blueprint** and select the repository.
2. Paste the connection string when Render asks for `MONGODB_URI`. It generates `TOKEN_SECRET`, and
   gives the client the server's address.

### Option B: By hand

Create the server first, because the client needs its address.

**Server: New > Web Service**

| Setting | Value |
| --- | --- |
| Root Directory | `server` |
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| `NODE_VERSION` | `22` |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | The Atlas connection string |
| `TOKEN_SECRET` | A long random value; Render can generate one |

**Client: New > Static Site**

| Setting | Value |
| --- | --- |
| Root Directory | `client` |
| Build Command | `npm ci --include=dev && npm run build` |
| Publish Directory | `dist` |
| `NODE_VERSION` | `22` |
| `VITE_API_URL` | The server's address, such as `https://foolscap-server.onrender.com` |

Then, under **Redirects/Rewrites**, add a **Rewrite** from `/*` to `/index.html`. Without it, opening
or refreshing a document link shows "Not Found".

## 3. Check it

1. Open `/api/health` on the server's address. It should show `{"status":"ok"}`.
2. Open the client's address and sign in as Maya. The sample documents should be there.
3. Open a document and refresh the page. It should open again.
4. In a second tab, sign in as Jonas and check that shared documents appear.

**Optional:** set `CLIENT_URL` on the server to the client's address, so that browsers refuse API
calls from other sites.

Later pushes to the repository redeploy both apps.

## If something goes wrong

| What you see | Likely cause |
| --- | --- |
| Server log: `MONGODB_URI must be set in production.` | The setting is missing. The same applies to `TOKEN_SECRET`. |
| Server log: `Could not connect to MongoDB.` | Wrong password in the connection string, or Atlas Network Access blocks Render. A password with symbols such as `@` or `/` must be URL-encoded. |
| Client: "The server is waking up" | Normal on the free plan after about 15 minutes without visitors |
| Client: "Can't reach the server" | `VITE_API_URL` is wrong, or `CLIENT_URL` doesn't match the client's address |
| Client: "The server didn't answer properly" | `VITE_API_URL` is missing, so the client is calling itself |
| "Not Found" when refreshing a document | The rewrite rule is missing |

`VITE_API_URL` is built into the client, so redeploy the client after changing it.
