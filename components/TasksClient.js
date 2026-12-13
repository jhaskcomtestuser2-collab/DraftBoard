"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  IconCheck,
  IconClose,
  IconDoc,
  IconGrid,
  IconList,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUsers,
} from "./Icons";

const COLUMNS = [
  { id: "todo", label: "Todo", dot: "bg-slate-400" },
  { id: "in_progress", label: "In Progress", dot: "bg-amber-500" },
  { id: "done", label: "Done", dot: "bg-emerald-500" },
];

const PRIORITY_STYLES = {
  high: "bg-rose-50 text-rose-700 border-rose-200",
  medium: "bg-amber-50 text-amber-800 border-amber-200",
  low: "bg-slate-100 text-slate-700 border-slate-200",
};

const PROJECT_COLORS = ["#2f55ff", "#059669", "#d97706", "#e11d48", "#6366f1", "#141413"];

const AVATAR_COLORS = [
  "bg-[#2f55ff]",
  "bg-[#10b981]",
  "bg-[#f59e0b]",
  "bg-[#e11d48]",
  "bg-[#6366f1]",
  "bg-[#0f172a]",
];

function getInitials(name) {
  const cleaned = String(name || "").trim();
  if (!cleaned) return "?";
  const parts = cleaned.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return cleaned.slice(0, 2).toUpperCase();
}

function getAvatarColor(name) {
  let sum = 0;
  for (let i = 0; i < String(name || "").length; i += 1) {
    sum += name.charCodeAt(i);
  }
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

function isOverdue(dueDate, status) {
  if (!dueDate || status === "done") return false;
  const today = new Date().toISOString().slice(0, 10);
  return dueDate < today;
}

export default function TasksClient() {
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState("all");
  const [tasks, setTasks] = useState([]);
  const [workspaceMembers, setWorkspaceMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [view, setView] = useState("board"); // board | list
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [showWorkload, setShowWorkload] = useState(true);

  // Create Project Modal
  const [newProjOpen, setNewProjOpen] = useState(false);
  const [newProjName, setNewProjName] = useState("");
  const [newProjDesc, setNewProjDesc] = useState("");
  const [newProjColor, setNewProjColor] = useState("#2f55ff");
  const [newProjLead, setNewProjLead] = useState("");
  const [newProjMembers, setNewProjMembers] = useState("");

  // Add Member to Active Project (or quick-add on All Projects)
  const [memberDraft, setMemberDraft] = useState("");
  const [extraPeople, setExtraPeople] = useState([]);

  // New Task Form
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("medium");

  const fetchTasks = async (showSpinner = false) => {
    if (showSpinner) setSyncing(true);
    try {
      const res = await fetch("/api/tasks?sync=true");
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks || []);
      }
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/projects").then((r) => (r.ok ? r.json() : { projects: [] })),
      fetch("/api/tasks?sync=true").then((r) => (r.ok ? r.json() : { tasks: [] })),
      fetch("/api/workspaces").then((r) => (r.ok ? r.json() : { workspaces: [] })),
    ])
      .then(([projData, taskData, wsData]) => {
        if (!active) return;
        setProjects(projData.projects || []);
        setTasks(taskData.tasks || []);
        const emails = new Set();
        for (const ws of wsData.workspaces || []) {
          for (const m of ws.members || []) {
            if (m.email) emails.add(m.email);
          }
          for (const t of ws.teams || []) {
            for (const em of t.memberEmails || []) {
              if (em) emails.add(em);
            }
          }
        }
        setWorkspaceMembers([...emails]);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  // Tasks scoped to active project (or all)
  const scopedTasks = useMemo(() => {
    if (activeProjectId === "all") return tasks;
    return tasks.filter((t) => t.projectId === activeProjectId);
  }, [tasks, activeProjectId]);

  // People list scoped to active project (or all)
  const people = useMemo(() => {
    const set = new Set();
    if (activeProject) {
      if (activeProject.leadEmail) set.add(activeProject.leadEmail);
      for (const m of activeProject.members || []) set.add(m);
    } else {
      for (const m of workspaceMembers) set.add(m);
      for (const ep of extraPeople) set.add(ep);
      for (const p of projects) {
        if (p.leadEmail) set.add(p.leadEmail);
        for (const m of p.members || []) set.add(m);
      }
    }
    for (const t of scopedTasks) {
      if (t.assignee?.trim()) set.add(t.assignee.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [activeProject, extraPeople, projects, scopedTasks, workspaceMembers]);

  const createProject = async (e) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newProjName.trim(),
        description: newProjDesc.trim(),
        color: newProjColor,
        leadEmail: newProjLead.trim(),
        members: newProjMembers
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setProjects((prev) => [...prev, data.project]);
      setActiveProjectId(data.project.id);
      setAssigneeFilter("all");
      setNewProjOpen(false);
      setNewProjName("");
      setNewProjDesc("");
      setNewProjLead("");
      setNewProjMembers("");
    }
  };

  const patchProject = async (id, patch) => {
    const res = await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      setProjects((prev) => prev.map((p) => (p.id === id ? data.project : p)));
    }
  };

  const deleteProject = async (id) => {
    if (!window.confirm("Delete this project tracker? Its tasks will move back to All Projects.")) {
      return;
    }
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setTasks((prev) => prev.map((t) => (t.projectId === id ? { ...t, projectId: null } : t)));
      setActiveProjectId("all");
    }
  };

  const addMemberToActive = async (e) => {
    e.preventDefault();
    const cleaned = memberDraft.trim();
    if (!cleaned) return;
    if (activeProject) {
      await patchProject(activeProject.id, { addMember: cleaned });
    } else {
      setExtraPeople((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]));
    }
    setMemberDraft("");
  };

  const createTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: activeProjectId === "all" ? null : activeProjectId,
        title: title.trim(),
        assignee: assignee.trim(),
        dueDate,
        priority,
        status: "todo",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setTasks((prev) => [data.task, ...prev]);
      setTitle("");
      setAssignee("");
      setDueDate("");
      setPriority("medium");
    }
  };

  const updateTask = async (id, patch) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
  };

  const deleteTask = async (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
  };

  const q = search.trim().toLowerCase();
  const visible = scopedTasks.filter((t) => {
    if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
    if (sourceFilter !== "all" && t.sourceType !== sourceFilter) return false;
    if (assigneeFilter === "__unassigned__" && t.assignee?.trim()) return false;
    if (
      assigneeFilter !== "all" &&
      assigneeFilter !== "__unassigned__" &&
      (t.assignee || "").trim() !== assigneeFilter
    ) {
      return false;
    }
    if (
      q &&
      !t.title.toLowerCase().includes(q) &&
      !(t.assignee || "").toLowerCase().includes(q) &&
      !(t.sourceTitle || "").toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const counts = useMemo(() => {
    const total = scopedTasks.length;
    const done = scopedTasks.filter((t) => t.status === "done").length;
    const inProgress = scopedTasks.filter((t) => t.status === "in_progress").length;
    const overdue = scopedTasks.filter((t) => isOverdue(t.dueDate, t.status)).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, inProgress, overdue, pct };
  }, [scopedTasks]);

  const workload = useMemo(() => {
    return people.map((person) => {
      const mine = scopedTasks.filter((t) => (t.assignee || "").trim() === person);
      return {
        person,
        isLead: activeProject?.leadEmail === person,
        total: mine.length,
        open: mine.filter((t) => t.status !== "done").length,
        done: mine.filter((t) => t.status === "done").length,
      };
    });
  }, [activeProject, people, scopedTasks]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {activeProject ? activeProject.name : "Project Tracker"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {activeProject?.description ||
              "Manage multiple projects, assign project leads & members, and track every task."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNewProjOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-foreground px-3.5 py-2 text-xs font-medium text-white hover:bg-foreground/90"
          >
            <IconPlus className="h-3.5 w-3.5" />
            New project
          </button>
          <button
            type="button"
            onClick={() => setShowWorkload((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
              showWorkload
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-surface text-foreground hover:bg-surface-muted"
            }`}
          >
            <IconUsers className="h-3.5 w-3.5" />
            Team
          </button>
          <button
            type="button"
            onClick={() => fetchTasks(true)}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground hover:bg-surface-muted disabled:opacity-60"
          >
            <IconCheck className="h-3.5 w-3.5 text-emerald-600" />
            {syncing ? "Syncing…" : "Sync docs"}
          </button>
        </div>
      </div>

      {/* Multi-Project Switcher Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveProjectId("all");
            setAssigneeFilter("all");
          }}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
            activeProjectId === "all"
              ? "border-foreground bg-foreground text-white"
              : "border-border bg-surface text-muted hover:text-foreground"
          }`}
        >
          All Projects
          <span className="font-mono text-[10px] opacity-75">{tasks.length}</span>
        </button>

        {projects.map((p) => {
          const count = tasks.filter((t) => t.projectId === p.id).length;
          const active = activeProjectId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setActiveProjectId(p.id);
                setAssigneeFilter("all");
              }}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                active
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface text-foreground hover:bg-surface-muted"
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
              {p.name}
              <span className="font-mono text-[10px] text-muted">{count}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setNewProjOpen(true)}
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-accent/60 bg-accent-soft/40 px-3.5 py-1.5 text-xs font-medium text-accent transition hover:bg-accent-soft"
        >
          <IconPlus className="h-3.5 w-3.5" />
          New project
        </button>
      </div>

      {/* Active Project Lead & Members Management Card */}
      {activeProject && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5">
          <div className="flex flex-wrap items-center gap-4">
            {/* Project Lead Selector */}
            <div>
              <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                Project Lead
              </p>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold text-white ${getAvatarColor(activeProject.leadEmail)}`}
                >
                  {getInitials(activeProject.leadEmail)}
                </span>
                <select
                  value={activeProject.leadEmail || ""}
                  onChange={(e) => patchProject(activeProject.id, { leadEmail: e.target.value })}
                  aria-label="Select project lead"
                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground outline-none focus:border-accent"
                >
                  <option value="">No lead assigned</option>
                  {people.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <span className="hidden h-9 w-px bg-border sm:block" />

            {/* Project Status */}
            <div>
              <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                Status
              </p>
              <select
                value={activeProject.status}
                onChange={(e) => patchProject(activeProject.id, { status: e.target.value })}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium capitalize"
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <span className="hidden h-9 w-px bg-border sm:block" />

            {/* Add Person Specifically to this Project */}
            <div>
              <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                Add member to project
              </p>
              <form onSubmit={addMemberToActive} className="flex gap-1.5">
                <input
                  type="text"
                  list="draftboard-all-people"
                  value={memberDraft}
                  onChange={(e) => setMemberDraft(e.target.value)}
                  placeholder="name or email…"
                  className="w-40 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium text-white hover:bg-foreground/90"
                >
                  Add
                </button>
              </form>
            </div>
          </div>

          <button
            type="button"
            onClick={() => deleteProject(activeProject.id)}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50"
          >
            <IconTrash className="h-3.5 w-3.5" />
            Delete project
          </button>
        </div>
      )}

      {/* Global Datalist */}
      <datalist id="draftboard-all-people">
        {people.map((p) => (
          <option key={p} value={p} />
        ))}
        {workspaceMembers.map((m) => (
          <option key={`ws-${m}`} value={m} />
        ))}
      </datalist>

      {/* KPI Summary + Progress Bar */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Total tasks</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">{counts.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">In Progress</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-amber-600">{counts.inProgress}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Overdue</p>
          <p className={`mt-1 text-2xl font-semibold tracking-tight ${counts.overdue > 0 ? "text-rose-600" : "text-foreground"}`}>
            {counts.overdue}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4 sm:col-span-2">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Completion</p>
            <p className="font-mono text-xs font-semibold text-foreground">
              {counts.done}/{counts.total} ({counts.pct}%)
            </p>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${counts.pct}%` }} />
          </div>
        </div>
      </div>

      {/* Team Workload Breakdown */}
      {showWorkload && (
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
              {activeProject ? `${activeProject.name} team` : "Team workload"} ({people.length})
            </p>
            <form onSubmit={addMemberToActive} className="flex items-center gap-1.5">
              <input
                type="text"
                list="draftboard-all-people"
                value={memberDraft}
                onChange={(e) => setMemberDraft(e.target.value)}
                placeholder={activeProject ? `Add to ${activeProject.name}…` : "Add person (name/email)…"}
                className="w-48 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-accent"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-white hover:bg-foreground/90"
              >
                <IconPlus className="h-3 w-3" />
                Add
              </button>
            </form>
          </div>
          {workload.length === 0 ? (
            <p className="text-xs text-muted">Add a person above or assign a task to see workload.</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {workload.map((w) => (
                <div
                  key={w.person}
                  className={`flex items-center justify-between rounded-xl border p-3 transition ${
                    assigneeFilter === w.person
                      ? "border-accent bg-accent-soft/50"
                      : "border-border bg-background"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setAssigneeFilter((prev) => (prev === w.person ? "all" : w.person))}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white ${getAvatarColor(w.person)}`}
                    >
                      {getInitials(w.person)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-xs font-semibold text-foreground">{w.person}</p>
                        {w.isLead && (
                          <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-amber-800">
                            Lead
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted">
                        {w.open} open · {w.done} done
                      </p>
                    </div>
                  </button>

                  {activeProject && (
                    <div className="ml-2 flex shrink-0 items-center gap-1">
                      {!w.isLead && (
                        <button
                          type="button"
                          onClick={() => patchProject(activeProject.id, { leadEmail: w.person })}
                          title="Make Project Lead"
                          className="rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] text-muted hover:text-foreground"
                        >
                          Make lead
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => patchProject(activeProject.id, { removeMember: w.person })}
                        title="Remove from project"
                        className="rounded p-1 text-muted hover:bg-rose-50 hover:text-rose-600"
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Create Task Bar */}
      <form onSubmit={createTask} className="grid gap-2.5 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-12">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={activeProject ? `Add task to ${activeProject.name}…` : "Add a new task…"}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent sm:col-span-4"
        />
        <input
          type="text"
          list="draftboard-all-people"
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          placeholder="Assign person…"
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent sm:col-span-2"
        />
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs outline-none focus:border-accent sm:col-span-2"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs font-medium capitalize sm:col-span-2"
        >
          <option value="low">Low priority</option>
          <option value="medium">Medium</option>
          <option value="high">High priority</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-xs font-medium text-white hover:bg-foreground/90 sm:col-span-2"
        >
          <IconPlus className="h-3.5 w-3.5" />
          Add task
        </button>
      </form>

      {/* Filters & View Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks or people…"
              className="w-48 rounded-lg border border-border bg-surface py-1.5 pl-8 pr-3 text-xs outline-none focus:border-accent"
            />
          </div>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
          >
            <option value="all">All people</option>
            <option value="__unassigned__">Unassigned</option>
            {people.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
          >
            <option value="all">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
          >
            <option value="all">All sources</option>
            <option value="document">From Documents</option>
            <option value="manual">Manual tasks</option>
          </select>
        </div>

        <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setView("board")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium ${
              view === "board" ? "bg-foreground text-white" : "text-muted hover:text-foreground"
            }`}
          >
            <IconGrid className="h-3.5 w-3.5" />
            Board
          </button>
          <button
            type="button"
            onClick={() => setView("list")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium ${
              view === "list" ? "bg-foreground text-white" : "text-muted hover:text-foreground"
            }`}
          >
            <IconList className="h-3.5 w-3.5" />
            List
          </button>
        </div>
      </div>

      {/* Board / List */}
      {loading ? (
        <div className="h-44 animate-pulse rounded-2xl border border-border bg-surface" />
      ) : view === "board" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const colTasks = visible.filter((t) => t.status === col.id);
            return (
              <div key={col.id} className="flex flex-col rounded-2xl border border-border bg-[#f6f5f2] p-3.5">
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                    {col.label}
                  </div>
                  <span className="font-mono text-[11px] text-muted">{colTasks.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted">
                      No tasks
                    </p>
                  ) : (
                    colTasks.map((task) => {
                      const overdue = isOverdue(task.dueDate, task.status);
                      return (
                        <div
                          key={task.id}
                          className={`rounded-xl border bg-surface p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
                            overdue ? "border-rose-300" : "border-border"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className={`text-sm font-medium leading-snug ${task.status === "done" ? "text-muted line-through" : "text-foreground"}`}>
                              {task.title}
                            </p>
                            <button
                              type="button"
                              onClick={() => deleteTask(task.id)}
                              className="shrink-0 rounded p-1 text-muted hover:bg-rose-50 hover:text-rose-600"
                            >
                              <IconTrash className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <select
                              value={task.priority}
                              onChange={(e) => updateTask(task.id, { priority: e.target.value })}
                              className={`rounded-md border px-1.5 py-0.5 font-medium capitalize outline-none ${
                                PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium
                              }`}
                            >
                              <option value="low">low</option>
                              <option value="medium">medium</option>
                              <option value="high">high</option>
                            </select>
                            {projects.length > 0 && (
                              <select
                                value={task.projectId || ""}
                                onChange={(e) => updateTask(task.id, { projectId: e.target.value || null })}
                                className="rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted"
                              >
                                <option value="">No project</option>
                                {projects.map((p) => (
                                  <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                              </select>
                            )}
                            {overdue && (
                              <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                                Overdue
                              </span>
                            )}
                          </div>

                          <div className="mt-2.5 flex items-center gap-2">
                            <span
                              className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white ${
                                task.assignee ? getAvatarColor(task.assignee) : "bg-slate-300"
                              }`}
                            >
                              {getInitials(task.assignee)}
                            </span>
                            <input
                              type="text"
                              list="draftboard-all-people"
                              value={task.assignee || ""}
                              placeholder="Unassigned"
                              onChange={(e) => updateTask(task.id, { assignee: e.target.value })}
                              className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-[11px] outline-none hover:border-border focus:border-accent"
                            />
                            <input
                              type="date"
                              value={task.dueDate || ""}
                              onChange={(e) => updateTask(task.id, { dueDate: e.target.value })}
                              className={`rounded px-1 py-0.5 font-mono text-[10px] ${overdue ? "font-semibold text-rose-600" : "text-muted"}`}
                            />
                          </div>

                          {task.sourceFileId && (
                            <Link
                              href={`/document/${task.sourceFileId}`}
                              className="mt-2 flex items-center gap-1 truncate text-[11px] text-accent hover:underline"
                            >
                              <IconDoc className="h-3 w-3 shrink-0" />
                              <span className="truncate">{task.sourceTitle || "Source doc"}</span>
                            </Link>
                          )}

                          <div className="mt-2.5 border-t border-border pt-2">
                            <select
                              value={task.status}
                              onChange={(e) => updateTask(task.id, { status: e.target.value })}
                              className="w-full rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium"
                            >
                              <option value="todo">Todo</option>
                              <option value="in_progress">In Progress</option>
                              <option value="done">Done</option>
                            </select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-[#f8f7f4] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Assignee</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Due</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((task) => {
                const overdue = isOverdue(task.dueDate, task.status);
                return (
                  <tr key={task.id} className="hover:bg-background/60">
                    <td className="px-4 py-3 font-medium text-foreground">{task.title}</td>
                    <td className="px-4 py-3">
                      <select
                        value={task.projectId || ""}
                        onChange={(e) => updateTask(task.id, { projectId: e.target.value || null })}
                        className="rounded border border-border bg-background px-2 py-1 text-[11px]"
                      >
                        <option value="">None</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        list="draftboard-all-people"
                        value={task.assignee || ""}
                        placeholder="Assign…"
                        onChange={(e) => updateTask(task.id, { assignee: e.target.value })}
                        className="w-28 rounded border border-transparent bg-transparent px-1 py-0.5 text-xs hover:border-border"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={task.status}
                        onChange={(e) => updateTask(task.id, { status: e.target.value })}
                        className="rounded border border-border bg-background px-2 py-1 text-[11px]"
                      >
                        <option value="todo">Todo</option>
                        <option value="in_progress">In Progress</option>
                        <option value="done">Done</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={task.priority}
                        onChange={(e) => updateTask(task.id, { priority: e.target.value })}
                        className={`rounded border px-2 py-1 text-[11px] capitalize ${PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium}`}
                      >
                        <option value="low">low</option>
                        <option value="medium">medium</option>
                        <option value="high">high</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="date"
                        value={task.dueDate || ""}
                        onChange={(e) => updateTask(task.id, { dueDate: e.target.value })}
                        className={`font-mono text-[11px] ${overdue ? "font-semibold text-rose-600" : "text-muted"}`}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        className="rounded p-1 text-muted hover:bg-rose-50 hover:text-rose-600"
                      >
                        <IconTrash className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* New Project Modal */}
      {newProjOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-xs"
          onClick={() => setNewProjOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 canvas-shadow"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Create Project Tracker</h2>
              <button type="button" onClick={() => setNewProjOpen(false)} className="rounded p-1 text-muted hover:bg-surface-muted">
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={createProject} className="mt-4 space-y-3.5 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Project name</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  placeholder="e.g. Website Redesign"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Description (optional)</label>
                <input
                  type="text"
                  value={newProjDesc}
                  onChange={(e) => setNewProjDesc(e.target.value)}
                  placeholder="Goals or scope…"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Project Lead (Leader)</label>
                <input
                  type="text"
                  list="draftboard-all-people"
                  value={newProjLead}
                  onChange={(e) => setNewProjLead(e.target.value)}
                  placeholder="Leader email or name (defaults to you)"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Team members (comma-separated)</label>
                <input
                  type="text"
                  value={newProjMembers}
                  onChange={(e) => setNewProjMembers(e.target.value)}
                  placeholder="alice@company.com, bob@company.com"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Color</label>
                <div className="flex gap-2">
                  {PROJECT_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewProjColor(hex)}
                      style={{ backgroundColor: hex }}
                      className={`h-6 w-6 rounded-full border-2 ${
                        newProjColor === hex ? "scale-110 border-foreground" : "border-transparent"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewProjOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-medium hover:bg-surface-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-foreground px-4 py-2 text-xs font-medium text-white hover:bg-foreground/90"
                >
                  Create project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
