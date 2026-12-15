import mongoose from "mongoose";

const FormResponseSchema = new mongoose.Schema(
  {
    formId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Form",
      required: true,
      index: true,
    },
    payment: { id: String, amount: Number, order: String },
    pdf: { type: Buffer, select: false },
    ownerOnly: Boolean,
    pdfType: String,
    actions: [String],
    answers: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true },
);

export const FormResponse =
  mongoose.models.FormResponse || mongoose.model("FormResponse", FormResponseSchema);
