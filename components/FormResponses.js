import { useEffect, useState } from "react";
import { Action, FIcon, SearchBox, plural } from "./FormControls";

const answer = (v) => (Array.isArray(v) ? v.join(", ") : String(v ?? "—"));

function Analytics({ data }) {
  const [selected, select] = useState("");
  const choices = data.fields.filter((f) => f.options?.length);
  const field = choices.find((f) => f.id === selected) || choices[0];
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    return date;
  });
  const counts = new Map(days.map((day) => [day.toDateString(), 0]));
  let paid = 0;
  const totals = new Map();
  for (const row of data.responses) {
    const key = new Date(row.createdAt).toDateString();
    if (counts.has(key)) counts.set(key, counts.get(key) + 1);
    paid += row.payment?.amount || 0;
    if (field)
      for (const value of [row.answers[field.id]].flat()) totals.set(value, (totals.get(value) || 0) + 1);
  }
  function bar(label, n, max) {
    return (
      <div key={label}>
        <span title={label}>{label}</span>
        <progress aria-label={label} value={n} max={max || 1} />
        <b>{n}</b>
      </div>
    );
  }
  return (
    <div className="fw-charts">
      <div className="fw-chart">
        <strong>Responses · Last 7 days</strong>
        {days.map((day) =>
          bar(
            day.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
            counts.get(day.toDateString()),
            Math.max(...counts.values()),
          ),
        )}
      </div>
      {field && (
        <div className="fw-chart">
          <select
            className="fm-input"
            aria-label="Answer breakdown"
            value={field.id}
            onChange={(e) => select(e.target.value)}
          >
            {choices.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          {field.options.map((option) => bar(option, totals.get(option) || 0, data.responses.length))}
        </div>
      )}
      {paid > 0 && (
        <div className="fw-chart">
          <small>UPI captured</small>
          <h2>INR {(paid / 100).toFixed(2)}</h2>
        </div>
      )}
    </div>
  );
}

export default function FormResponses({ form }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState("new");
  useEffect(() => {
    let active = true;
    let timer;
    function load() {
      if (document.hidden) {
        timer = setTimeout(load, 10000);
        return;
      }
      fetch("/api/forms/" + form.id + "/responses", { cache: "no-store" })
        .then(async (res) => {
          if (!res.ok) throw new Error();
          const body = await res.json();
          if (active) {
            setData(body);
            setError(false);
          }
        })
        .catch(() => {
          if (active) setError(true);
        })
        .finally(() => {
          if (active) timer = setTimeout(load, 10000);
        });
    }
    load();
    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [form.id, refresh]);
  const rows = (data?.responses || []).filter(
    (row) =>
      Object.values(row.answers).some((v) =>
        answer(v).toLowerCase().includes(query.trim().toLowerCase()),
      ) || !query.trim(),
  );
  if (order === "old") rows.reverse();
  return (
    <section className="fb-responses">
      <div className="fm-row">
        <h2>Responses</h2>
        <small>Refreshes every 10s</small>
        <Action
          label="Refresh responses"
          icon="refresh"
          onClick={() => {
            setData(null);
            setError(false);
            setRefresh((n) => n + 1);
          }}
        />
        <a className="fm-btn fm-primary fm-end" href={"/api/forms/" + form.id + "/export-csv"} download>
          <FIcon name="download" />
          Export CSV
        </a>
      </div>
      {error ? (
        <p role="alert">Unable to load responses. Please refresh.</p>
      ) : !data ? (
        <p>Loading responses…</p>
      ) : (
        <>
          <div className="fb-stats">
            <div>
              <small>Total responses</small>
              <h2>{data.responses.length}</h2>
            </div>
            <div>
              <small>Questions</small>
              <h2>{data.fields.length}</h2>
            </div>
            <div>
              <small>Latest response</small>
              <b>
                {data.responses[0] ? new Date(data.responses[0].createdAt).toLocaleString() : "None yet"}
              </b>
            </div>
          </div>
          <Analytics data={data} />{" "}
          <div className="fm-toolbar">
            <SearchBox value={query} onChange={setQuery} placeholder="Search answers" />
            <select
              className="fm-input"
              aria-label="Sort responses"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
            >
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
            </select>
            <small className="fm-end">{plural(rows.length, "result")}</small>
          </div>
          {rows.length ? (
            <div className="fb-table">
              <table>
                <thead>
                  <tr>
                    <th>Submitted</th>
                    <th>Workflow</th>
                    {data.fields.map((f) => (
                      <th key={f.id}>{f.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td>{new Date(row.createdAt).toLocaleString()}</td>
                      <td>
                        {row.payment?.id && (
                          <div>
                            INR {(row.payment.amount / 100).toFixed(2)} · {row.payment.id}
                          </div>
                        )}
                        {row.actions?.join(" · ") || "Saved"}
                        {row.pdfType && (
                          <div>
                            <a href={"/api/forms/" + form.id + "/responses/" + row.id + "/pdf"} download>
                              Download {row.pdfType}
                            </a>
                          </div>
                        )}
                      </td>
                      {data.fields.map((f) => (
                        <td key={f.id}>{answer(row.answers[f.id])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="fm-empty">{query ? "No matching responses." : "No responses yet."}</div>
          )}
        </>
      )}
    </section>
  );
}
