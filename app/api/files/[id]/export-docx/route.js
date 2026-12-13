import { auth, currentUser } from "@clerk/nextjs/server";
import { Document, HeadingLevel, Packer, PageBreak, Paragraph, TextRun } from "docx";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { getFileAccess } from "../../../../../lib/fileAccess";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { WorkspaceFile } from "../../../../../models/WorkspaceFile";

function decodeEntities(str) {
  return str
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"');
}

function htmlToDocxParagraphs(title, html) {
  const paragraphs = [
    new Paragraph({
      text: title || "Untitled Document",
      heading: HeadingLevel.TITLE,
      spacing: { after: 240 },
    }),
  ];

  const source = String(html || "")
    .replace(/<div[^>]*data-page-break="true"[^>]*>.*?<\/div>/gi, "\n[[PAGE_BREAK]]\n")
    .replace(/<\/(h[1-6]|p|li|tr|blockquote|div)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n");

  const blocks = source.match(/<(h[1-6]|li|blockquote)[^>]*>[\s\S]*?<\/\1>|[\s\S]+?(?=<(?:h[1-6]|li|blockquote)\b|$)/gi) || [];

  const headingMap = {
    h1: HeadingLevel.HEADING_1,
    h2: HeadingLevel.HEADING_2,
    h3: HeadingLevel.HEADING_3,
    h4: HeadingLevel.HEADING_4,
    h5: HeadingLevel.HEADING_5,
    h6: HeadingLevel.HEADING_6,
  };

  for (const rawBlock of blocks) {
    const cleanText = decodeEntities(rawBlock.replace(/<[^>]+>/g, "")).trim();
    if (!cleanText) continue;

    if (cleanText.includes("[[PAGE_BREAK]]")) {
      paragraphs.push(new Paragraph({ children: [new PageBreak()] }));
      continue;
    }

    const tagMatch = rawBlock.match(/^<(h[1-6]|li|blockquote)\b/i);
    const tag = tagMatch?.[1]?.toLowerCase();

    if (tag && headingMap[tag]) {
      paragraphs.push(
        new Paragraph({
          text: cleanText,
          heading: headingMap[tag],
          spacing: { before: 180, after: 100 },
        })
      );
    } else if (tag === "li") {
      paragraphs.push(
        new Paragraph({
          text: cleanText,
          bullet: { level: 0 },
          spacing: { after: 60 },
        })
      );
    } else {
      for (const line of cleanText.split(/\n+/).map((s) => s.trim()).filter(Boolean)) {
        paragraphs.push(
          new Paragraph({
            children: [new TextRun({ text: line, italics: tag === "blockquote" })],
            spacing: { after: 120 },
          })
        );
      }
    }
  }

  return paragraphs;
}

export async function GET(_request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const file = await WorkspaceFile.findById(id).lean();
    if (!file) return NextResponse.json({ error: "File not found" }, { status: 404 });

    const user = await currentUser();
    const role = await getFileAccess(file, userId, user?.emailAddresses?.[0]?.emailAddress || "");
    if (!role) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const doc = new Document({
      sections: [
        {
          properties: {},
          children: htmlToDocxParagraphs(
            file.title,
            typeof file.content === "string" ? file.content : ""
          ),
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);
    const safeName = (file.title || "document").toLowerCase().replace(/[^a-z0-9]+/g, "-");

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${safeName}.docx"`,
      },
    });
  } catch (error) {
    console.error("DOCX export error:", error);
    return NextResponse.json({ error: "Failed to export DOCX" }, { status: 500 });
  }
}
