import PDFDocument from "pdfkit";

const print = (value) =>
  String(Array.isArray(value) ? value.join(", ") : (value ?? ""))
    .replaceAll("₹", "INR ")
    .replace(/[^\x20-\x7e\xa0-\xff\n]/gu, "?");

export function formPdf(form, record) {
  const { pdf, pdfField } = form.workflow;
  const doc = new PDFDocument({ size: "A4", margin: 54, info: { Title: pdf } });
  const chunks = [];
  const output = new Promise((resolve, reject) => {
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  const accent = /^#[a-f0-9]{6}$/i.test(form.themeColor) ? form.themeColor : "#3455ec";
  doc.rect(0, 0, 596, 12).fill(accent);
  doc
    .font("Helvetica-Bold")
    .fontSize(12)
    .fillColor(accent)
    .text(print(form.design?.brand || "Draftboard"));
  doc.moveDown(1.5).fontSize(32).fillColor("#151937").text(pdf);
  doc.fontSize(17).text(print(form.title)).moveDown();
  doc
    .font("Helvetica")
    .fontSize(10)
    .text(record.createdAt.toISOString().slice(0, 10) + "     /     " + record._id)
    .moveDown(2);
  const value = record.answers[pdfField];
  if (pdf === "Certificate") {
    doc.fontSize(15).text("Presented to", { align: "center" }).moveDown();
    doc.font("Helvetica-Bold").fillColor(accent).fontSize(28).text(print(value), { align: "center" });
  } else {
    if (pdf === "Receipt")
      doc
        .fontSize(14)
        .text("Paid by UPI   INR " + (record.payment.amount / 100).toFixed(2))
        .text(record.payment.id)
        .moveDown();
    for (const field of form.fields) {
      if (!Object.hasOwn(record.answers, field.id)) continue;
      doc.fontSize(10).font("Helvetica-Bold").fillColor("#596077").text(print(field.label));
      doc
        .fontSize(13)
        .font("Helvetica")
        .fillColor("#151937")
        .text(print(record.answers[field.id]))
        .moveDown();
    }
    if (pdf === "Quotation")
      doc
        .moveDown()
        .font("Helvetica-Bold")
        .fontSize(18)
        .fillColor(accent)
        .text("Estimated total   INR " + Number(value).toFixed(2));
  }
  doc.end();
  return output;
}
