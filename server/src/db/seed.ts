import { DocumentModel, type DocumentRecord } from "../models/Document.js";
import { UserModel, type UserRecord } from "../models/User.js";

/** Demo accounts. Sign-in is simulated: picking a name is enough. */
const USERS: UserRecord[] = [
  { _id: "maya", name: "Maya Okafor", email: "maya@foolscap.test" },
  { _id: "jonas", name: "Jonas Lind", email: "jonas@foolscap.test" },
  { _id: "priya", name: "Priya Raman", email: "priya@foolscap.test" },
];

const DOCUMENTS: Omit<DocumentRecord, "version" | "updatedAt">[] = [
  {
    _id: "seed-launch-plan",
    ownerId: "maya",
    title: "Support portal launch plan",
    content:
      "<p>We open the portal to <strong>every customer</strong> once the pilot group has used it for two weeks.</p>" +
      "<h2>Before launch</h2>" +
      "<ol><li><p>Move the 40 most-read help articles</p></li><li><p>Test sign-in with the pilot group</p></li><li><p>Agree who answers tickets at weekends</p></li></ol>" +
      "<h2>Open questions</h2>" +
      "<ul><li><p>Do we keep the old inbox running, and <em>for how long</em>?</p></li><li><p>Who writes the announcement?</p></li></ul>",
    shares: [
      { userId: "jonas", role: "editor" },
      { userId: "priya", role: "viewer" },
    ],
  },
  {
    _id: "seed-interview-notes",
    ownerId: "jonas",
    title: "Customer interview notes",
    content:
      "<p>Three calls this week. The common thread: people want to know <u>what happens next</u> after they send a request.</p>" +
      "<blockquote><p>I don't mind waiting. I mind not knowing.</p></blockquote>",
    shares: [{ userId: "maya", role: "editor" }],
  },
  {
    _id: "seed-onboarding",
    ownerId: "priya",
    title: "First week checklist",
    content:
      "<ul><li><p>Meet your onboarding partner</p></li><li><p>Set up your laptop</p></li><li><p>Read the support portal launch plan</p></li></ul>",
    shares: [],
  },
];

/**
 * Seeds only a brand-new database, so deleted sample documents stay deleted.
 * Users go last: until they exist, an interrupted seed is simply run again.
 */
export async function seed() {
  if (await UserModel.exists({})) return;
  await insertMissing(DOCUMENTS, (_id, rest) =>
    DocumentModel.updateOne({ _id }, { $setOnInsert: rest }, { upsert: true, setDefaultsOnInsert: true }),
  );
  await insertMissing(USERS, (_id, rest) =>
    UserModel.updateOne({ _id }, { $setOnInsert: rest }, { upsert: true }),
  );
}

async function insertMissing<T extends { _id: string }>(
  records: T[],
  upsert: (id: string, rest: Omit<T, "_id">) => PromiseLike<unknown>,
) {
  for (const { _id, ...rest } of records) await upsert(_id, rest);
}
