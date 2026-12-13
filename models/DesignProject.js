import mongoose from "mongoose";

const DesignProjectSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
      default: "Untitled Design",
    },
    formatId: { type: String, default: "slide-16-9" },
    width: { type: Number, default: 1280 },
    height: { type: Number, default: 720 },
    pages: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
  },
  { timestamps: true }
);

DesignProjectSchema.index({ userId: 1, updatedAt: -1 });

export const DesignProject =
  mongoose.models.DesignProject ||
  mongoose.model("DesignProject", DesignProjectSchema);
