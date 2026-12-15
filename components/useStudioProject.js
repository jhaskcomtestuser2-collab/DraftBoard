import { useEffect, useRef, useState } from "react";
import { expandLegacyDeck } from "../lib/studioDeck";
import { createStarterPage } from "../lib/studioPresets";

export function useStudioProject(id) {
  const [design, setDesign] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("Saved");
  const queue = useRef({ pending: null, sending: null, timer: null });
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [index, setIndex] = useState(0);
  const lastEdit = useRef({});
  const endpoint = "/api/studio/" + id;

  useEffect(() => {
    let active = true;
    fetch(endpoint)
      .then(async (r) => {
        if (!r.ok) throw new Error("Could not open this design.");
        const { design: d } = await r.json();
        if (!active) return;
        const legacy = expandLegacyDeck(d);
        const loaded = {
          title: d.title,
          formatId: d.formatId,
          width: d.width,
          height: d.height,
          pages: legacy?.pages || (d.pages?.length ? d.pages : [createStarterPage()]),
        };
        setDesign(loaded);
        if (legacy) {
          setPast([{ design: { ...loaded, pages: [legacy.cover] }, index: 0 }]);
          setStatus("Saving…");
          queue.current.pending = loaded;
          queue.current.timer = setTimeout(flush, 450);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
    // flush only reads the stable save queue and project endpoint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  // Only one PATCH can be in flight. A newer revision replaces the queued one.
  async function flush() {
    const q = queue.current;
    clearTimeout(q.timer);
    if (q.sending) return q.sending;
    if (!q.pending) return true;
    setStatus("Saving…");
    q.sending = (async () => {
      while (q.pending) {
        const revision = q.pending;
        try {
          const r = await fetch(endpoint, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(revision),
          });
          if (!r.ok) throw new Error();
        } catch {
          if (q.pending !== revision) continue;
          setStatus("Retry save");
          return false;
        }
        if (q.pending === revision) q.pending = null;
      }
      setStatus("Saved");
      return true;
    })().finally(() => {
      q.sending = null;
    });
    return q.sending;
  }

  useEffect(() => {
    const q = queue.current;
    const warn = (e) => {
      if (q.pending) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const saveHidden = () => {
      if (document.hidden && q.pending) void flush();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", saveHidden);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", saveHidden);
      if (q.pending) void flush();
    };
    // flush reads the persistent queue and this project's endpoint only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  function apply(next, nextIndex) {
    setDesign(next);
    setIndex(nextIndex);
    const q = queue.current;
    q.pending = next;
    setStatus("Saving…");
    clearTimeout(q.timer);
    q.timer = setTimeout(flush, 450);
  }
  function commit(patch, nextIndex = index, mergeKey) {
    const now = Date.now();
    const last = lastEdit.current;
    if (!mergeKey || last.key !== mergeKey || now - last.time > 700 || last.index !== index) {
      setPast((list) => [...list.slice(-59), { design, index }]);
    }
    lastEdit.current = { key: mergeKey, time: now, index };
    setFuture([]);
    apply({ ...design, ...patch }, nextIndex);
  }
  function travel(redo = false) {
    const list = redo ? future : past;
    if (!list.length) return;
    const { design: next, index: nextIndex } = list.at(-1);
    (redo ? setFuture : setPast)(list.slice(0, -1));
    (redo ? setPast : setFuture)((prev) => [...prev, { design, index }]);
    lastEdit.current = {};
    apply(next, nextIndex);
  }
  return {
    design,
    index,
    setIndex,
    commit,
    travel,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    flush,
    status,
    error,
  };
}
