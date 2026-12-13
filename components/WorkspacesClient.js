"use client";

import { useCallback, useEffect, useState } from "react";
import { IconCheck, IconCopy, IconPlus, IconUsers } from "./Icons";

export default function WorkspacesClient() {
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Forms
  const [orgName, setOrgName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamEmails, setTeamEmails] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("editor");
  const [latestInviteUrl, setLatestInviteUrl] = useState("");
  const [transferTo, setTransferTo] = useState("");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/workspaces");
      if (!res.ok) throw new Error("Failed to load workspaces");
      const data = await res.json();
      const list = data.workspaces || [];
      setWorkspaces(list);
      setSelectedId((prev) =>
        prev && list.some((w) => w.id === prev) ? prev : list[0]?.id || ""
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/workspaces")
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const list = data.workspaces || [];
        setWorkspaces(list);
        setSelectedId(list[0]?.id || "");
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const current = workspaces.find((w) => w.id === selectedId);
  const canManage = current?.role === "owner" || current?.role === "admin";
  const isOwner = current?.role === "owner";

  const flash = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(""), 3000);
  };

  const createOrg = async (e) => {
    e.preventDefault();
    if (!orgName.trim()) return;
    setError("");
    const res = await fetch("/api/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: orgName.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create organization");
      return;
    }
    setOrgName("");
    setSelectedId(data.workspace.id);
    flash(`Created "${data.workspace.name}"`);
    refresh();
  };

  const createTeam = async (e) => {
    e.preventDefault();
    if (!teamName.trim() || !current) return;
    const res = await fetch(`/api/workspaces/${current.id}/teams`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: teamName.trim(),
        memberEmails: teamEmails.split(",").map((s) => s.trim()).filter(Boolean),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create team");
      return;
    }
    setTeamName("");
    setTeamEmails("");
    flash(`Team "${data.team.name}" created`);
    refresh();
  };

  const createInvite = async (e) => {
    e.preventDefault();
    if (!current) return;
    setError("");
    const res = await fetch(`/api/workspaces/${current.id}/invitations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create invite");
      return;
    }
    setInviteEmail("");
    setLatestInviteUrl(data.invitation.inviteUrl);
    flash("Invite link generated");
    refresh();
  };

  const updateMemberRole = async (userId, role) => {
    if (!current) return;
    await fetch(`/api/workspaces/${current.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ updateMemberRole: { userId, role } }),
    });
    flash("Member role updated");
    refresh();
  };

  const transferOwnership = async (e) => {
    e.preventDefault();
    if (!current || !transferTo) return;
    const res = await fetch(`/api/workspaces/${current.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transferOwnershipTo: transferTo }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Transfer failed");
      return;
    }
    setTransferTo("");
    flash("Ownership transferred");
    refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Workspaces &amp; Teams
          </h1>
          <p className="mt-1 text-sm text-muted">
            Create organizations, manage roles, invite members, and organize teams.
          </p>
        </div>

        <form onSubmit={createOrg} className="flex gap-2">
          <input
            type="text"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="New organization name"
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-white hover:bg-foreground/90"
          >
            <IconPlus className="h-4 w-4" />
            Create
          </button>
        </form>
      </div>

      {message && (
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-700">
          <IconCheck className="h-3.5 w-3.5" />
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-surface" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Workspace Selector List */}
          <div className="space-y-2 lg:col-span-4">
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                type="button"
                onClick={() => setSelectedId(ws.id)}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                  ws.id === selectedId
                    ? "border-accent bg-accent-soft/60"
                    : "border-border bg-surface hover:bg-surface-muted/50"
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">{ws.name}</p>
                  <p className="text-xs capitalize text-muted">
                    {ws.kind} · {ws.members.length} member{ws.members.length === 1 ? "" : "s"}
                  </p>
                </div>
                <span className="rounded-md bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted border border-border">
                  {ws.role}
                </span>
              </button>
            ))}
          </div>

          {/* Active Workspace Details */}
          {current && (
            <div className="space-y-5 lg:col-span-8">
              {/* Members & Role-based Access */}
              <div className="rounded-2xl border border-border bg-surface p-5 card-shadow">
                <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <IconUsers className="h-4 w-4 text-accent" />
                  Members &amp; Roles
                </div>

                <div className="divide-y divide-border">
                  {current.members.map((m) => (
                    <div
                      key={m.userId}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-foreground">
                          {m.email || m.userId}
                        </p>
                        <p className="text-[11px] text-muted">
                          {m.userId === current.ownerId ? "Workspace Owner" : "Member"}
                        </p>
                      </div>

                      {canManage && m.userId !== current.ownerId ? (
                        <select
                          value={m.role}
                          onChange={(e) => updateMemberRole(m.userId, e.target.value)}
                          className="rounded-lg border border-border bg-background px-2 py-1 text-xs font-medium capitalize"
                        >
                          <option value="admin">admin</option>
                          <option value="editor">editor</option>
                          <option value="viewer">viewer</option>
                        </select>
                      ) : (
                        <span className="rounded-md bg-surface-muted px-2.5 py-1 text-xs font-medium capitalize text-foreground">
                          {m.role}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Invitations (Email or Share Link) */}
              {canManage && (
                <div className="rounded-2xl border border-border bg-surface p-5 card-shadow">
                  <h2 className="text-sm font-semibold text-foreground">
                    Invite Members
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    Invite by email (optional) or generate a shareable invite link.
                  </p>

                  <form onSubmit={createInvite} className="mt-3 flex flex-wrap gap-2">
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="teammate@company.com (optional)"
                      className="min-w-[200px] flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                    />
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                      className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium capitalize"
                    >
                      <option value="editor">editor</option>
                      <option value="admin">admin</option>
                      <option value="viewer">viewer</option>
                    </select>
                    <button
                      type="submit"
                      className="rounded-xl bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover"
                    >
                      Create invite link
                    </button>
                  </form>

                  {latestInviteUrl && (
                    <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent-soft/50 px-3 py-2 text-xs">
                      <span className="truncate font-mono text-foreground">
                        {latestInviteUrl}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(latestInviteUrl);
                          flash("Invite link copied");
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-surface px-2.5 py-1 font-medium text-foreground shadow-2xs"
                      >
                        <IconCopy className="h-3.5 w-3.5" />
                        Copy
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Teams */}
              <div className="rounded-2xl border border-border bg-surface p-5 card-shadow">
                <h2 className="text-sm font-semibold text-foreground">Teams</h2>
                <div className="mt-3 space-y-2">
                  {current.teams.length === 0 ? (
                    <p className="text-xs text-muted">No teams created yet.</p>
                  ) : (
                    current.teams.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-foreground">{t.name}</span>
                        <span className="text-muted">
                          {t.memberEmails.length} email(s)
                        </span>
                      </div>
                    ))
                  )}
                </div>

                {canManage && (
                  <form onSubmit={createTeam} className="mt-3 flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Team name (e.g. Design)"
                      className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
                    />
                    <input
                      type="text"
                      value={teamEmails}
                      onChange={(e) => setTeamEmails(e.target.value)}
                      placeholder="emails separated by comma"
                      className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-foreground px-3.5 py-2 text-xs font-medium text-white hover:bg-foreground/90"
                    >
                      Add team
                    </button>
                  </form>
                )}
              </div>

              {/* Ownership Transfer */}
              {isOwner && current.members.length > 1 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
                  <h2 className="text-sm font-semibold text-amber-950">
                    Transfer Ownership
                  </h2>
                  <p className="mt-1 text-xs text-amber-800">
                    Transferring ownership promotes another member to Owner and changes your role to Admin.
                  </p>
                  <form onSubmit={transferOwnership} className="mt-3 flex flex-wrap gap-2">
                    <select
                      value={transferTo}
                      onChange={(e) => setTransferTo(e.target.value)}
                      className="flex-1 rounded-xl border border-amber-200 bg-surface px-3 py-2 text-xs"
                    >
                      <option value="">Select a member…</option>
                      {current.members
                        .filter((m) => m.userId !== current.ownerId)
                        .map((m) => (
                          <option key={m.userId} value={m.userId}>
                            {m.email || m.userId}
                          </option>
                        ))}
                    </select>
                    <button
                      type="submit"
                      disabled={!transferTo}
                      className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      Transfer
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
