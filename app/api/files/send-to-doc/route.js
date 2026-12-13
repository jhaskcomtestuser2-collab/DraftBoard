import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { WorkspaceFile } from "../../../../models/WorkspaceFile";

export async function POST(request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const title = `${body?.title || "Canvas"} — Outline`.slice(0, 160);
    const canvasId = body?.canvasId || "";
    const objects = Array.isArray(body?.objects) ? body.objects : [];

    const frames = objects.filter((o) => o.type === "frame" && o.text);
    const notes = objects.filter(
      (o) => (o.type === "sticky" || o.type === "text" || o.type === "rect" || o.type === "circle") && o.text
    );

    const escape = (s) =>
      String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    let html = `<h1>${escape(title)}</h1>`;
    if (canvasId) {
      html += `<p>Generated from canvas <a href="/canvas/${escape(canvasId)}">@canvas:${escape(body?.title || "Board")}</a></p>`;
      html += `<div data-canvas-embed="true" data-canvas-id="${escape(canvasId)}" data-canvas-title="${escape(body?.title || "Board")}"></div>`;
    }

    if (frames.length) {
      html += `<h2>Sections</h2><ul>`;
      for (const f of frames) {
        html += `<li><strong>${escape(f.text)}</strong></li>`;
      }
      html += `</ul>`;
    }

    html += `<h2>Notes &amp; Cards</h2>`;
    if (notes.length) {
      html += `<ul>`;
      for (const n of notes) {
        html += `<li>${escape(n.text)}</li>`;
      }
      html += `</ul>`;
    } else {
      html += `<p>No text items found on the canvas.</p>`;
    }

    await connectToDatabase();
    const created = await WorkspaceFile.create({
      userId,
      title,
      type: "document",
      content: html,
    });

    return NextResponse.json(
      { documentId: created._id.toString(), title: created.title },
      { status: 201 }
    );
  } catch (error) {
    console.error("send-to-doc error:", error);
    return NextResponse.json({ error: "Failed to convert canvas" }, { status: 500 });
  }
}
