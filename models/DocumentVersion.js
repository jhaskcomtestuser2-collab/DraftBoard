import mongoose from "mongoose";

const DocumentVersionSchema = new mongoose.Schema(
  {
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkspaceFile",
      required: true,
      index: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    title: { type: String, required: true },
    content: { type: mongoose.Schema.Types.Mixed, default: "" },
    authorId: { type: String, required: true },
    authorName: { type: String, default: "Member" },
  },
  { timestamps: true }
);

export const DocumentVersion =
  mongoose.models.DocumentVersion ||
  mongoose.model("DocumentVersion", DocumentVersionSchema);
