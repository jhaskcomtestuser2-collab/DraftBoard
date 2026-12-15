// Keep recent changes bounded even when a step contains a pasted image.
export function appendBatch(history, version, clientID, steps) {
  const batch = { version, clientID, steps };
  const batches = [...(history || []).slice(-127), batch];
  let bytes = 0;
  for (let i = batches.length - 1; i >= 0; i--) {
    bytes += Buffer.byteLength(JSON.stringify(batches[i]));
    if (bytes > 1024 * 1024) return batches.slice(i + 1);
  }
  return batches;
}

export function changesSince(file, version) {
  const head = file.docVersion ?? 0;
  const base = { version: head, title: file.title };
  if (head === version) return { ...base, batches: [] };
  const batches = (file.docBatches || []).filter((batch) => batch.version >= version);
  let next = version;
  for (const batch of batches) {
    if (batch.version !== next) break;
    next += batch.steps.length;
  }
  if (next !== head) return { ...base, reset: true, content: file.content };
  return { ...base, batches };
}
