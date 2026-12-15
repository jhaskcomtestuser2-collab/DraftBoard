import { useEffect, useState } from "react";
import { Action, FIcon, SearchBox, plural } from "./FormControls";

const answer = (v) => (Array.isArray(v) ? v.join(", ") : String(v ?? "—"));

export default function FormResponses({ form }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState("new");
  useEffect(() => {
    let active = true;
    fetch("/api/forms/" + form.id + "/responses")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const body = await res.json();
        if (active) setData(body);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [form.id, refresh]);
  const rows = (data?.responses || []).filter(
    (row) =>
      Object.values(row.answers).some((v) => answer(v).toLowerCase().includes(query.trim().toLowerCase())) ||
      !query.trim(),
  );
  if (order === "old") rows.reverse();
  return (
    <section className="fb-responses">
      <div className="fm-row">
        <h2>Responses</h2>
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
              <b>{data.responses[0] ? new Date(data.responses[0].createdAt).toLocaleString() : "None yet"}</b>
            </div>
          </div>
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
                    {data.fields.map((f) => (
                      <th key={f.id}>{f.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td>{new Date(row.createdAt).toLocaleString()}</td>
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
