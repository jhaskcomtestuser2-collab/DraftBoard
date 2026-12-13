import mongoose from "mongoose";

const MemberSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    email: { type: String, default: "" },
    role: {
      type: String,
      enum: ["owner", "admin", "editor", "viewer"],
      default: "editor",
    },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const TeamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    memberEmails: { type: [String], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const InvitationSchema = new mongoose.Schema(
  {
    token: { type: String, required: true },
    email: { type: String, default: "" },
    role: {
      type: String,
      enum: ["admin", "editor", "viewer"],
      default: "editor",
    },
    createdBy: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    acceptedAt: { type: Date, default: null },
  },
  { _id: true }
);

const WorkspaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    kind: {
      type: String,
      enum: ["personal", "organization"],
      default: "organization",
    },
    ownerId: { type: String, required: true, index: true },
    members: { type: [MemberSchema], default: [] },
    teams: { type: [TeamSchema], default: [] },
    invitations: { type: [InvitationSchema], default: [] },
  },
  { timestamps: true }
);

WorkspaceSchema.index({ "members.userId": 1 });
WorkspaceSchema.index({ "invitations.token": 1 });

export const Workspace =
  mongoose.models.Workspace || mongoose.model("Workspace", WorkspaceSchema);
