import mongoose from "mongoose";

const FolderSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);

export const Folder =
  mongoose.models.Folder || mongoose.model("Folder", FolderSchema);
