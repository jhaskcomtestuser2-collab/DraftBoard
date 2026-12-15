import { collab, getVersion, receiveTransaction, sendableSteps } from "prosemirror-collab";
import { Step } from "@tiptap/pm/transform";
import { saveOfflineDoc } from "./idb.js";

export function applyDocumentBatch(editor, batch) {
  if (batch.version !== getVersion(editor.state)) throw new Error("Document version gap");
  const steps = batch.steps.map((json) => Step.fromJSON(editor.schema, json));
  const tr = receiveTransaction(
    editor.state,
    steps,
    steps.map(() => batch.clientID),
    { mapSelectionBackward: true },
  );
  editor.view.dispatch(tr.setMeta("preventUpdate", true).setMeta("addToHistory", false));
}

// MongoDB establishes a single order for edits. SSE wakes other clients immediately;
// the periodic pull also works across server instances and after a disconnect.
export function startDocumentSync({ editor, file, documentId, refresh, setTitle, status, notify }) {
  const url = "/api/files/" + documentId + "/sync";
  const clientID = globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random();
  let stopped = false,
    running = false,
    again = false,
    timer = null,
    rename;
  let title = file.title || "Untitled Document";
  let plugin;
  let conflict = null;
  function load(snapshot) {
    conflict = null;
    if (plugin) editor.unregisterPlugin(plugin.spec.key);
    editor
      .chain()
      .setContent(snapshot.content || "", { emitUpdate: false })
      .setMeta("addToHistory", false)
      .run();
    plugin = collab({ version: snapshot.docVersion ?? snapshot.version ?? 0, clientID });
    editor.registerPlugin(plugin);
    refresh(editor);
  }
  load(file);
  function cache() {
    saveOfflineDoc(documentId, { title, content: editor.getHTML(), docVersion: getVersion(editor.state) });
  }
  function schedule(delay = 0) {
    if (stopped) return;
    if (timer !== null && delay) return;
    clearTimeout(timer);
    timer = setTimeout(sync, delay);
  }
  async function sync() {
    clearTimeout(timer);
    timer = null;
    if (stopped || editor.isDestroyed || conflict) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    const pending = sendableSteps(editor.state);
    const version = getVersion(editor.state);
    const sentTitle = rename;
    const writing = Boolean(pending) || sentTitle !== undefined;
    const steps = pending?.steps.map((step) => step.toJSON()) || [];
    const body = writing
      ? JSON.stringify({
          version,
          clientID,
          steps,
          title: sentTitle,
          content: pending ? editor.getHTML() : undefined,
        })
      : undefined;
    if (writing) cache();
    try {
      const res = await fetch(writing ? url : url + "?version=" + version, {
        method: writing ? "POST" : "GET",
        cache: "no-store",
        headers: writing ? { "Content-Type": "application/json" } : undefined,
        body,
        keepalive: writing && body.length < 15000,
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) throw new Error("Document sync failed");
      const data = await res.json();
      if (stopped || editor.isDestroyed || version !== getVersion(editor.state)) return;
      if (data.accepted) {
        if (steps.length) applyDocumentBatch(editor, { version, steps, clientID });
        if (rename === sentTitle) rename = undefined;
        notify();
      } else if (data.reset) {
        // Never silently discard edits if a restore or long absence broke history.
        if (sendableSteps(editor.state)) {
          conflict = data;
          status("conflict");
          return;
        }
        load(data);
      } else if (data.batches.length) {
        for (const batch of data.batches) applyDocumentBatch(editor, batch);
        refresh(editor);
      }
      if (rename === undefined && title !== data.title) {
        title = data.title;
        setTitle(title);
      }
      if (data.version !== getVersion(editor.state)) throw new Error("Incomplete document history");
      if (writing || version !== data.version) cache();
      if (sendableSteps(editor.state) || rename !== undefined) {
        again = true;
        status("saving");
      } else status("saved");
    } catch {
      if (!stopped) status(navigator.onLine ? "error" : "offline");
    } finally {
      running = false;
      if (again && !stopped) {
        again = false;
        schedule(0);
      }
    }
  }
  function changed(newTitle) {
    if (newTitle !== undefined) {
      title = newTitle;
      rename = newTitle;
    }
    if (conflict) {
      cache();
      return;
    }
    status("saving");
    schedule(100);
  }
  const poll = setInterval(() => {
    if (!document.hidden && !running) schedule(0);
  }, 2000);
  function resume() {
    if (!document.hidden) schedule(0);
  }
  function flush() {
    if (!editor.isDestroyed && (rename !== undefined || sendableSteps(editor.state))) sync();
  }
  document.addEventListener("visibilitychange", resume);
  window.addEventListener("online", resume);
  window.addEventListener("pagehide", flush);
  return {
    changed,
    sync: () => schedule(0),
    reload() {
      if (!conflict) return;
      const snapshot = conflict;
      rename = undefined;
      title = snapshot.title;
      setTitle(title);
      load(snapshot);
      cache();
      status("saving");
      schedule(0);
    },
    restore(snapshot) {
      rename = undefined;
      title = snapshot.title;
      setTitle(title);
      load(snapshot);
      cache();
      notify();
      schedule(0);
    },
    close() {
      flush();
      stopped = true;
      clearTimeout(timer);
      clearInterval(poll);
      window.removeEventListener("online", resume);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", resume);
      if (!editor.isDestroyed) editor.unregisterPlugin(plugin.spec.key);
    },
  };
}
