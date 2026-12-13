import mongoose from "mongoose";

const ProjectSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 400 },
    color: { type: String, default: "#2f55ff" },
    status: {
      type: String,
      enum: ["active", "paused", "completed"],
      default: "active",
    },
    leadEmail: { type: String, default: "", trim: true, maxlength: 160 },
    members: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const Project =
  mongoose.models.Project || mongoose.model("Project", ProjectSchema);
