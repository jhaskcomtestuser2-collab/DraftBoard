import { auth, currentUser } from "@clerk/nextjs/server";
import { canEditRole, getFileAccess } from "../../../../../lib/fileAccess";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { WorkspaceFile } from "../../../../../models/WorkspaceFile";
import { DesignProject } from "../../../../../models/DesignProject";
import { generateOutline, PresentationError } from "../../../../../lib/presentationGeneration";
import { presentationPages, validOptions } from "../../../../../lib/presentationLayout";

export const maxDuration = 120;
const pending = new Set();

function error(message, status) {
  return Response.json({ error: message }, { status });
}

export async function POST(request, context) {
  const { userId } = await auth();
  if (!userId) return error("Sign in to create a presentation.", 401);
  const { id } = await context.params;
  if (!/^[a-f0-9]{24}$/i.test(id)) return error("Invalid document ID.", 400);
  const options = await request.json().catch(() => null);
  if (!validOptions(options)) return error("Choose a valid theme, slide count and notes setting.", 400);
  if (pending.has(userId)) return error("A presentation is already being generated. Please wait.", 429);
  pending.add(userId);
  try {
    await connectToDatabase();
    const file = await WorkspaceFile.findById(id).lean();
    if (!file || file.deletedAt || file.type !== "document") return error("Document not found.", 404);
    const user = file.userId === userId ? null : await currentUser();
    const role = await getFileAccess(file, userId, user?.emailAddresses?.map((e) => e.emailAddress) || []);
    if (!canEditRole(role)) return error("You need editing access to convert this document.", 403);
    const outline = await generateOutline(file, options);
    const pages = presentationPages(outline, options);
    const project = await DesignProject.create({
      userId,
      title: outline.title.trim(),
      formatId: "slide-16-9",
      width: 1280,
      height: 720,
      pages,
    });
    return Response.json(
      { design: { id: project._id.toString(), title: project.title, pageCount: pages.length } },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof PresentationError) return error(err.message, err.status);
    return error("Unable to create the presentation in Studio. Please try again.", 500);
  } finally {
    pending.delete(userId);
  }
}
