import mongoose from "mongoose";

const ReplySchema = new mongoose.Schema(
  {
    authorId: { type: String, required: true },
    authorName: { type: String, default: "Member" },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    mentions: { type: [String], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const CommentSchema = new mongoose.Schema(
  {
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkspaceFile",
      required: true,
      index: true,
    },
    resourceType: {
      type: String,
      enum: ["document", "canvas"],
      required: true,
    },
    anchor: {
      type: String,
      default: "",
      maxlength: 240,
    },
    authorId: { type: String, required: true },
    authorName: { type: String, default: "Member" },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    mentions: { type: [String], default: [] },
    resolved: { type: Boolean, default: false },
    replies: { type: [ReplySchema], default: [] },
  },
  { timestamps: true }
);

export const Comment =
  mongoose.models.Comment || mongoose.model("Comment", CommentSchema);
