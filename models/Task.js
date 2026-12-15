import mongoose from "mongoose";

const TaskSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null,
      index: true,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      default: null,
    },
    title: { type: String, required: true, trim: true, maxlength: 240 },
    status: {
      type: String,
      enum: ["todo", "in_progress", "done"],
      default: "todo",
      index: true,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    assignee: { type: String, default: "", trim: true, maxlength: 120 },
    dueDate: { type: String, default: "" },
    sourceFileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkspaceFile",
      default: null,
      index: true,
    },
    sourceResponseId: mongoose.Schema.Types.ObjectId,
    sourceTitle: { type: String, default: "" },
    sourceType: {
      type: String,
      enum: ["manual", "document", "form"],
      default: "manual",
    },
  },
  { timestamps: true },
);

TaskSchema.index({ userId: 1, sourceFileId: 1, title: 1 });

export const Task = mongoose.models.Task || mongoose.model("Task", TaskSchema);
