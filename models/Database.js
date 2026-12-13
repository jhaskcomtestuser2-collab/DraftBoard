import mongoose from "mongoose";

const ColumnSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: {
      type: String,
      enum: ["text", "number", "status", "select", "date", "checkbox", "person"],
      default: "text",
    },
    options: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const RowSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    cells: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { _id: false }
);

const DatabaseSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
      default: "Untitled Database",
    },
    description: {
      type: String,
      default: "",
      maxlength: 400,
    },
    columns: {
      type: [ColumnSchema],
      default: [],
    },
    rows: {
      type: [RowSchema],
      default: [],
    },
  },
  { timestamps: true }
);

DatabaseSchema.index({ userId: 1, updatedAt: -1 });

export const Database =
  mongoose.models.Database || mongoose.model("Database", DatabaseSchema);
