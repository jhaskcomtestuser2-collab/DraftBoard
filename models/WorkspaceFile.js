import mongoose from "mongoose";

const WorkspaceFileSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      default: null,
      index: true,
    },
    folderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Folder",
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    type: {
      type: String,
      enum: ["document", "canvas"],
      required: true,
      index: true,
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: function () {
        return this.type === "canvas" ? { objects: [], edges: [] } : "";
      },
    },
    // Version and recent ProseMirror steps are committed atomically with HTML.
    docVersion: { type: Number, default: 0 },
    docBatches: { type: [mongoose.Schema.Types.Mixed], select: false, default: undefined },
    pinned: {
      type: Boolean,
      default: false,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    publishSlug: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
    },
    publishPasswordHash: {
      type: String,
      default: "",
    },
    publishExpiresAt: {
      type: Date,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
    accessLevel: {
      type: String,
      enum: ["edit", "comment", "view"],
      default: "edit",
    },
    sharedWith: {
      type: [
        {
          userId: String,
          email: String,
          role: {
            type: String,
            enum: ["editor", "commenter", "viewer"],
            default: "viewer",
          },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

WorkspaceFileSchema.index({ userId: 1, pinned: -1, updatedAt: -1 });

export const WorkspaceFile =
  mongoose.models.WorkspaceFile ||
  mongoose.model("WorkspaceFile", WorkspaceFileSchema);
