import mongoose from "mongoose";

const FormResponseSchema = new mongoose.Schema(
  {
    formId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Form",
      required: true,
      index: true,
    },
    answers: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

export const FormResponse =
  mongoose.models.FormResponse ||
  mongoose.model("FormResponse", FormResponseSchema);
