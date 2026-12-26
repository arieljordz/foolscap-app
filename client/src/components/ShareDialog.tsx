import { useState, type FormEvent } from "react";
import { api, messageOf } from "../api";
import type { Collaborator, DocumentDetail, ShareRole, User } from "../types";
import { Dialog } from "./Dialog";

export function ShareDialog({
  document,
  users,
  onChange,
  onClose,
}: {
  document: DocumentDetail;
  users: User[];
  onChange: (collaborators: Collaborator[]) => void;
  onClose: () => void;
}) {
  const { owner, collaborators } = document;
  const isOwner = document.role === "owner";
  const available = users.filter(
    (u) => u.id !== owner.id && !collaborators.some((c) => c.id === u.id),
  );
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function update(request: Promise<{ collaborators: Collaborator[] }>) {
    setBusy(true);
    setError("");
    try {
      onChange((await request).collaborators);
      setEmail("");
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(false);
  }

  const path = `/documents/${document.id}/shares`;
  const setAccess = (person: string, access: ShareRole) =>
    update(api(path, "PUT", { email: person, role: access }));

  const share = (event: FormEvent) => {
    event.preventDefault();
    void setAccess(email, role);
  };

  return (
    <Dialog title={isOwner ? "Share this document" : "Who has access"} onClose={onClose}>
      {isOwner && available.length > 0 && (
        <form className="share-form" onSubmit={share}>
          <select aria-label="Person" required value={email} onChange={(e) => setEmail(e.target.value)}>
            <option value="">Choose a person</option>
            {available.map((u) => (
              <option key={u.id} value={u.email}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
          <RoleSelect label="Access" value={role} onChange={setRole} disabled={busy} />
          <button className="button primary" disabled={busy || !email}>
            Share
          </button>
        </form>
      )}
      {error && <p className="notice error" role="alert">{error}</p>}

      <ul className="people">
        <li>
          <Person user={owner} />
          <span className="hint">Owner</span>
        </li>
        {collaborators.map((c) => (
          <li key={c.id}>
            <Person user={c} />
            {isOwner ? (
              <>
                <RoleSelect
                  label={`Access for ${c.name}`}
                  value={c.role}
                  disabled={busy}
                  onChange={(next) => setAccess(c.email, next)}
                />
                <button
                  className="link"
                  disabled={busy}
                  aria-label={`Remove ${c.name}`}
                  onClick={() => update(api(`${path}/${c.id}`, "DELETE"))}
                >
                  Remove
                </button>
              </>
            ) : (
              <span className="hint">{c.role === "editor" ? "Can edit" : "Can view"}</span>
            )}
          </li>
        ))}
      </ul>
      {!isOwner && <p className="hint">Only {owner.name} can change who has access.</p>}

      <div className="dialog-actions">
        <button className="button" onClick={onClose}>
          Done
        </button>
      </div>
    </Dialog>
  );
}

const Person = ({ user }: { user: User }) => (
  <span className="person">
    <strong>{user.name}</strong>
    <span>{user.email}</span>
  </span>
);

function RoleSelect({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: ShareRole;
  onChange: (role: ShareRole) => void;
  disabled?: boolean;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as ShareRole)}
    >
      <option value="editor">Can edit</option>
      <option value="viewer">Can view</option>
    </select>
  );
}
