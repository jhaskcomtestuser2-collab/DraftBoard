import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../lib/mongodb";
import { createStarterPage, STUDIO_FORMATS, validDimensions } from "../../../lib/studioPresets";
import { buildPageFromTemplate } from "../../../lib/studioTemplateLibrary";
import { DesignProject } from "../../../models/DesignProject";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const list = await DesignProject.find({ userId }).sort({ updatedAt: -1 }).lean();

    return NextResponse.json({
      designs: list.map((d) => ({
        id: d._id.toString(),
        title: d.title,
        formatId: d.formatId,
        width: d.width,
        height: d.height,
        pageCount: (d.pages || []).length,
        preview: {
          background: d.pages?.[0]?.background || "#ffffff",
          backgroundSize: d.pages?.[0]?.backgroundSize,
          elements: (d.pages?.[0]?.elements || []).filter((el) => el.visible !== false),
        },
        updatedAt: d.updatedAt,
      })),
    });
  } catch (err) {
    console.error("GET /api/studio error:", err);
    return NextResponse.json({ error: "Failed to load design projects" }, { status: 500 });
  }
}

export async function POST(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const custom = body?.formatId === "custom";
    if (custom && !validDimensions(body.width, body.height)) {
      return NextResponse.json({ error: "Choose a size between 64 and 4096 pixels." }, { status: 400 });
    }
    const format = custom
      ? { id: "custom", width: body.width, height: body.height, label: "Custom" }
      : STUDIO_FORMATS.find((f) => f.id === body?.formatId) || STUDIO_FORMATS[4];

    const initialPage =
      body?.templateId && !custom ? buildPageFromTemplate(format.id, body.templateId) : createStarterPage();

    await connectToDatabase();
    const doc = await DesignProject.create({
      userId,
      title: String(body?.title || `${format.label} Design`)
        .trim()
        .slice(0, 140),
      formatId: format.id,
      width: format.width,
      height: format.height,
      pages: [initialPage],
    });

    return NextResponse.json(
      {
        design: {
          id: doc._id.toString(),
          title: doc.title,
          formatId: doc.formatId,
          width: doc.width,
          height: doc.height,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/studio error:", err);
    return NextResponse.json({ error: "Failed to create design project" }, { status: 500 });
  }
}
