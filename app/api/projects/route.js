import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../lib/mongodb";
import { Project } from "../../../models/Project";

function serializeProject(p) {
  return {
    id: p._id.toString(),
    name: p.name,
    description: p.description || "",
    color: p.color || "#2f55ff",
    status: p.status || "active",
    leadEmail: p.leadEmail || "",
    members: Array.isArray(p.members) ? p.members : [],
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await connectToDatabase();
    const projects = await Project.find({ userId }).sort({ createdAt: 1 }).lean();
    return NextResponse.json({ projects: projects.map(serializeProject) });
  } catch (error) {
    console.error("GET /api/projects error:", error);
    return NextResponse.json({ error: "Failed to load projects" }, { status: 500 });
  }
}

export async function POST(request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 120) : "";
    if (!name) {
      return NextResponse.json({ error: "Project name is required" }, { status: 400 });
    }

    const user = await currentUser();
    const myEmail = user?.emailAddresses?.[0]?.emailAddress || "";
    const leadEmail =
      typeof body?.leadEmail === "string" && body.leadEmail.trim()
        ? body.leadEmail.trim()
        : myEmail;

    const rawMembers = Array.isArray(body?.members) ? body.members : [];
    const members = [
      ...new Set(
        [leadEmail, myEmail, ...rawMembers]
          .map((m) => String(m || "").trim())
          .filter(Boolean)
      ),
    ];

    await connectToDatabase();
    const created = await Project.create({
      userId,
      name,
      description: typeof body?.description === "string" ? body.description.trim().slice(0, 400) : "",
      color: typeof body?.color === "string" ? body.color : "#2f55ff",
      status: "active",
      leadEmail,
      members,
    });

    return NextResponse.json(
      { project: serializeProject(created.toObject()) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/projects error:", error);
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
  }
}
