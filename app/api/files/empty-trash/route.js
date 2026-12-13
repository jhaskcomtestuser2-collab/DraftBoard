import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { WorkspaceFile } from "../../../../models/WorkspaceFile";

export async function DELETE() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await connectToDatabase();
    const result = await WorkspaceFile.deleteMany({
      userId,
      deletedAt: { $ne: null },
    });
    return NextResponse.json({ ok: true, deletedCount: result.deletedCount || 0 });
  } catch (error) {
    console.error("empty-trash error:", error);
    return NextResponse.json({ error: "Failed to empty trash" }, { status: 500 });
  }
}
