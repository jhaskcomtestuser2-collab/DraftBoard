import { auth, currentUser } from "@clerk/nextjs/server";
import { getFileAccess, canEditRole } from "../../../../../lib/fileAccess";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { WorkspaceFile } from "../../../../../models/WorkspaceFile";
import { appendBatch, changesSince } from "../../../../../lib/documentHistory";

async function synchronize(request, context) {
  const { userId } = await auth();
  if (!userId) return new Response(null, { status: 401 });
  const { id } = await context.params;
  if (!/^[a-f0-9]{24}$/i.test(id)) return new Response(null, { status: 400 });
  const writing = request.method === "POST";
  const body = writing ? await request.json().catch(() => null) : null;
  const version = writing ? body?.version : Number(new URL(request.url).searchParams.get("version"));
  if (!Number.isSafeInteger(version) || version < 0) return new Response(null, { status: 400 });
  await connectToDatabase();
  const filter = { _id: id, type: "document", deletedAt: null };
  const file = await WorkspaceFile.findOne(filter)
    .select(writing ? "-content +docBatches" : "-content")
    .lean();
  if (!file) return new Response(null, { status: 404 });
  let role = await getFileAccess(file, userId);
  if (!canEditRole(role) && (file.workspaceId || file.sharedWith?.some((entry) => entry.email))) {
    const user = await currentUser();
    role = await getFileAccess(
      file,
      userId,
      user?.emailAddresses?.map((entry) => entry.emailAddress) || [],
    );
  }
  if (!role || (writing && !canEditRole(role))) return new Response(null, { status: 403 });
  const readChanges = async (cached) => {
    const latest =
      cached ?? (await WorkspaceFile.findOne(filter).select("title docVersion +docBatches").lean());
    if (!latest) return new Response(null, { status: 404 });
    const changes = changesSince(latest, version);
    if (changes.reset) {
      const snapshot = await WorkspaceFile.findOne(filter).select("title content docVersion").lean();
      if (!snapshot) return new Response(null, { status: 404 });
      return Response.json(
        {
          reset: true,
          version: snapshot.docVersion ?? 0,
          title: snapshot.title,
          content: snapshot.content,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    return Response.json(changes, { headers: { "Cache-Control": "no-store" } });
  };
  if ((file.docVersion ?? 0) !== version) return readChanges(writing ? file : null);
  if (!writing)
    return Response.json(
      { version, title: file.title, batches: [] },
      { headers: { "Cache-Control": "no-store" } },
    );
  const { steps, clientID, content, title } = body;
  if (
    !Array.isArray(steps) ||
    (!steps.length && title === undefined) ||
    !steps.every((s) => typeof s?.stepType === "string") ||
    typeof clientID !== "string" ||
    clientID.length > 100 ||
    (steps.length && typeof content !== "string") ||
    (title !== undefined && typeof title !== "string")
  )
    return new Response(null, { status: 400 });
  const updates = {};
  if (title !== undefined) updates.title = title.trim().slice(0, 160) || "Untitled Document";
  if (steps.length) {
    updates.docBatches = appendBatch(file.docBatches, version, clientID, steps);
    updates.docVersion = version + steps.length;
    updates.content = content;
  }
  // An older client may have created the document before docVersion existed.
  const match =
    version === 0
      ? { $or: [{ docVersion: 0 }, { docVersion: { $exists: false } }] }
      : { docVersion: version };
  const result = await WorkspaceFile.updateOne({ ...filter, ...match }, { $set: updates });
  if (!result.matchedCount) return readChanges();
  return Response.json({
    accepted: true,
    version: version + steps.length,
    title: updates.title ?? file.title,
  });
}
export { synchronize as GET, synchronize as POST };
