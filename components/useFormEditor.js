import { useRef, useState, useEffect, useCallback } from "react";

export function useFormEditor(formId) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("Saved");
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const queue = useRef({ pending: null, timer: null, sending: null, last: null });
  const endpoint = "/api/forms/" + formId;
  const flush = useCallback(async () => {
    const q = queue.current;
    clearTimeout(q.timer);
    if (q.sending) return q.sending;
    if (!q.pending) return true;
    setStatus("Saving…");
    q.sending = (async () => {
      while (q.pending) {
        const item = q.pending;
        const {
          title,
          description,
          themeColor,
          bgTemplate,
          submitLabel,
          thankYouMessage,
          published,
          fields,
        } = item;
        try {
          const r = await fetch(endpoint, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: title.trim() || "Untitled Form",
              description,
              themeColor,
              bgTemplate,
              submitLabel: submitLabel.trim() || "Submit response",
              thankYouMessage,
              published,
              design: item.design,
              workflow: item.workflow,
              fields: fields.map((f) => ({
                ...f,
                label: f.label.trim() || "Untitled question",
                options: f.options?.map((o, i) => o.trim() || "Option " + (i + 1)) || [],
              })),
            }),
          });
          if (!r.ok) throw new Error();
        } catch {
          if (item !== q.pending) continue;
          setStatus("Retry save");
          return false;
        }
        if (item === q.pending) q.pending = null;
      }
      setStatus("Saved");
      return true;
    })().finally(() => {
      q.sending = null;
    });
    return q.sending;
  }, [endpoint]);
  useEffect(() => {
    let active = true;
    const q = queue.current;
    fetch(endpoint)
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const data = await r.json();
        if (active) setForm(data.form);
      })
      .catch(() => {
        if (active) setError("Could not load this form.");
      });
    const warn = (e) => {
      if (q.pending) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const hide = () => {
      if (document.hidden && q.pending) void flush();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", hide);
    return () => {
      active = false;
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", hide);
      if (q.pending) void flush();
    };
  }, [endpoint, flush]);
  function save(next) {
    setForm(next);
    setStatus("Saving…");
    const q = queue.current;
    q.pending = next;
    clearTimeout(q.timer);
    q.timer = setTimeout(flush, 400);
  }
  function update(patch, key) {
    const q = queue.current;
    if (!key || key !== q.last?.key || Date.now() - q.last.time > 750)
      setPast((list) => [...list.slice(-39), form]);
    q.last = { key, time: Date.now() };
    setFuture([]);
    save({ ...form, ...patch });
  }
  function travel(redo) {
    const list = redo ? future : past;
    if (!list.length) return;
    (redo ? setPast : setFuture)((prev) => [...prev, form]);
    (redo ? setFuture : setPast)(list.slice(0, -1));
    queue.current.last = null;
    save(list.at(-1));
  }
  return {
    form,
    update,
    status,
    error,
    flush,
    travel,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  };
}
