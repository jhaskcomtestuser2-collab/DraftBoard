import mongoose from "mongoose";

// A short-lived snapshot lets a captured payment finish even if the browser closes.
const schema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  formId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  amount: { type: Number, required: true },
  snapshot: mongoose.Schema.Types.Mixed,
  answers: mongoose.Schema.Types.Mixed,
  createdAt: { type: Date, default: Date.now, expires: 172800 },
});
export const FormOrder = mongoose.models.FormOrder || mongoose.model("FormOrder", schema);
