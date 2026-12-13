import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../lib/mongodb";
import { Database } from "../../../models/Database";
import { Form } from "../../../models/Form";
import { FormResponse } from "../../../models/FormResponse";
import { Task } from "../../../models/Task";
import { Workspace } from "../../../models/Workspace";
import { WorkspaceFile } from "../../../models/WorkspaceFile";

function toIsoDay(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function buildDayBuckets(days) {
  const buckets = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    buckets.push({
      iso: toIsoDay(d),
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    });
  }
  return buckets;
}

export async function GET(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawDays = Number(searchParams.get("days") || 14);
  const days = [7, 14, 30].includes(rawDays) ? rawDays : 14;

  try {
    await connectToDatabase();

    const [tasks, files, databases, forms, workspaces] = await Promise.all([
      Task.find({ userId }).lean(),
      WorkspaceFile.find({ userId, deletedAt: null })
        .sort({ updatedAt: -1 })
        .lean(),
      Database.find({ userId }).lean(),
      Form.find({ userId }).lean(),
      Workspace.find({
        $or: [{ ownerId: userId }, { "members.userId": userId }],
      }).lean(),
    ]);

    const formIds = forms.map((f) => f._id);
    const responses = formIds.length
      ? await FormResponse.find({ formId: { $in: formIds } }).lean()
      : [];

    const todayIso = toIsoDay(new Date());

    // 1. Task status & overdue breakdown
    let todo = 0;
    let inProgress = 0;
    let done = 0;
    let overdue = 0;
    for (const t of tasks) {
      if (t.status === "done") done += 1;
      else if (t.status === "in_progress") inProgress += 1;
      else todo += 1;
      if (t.status !== "done" && t.dueDate && t.dueDate < todayIso) {
        overdue += 1;
      }
    }
    const totalTasks = tasks.length;
    const completionRate = totalTasks
      ? Math.round((done / totalTasks) * 100)
      : 0;
    const overdueRate = totalTasks
      ? Math.round((overdue / totalTasks) * 100)
      : 0;

    // 2. Task velocity (created vs completed per day)
    const dayBuckets = buildDayBuckets(days);
    const velocityMap = new Map(
      dayBuckets.map((b) => [b.iso, { date: b.iso, label: b.label, created: 0, completed: 0 }])
    );
    for (const t of tasks) {
      const createdDay = toIsoDay(t.createdAt);
      if (velocityMap.has(createdDay)) {
        velocityMap.get(createdDay).created += 1;
      }
      if (t.status === "done") {
        const doneDay = toIsoDay(t.updatedAt || t.createdAt);
        if (velocityMap.has(doneDay)) {
          velocityMap.get(doneDay).completed += 1;
        }
      }
    }
    const taskVelocity = Array.from(velocityMap.values());

    // 3. Form response trends
    const respMap = new Map(
      dayBuckets.map((b) => [b.iso, { date: b.iso, label: b.label, count: 0 }])
    );
    for (const r of responses) {
      const day = toIsoDay(r.createdAt);
      if (respMap.has(day)) {
        respMap.get(day).count += 1;
      }
    }
    const responseTrends = Array.from(respMap.values());

    // 4. Database status breakdowns (first status or select column per database)
    const dbStatusCounts = new Map();
    let totalDbRows = 0;
    for (const db of databases) {
      const rows = db.rows || [];
      totalDbRows += rows.length;
      const statusCol = (db.columns || []).find(
        (c) => c.type === "status" || c.type === "select"
      );
      if (!statusCol) continue;
      for (const row of rows) {
        const val = String(row.cells?.[statusCol.id] || "Unassigned").trim() || "Unassigned";
        dbStatusCounts.set(val, (dbStatusCounts.get(val) || 0) + 1);
      }
    }
    const databaseBreakdown = Array.from(dbStatusCounts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // 5. Most active files & workspaces
    const docsCount = files.filter((f) => f.type === "document").length;
    const canvasesCount = files.filter((f) => f.type === "canvas").length;

    const activeFiles = files.slice(0, 8).map((f) => ({
      id: f._id.toString(),
      title: f.title,
      type: f.type,
      updatedAt: f.updatedAt,
      href:
        f.type === "canvas"
          ? `/canvas/${f._id.toString()}`
          : `/document/${f._id.toString()}`,
    }));

    const wsFileCount = new Map();
    for (const f of files) {
      const wid = f.workspaceId ? f.workspaceId.toString() : "";
      if (wid) wsFileCount.set(wid, (wsFileCount.get(wid) || 0) + 1);
    }

    const activeWorkspaces = workspaces
      .map((ws) => ({
        id: ws._id.toString(),
        name: ws.name,
        isPersonal: Boolean(ws.isPersonal),
        memberCount: (ws.members || []).length || 1,
        fileCount: wsFileCount.get(ws._id.toString()) || 0,
      }))
      .sort((a, b) => b.fileCount - a.fileCount)
      .slice(0, 6);

    return NextResponse.json({
      days,
      summary: {
        totalFiles: files.length,
        docsCount,
        canvasesCount,
        totalTasks,
        completionRate,
        overdueCount: overdue,
        overdueRate,
        totalDatabases: databases.length,
        totalDbRows,
        totalForms: forms.length,
        totalResponses: responses.length,
        totalWorkspaces: workspaces.length,
      },
      taskStatus: { todo, inProgress, done, overdue },
      taskVelocity,
      responseTrends,
      databaseBreakdown,
      activeFiles,
      activeWorkspaces,
    });
  } catch (err) {
    console.error("GET /api/analytics error:", err);
    return NextResponse.json(
      { error: "Failed to load analytics" },
      { status: 500 }
    );
  }
}
