import mongoose from "mongoose";

const FormFieldSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: [
        "short_text",
        "long_text",
        "email",
        "number",
        "select",
        "radio",
        "checkbox",
        "date",
        "rating",
        "calculated",
      ],
      default: "short_text",
    },
    label: { type: String, required: true, trim: true, maxlength: 200 },
    placeholder: { type: String, default: "", maxlength: 200 },
    helpText: { type: String, default: "", maxlength: 240 },
    required: { type: Boolean, default: false },
    condition: {
      field: String,
      op: { type: String, enum: ["eq", "ne", "lt", "gt", "answered"] },
      value: String,
    },
    formula: {
      left: String,
      op: { type: String, enum: ["+", "-", "*", "/"] },
      right: String,
      constant: String,
    },
    options: { type: [String], default: [] },
  },
  { _id: false },
);

const FormSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: "", maxlength: 1000 },
    slug: { type: String, required: true, unique: true, index: true },
    published: { type: Boolean, default: true },
    themeColor: { type: String, default: "#2f55ff" },
    bgTemplate: { type: String, default: "dots" },
    submitLabel: { type: String, default: "Submit response", maxlength: 60 },
    thankYouMessage: {
      type: String,
      default: "Thank you for submitting this form. Your response has been recorded.",
      maxlength: 400,
    },
    design: {
      conversational: Boolean,
      font: { type: String, enum: ["sans", "serif", "mono"] },
      shape: { type: String, enum: ["round", "square", "soft"] },
      brand: { type: String, maxlength: 80 },
      banner: Boolean,
    },
    workflow: {
      payment: Boolean,
      price: String,
      pdf: { type: String, enum: ["", "Quotation", "Certificate", "Application", "Receipt"] },
      pdfField: String,
      task: Boolean,
      taskTitle: { type: String, maxlength: 120 },
      taskField: String,
      databaseId: String,
      mapping: [{ _id: false, column: String, field: String }],
    },
    fields: { type: [FormFieldSchema], default: [] },
  },
  { timestamps: true },
);

export const Form = mongoose.models.Form || mongoose.model("Form", FormSchema);
