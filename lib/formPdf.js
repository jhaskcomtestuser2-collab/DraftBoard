import PDFDocument from "pdfkit";
import { styles, quotation } from "./workflowOptions.js";

const clean = (value) =>
  String(Array.isArray(value) ? value.join(", ") : (value ?? ""))
    .replaceAll("₹", "INR ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\x20-\x7e\xa0-\xff\n]/gu, "?");
const ink = "#19253b",
  muted = "#59657a";
function decorate(doc, name, color) {
  const { width: w, height: h } = doc.page;
  doc.save();
  if (name === "Ledger") {
    doc
      .rect(0, 0, w, 12)
      .fill(color)
      .rect(0, h - 12, w, 12)
      .fill(color);
    for (let i = 0; i < 6; i++) doc.rect(w - 52 - i * 13, 32, 7, 7).fill(color);
  } else if (name === "Heritage") {
    for (const n of [16, 21, 30])
      doc
        .lineWidth(n === 21 ? 2 : 0.6)
        .rect(n, n, w - n * 2, h - n * 2)
        .stroke(color);
    for (const x of [30, w - 30]) for (const y of [30, h - 30]) doc.circle(x, y, 6).fill(color);
  } else if (name === "Summit") {
    doc.polygon([0, 0], [178, 0], [0, 88]).fill(color);
    doc.polygon([w, h], [w - 178, h], [w, h - 88]).fill(color);
    doc
      .opacity(0.22)
      .polygon([0, 0], [80, 0], [0, 145])
      .fill(color)
      .polygon([w, h], [w - 80, h], [w, h - 145])
      .fill(color);
  } else if (name === "Ribbon") {
    doc
      .rect(16, 0, 8, h)
      .fill(color)
      .rect(w - 24, 0, 8, h)
      .fill(color);
    doc.polygon([w - 110, 0], [w - 60, 0], [w - 60, 85], [w - 85, 65], [w - 110, 85]).fill(color);
  } else if (name === "Orbit") {
    for (const [x, y] of [
      [0, 0],
      [w, h],
    ]) {
      for (const r of [42, 53, 64, 75, 86, 97]) doc.lineWidth(5).circle(x, y, r).stroke(color);
    }
  } else if (name === "Studio") {
    doc.rect(0, 0, 22, h).fill(color);
    for (let x = w - 120; x < w - 20; x += 8)
      for (let y = 16; y < 55; y += 8) doc.circle(x, y, 1.8).fill(color);
    doc.rect(38, h - 35, w - 76, 2).fill(color);
  } else if (name === "Nocturne") {
    doc
      .rect(0, 0, w, h)
      .fill(color)
      .roundedRect(20, 20, w - 40, h - 40, 14)
      .fill("#fffdf6");
    doc
      .rect(30, 30, w - 60, h - 60)
      .lineWidth(1)
      .stroke("#b98d47");
  } else {
    for (let i = 0; i < 9; i++) {
      doc
        .lineWidth(1.5)
        .moveTo(0, 10 + i * 5)
        .bezierCurveTo(w * 0.35, 95, w * 0.7, -60, w, 10 + i * 5)
        .stroke(color);
      doc
        .moveTo(0, h - 10 - i * 5)
        .bezierCurveTo(w * 0.35, h - 95, w * 0.7, h + 60, w, h - 10 - i * 5)
        .stroke(color);
    }
  }
  doc.restore();
}

export function formPdf(form, record) {
  const flow = form.workflow,
    { pdf, pdfField } = flow;
  const cert = pdf === "Certificate";
  const [name, base, font] = styles.find((s) => s[0] === flow.template) || styles[0];
  const color = /^#[a-f\d]{6}$/i.test(flow.accent) ? flow.accent : base;
  const doc = new PDFDocument({
    size: "A4",
    layout: cert ? "landscape" : "portrait",
    margin: 0,
    info: { Title: pdf },
  });
  const chunks = [];
  const output = new Promise((resolve, reject) => {
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  const { width: w, height: h } = doc.page;
  const width = w - 124,
    issuer = flow.issuer || form.design?.brand || "Draftboard";
  const date = record.createdAt.toISOString().slice(0, 10);
  const ref = String(record._id).toUpperCase();
  const bold = font === "Times-Roman" ? "Times-Bold" : font + "-Bold";
  function label(
    text,
    y,
    size = 11,
    x = 62,
    span = width,
    align = "left",
    face = "Helvetica",
    tone = ink,
    lines = 1,
  ) {
    const value = clean(text).replace(/\s+/g, " ").trim();
    if (!value) return;
    doc.font(face).fontSize(size).fillColor(tone);
    while (
      size > 8 &&
      (lines === 1
        ? doc.widthOfString(value) > span
        : doc.heightOfString(value, { width: span }) > size * lines * 1.24)
    )
      doc.fontSize(--size);
    doc.text(value, x, y, { width: span, height: size * lines * 1.3, align, ellipsis: true });
  }
  function page() {
    decorate(doc, name, color);
    if (record.preview) label("SAMPLE   /   PREVIEW", 42, 8, 62, width, "center", "Helvetica-Bold", muted);
  }
  page();
  if (cert) {
    const c = flow.certificate || {};
    const center = (v, y, s, f, t = ink, lines = 1) => label(v, y, s, 100, w - 200, "center", f, t, lines);
    center(issuer.toUpperCase(), 81, 13, "Helvetica-Bold", color);
    center(c.heading || "Certificate of Achievement", 133, 39, bold);
    center(c.intro || "Presented to", 204, 15, "Helvetica", muted);
    center(record.answers[pdfField], 242, 43, font, color);
    doc
      .moveTo(185, 302)
      .lineTo(w - 185, 302)
      .lineWidth(0.8)
      .stroke(color);
    center(c.reason || form.title, 327, 17, "Helvetica", ink, 3);
    const signature = (v, x, y, size, f, t) => label(v, y, size, x, 220, "center", f, t);
    signature(record.answers[c.dateField] || date, 105, 428, 16, font, ink);
    signature(c.signer || issuer, w - 325, 428, 18, "Times-Italic", ink);
    for (const x of [105, w - 325])
      doc
        .moveTo(x, 454)
        .lineTo(x + 220, 454)
        .strokeColor(muted)
        .stroke();
    signature("Issue date", 105, 466, 10, "Helvetica", muted);
    signature(c.role || "Issued by", w - 325, 466, 10, "Helvetica", muted);
    center(flow.footer, 497, 10, "Helvetica", muted, 2);
    if (!c.hideId) center((c.prefix || "CERT") + "-" + ref, 529, 9, "Courier", muted);
  } else {
    label(issuer, 82, 15, 62, width - 75, "left", bold, color);
    label(pdf, 115, 32, 62, width, "left", bold);
    label(form.title, 161, 14);
    label(date + "   /   " + ref, 188, 10, 62, width, "left", "Courier", muted);
    let y = 220;
    function space(needed) {
      if (y + needed > h - 82) {
        doc.addPage();
        page();
        label(pdf + "   /   " + ref, 74, 10, 62, width - 60, "left", bold, color);
        y = 110;
      }
    }
    function paragraph(text, size = 12) {
      doc.font("Helvetica").fontSize(size).fillColor(ink);
      const lines = clean(text).split("\n");
      for (const line of lines) {
        const tokens = line.match(/\S+\s*/g) || [""];
        let buf = "";
        function draw() {
          space(size + 6);
          doc.text(buf, 62, y, { lineBreak: false });
          y += size + 5;
          buf = "";
        }
        for (const token of tokens) {
          if (buf && doc.widthOfString(buf + token) > width) draw();
          if (doc.widthOfString(token) > width) {
            for (const char of token) {
              if (doc.widthOfString(buf + char) > width) draw();
              buf += char;
            }
          } else buf += token;
        }
        draw();
      }
      y += 8;
    }
    if (pdf === "Quotation") {
      const q = flow.quote || {},
        bill = quotation(flow, record.answers);
      if (bill.error) throw Error(bill.error);
      const client = [record.answers[q.customer], record.answers[q.email]].filter(Boolean).join("   /   ");
      if (client) {
        label("Prepared for  " + client, y, 12);
        y += 25;
      }
      const expires = new Date(record.createdAt.getTime() + (q.days || 14) * 86400000);
      label("Valid until " + expires.toISOString().slice(0, 10) + "    /    INR", y, 11);
      y += 28;
      const cols = [62, 274, 329, 425, w - 62];
      function line(values, head = false) {
        if (head) doc.rect(56, y - 7, width + 12, 25).fill(ink);
        values.forEach((v, i) =>
          label(
            v,
            y,
            head ? 10 : 11,
            cols[i],
            cols[i + 1] - cols[i] - 6,
            i ? "right" : "left",
            head ? "Helvetica-Bold" : "Helvetica",
            head ? "white" : ink,
          ),
        );
        y += 29;
      }
      line(["Item", "Qty", "Unit price", "Amount"], true);
      for (const item of bill.lines) line([item.name, item.qty, item.rate, item.amount]);
      space(122);
      for (const [key, value] of [
        ["Subtotal", bill.subtotal],
        ["Discount (" + (q.discount || 0) + "%)", "-" + bill.discount],
        ["Tax (" + (q.tax || 0) + "%)", bill.tax],
        ["Total in INR", bill.total],
      ]) {
        const total = key === "Total in INR";
        label(key, y, total ? 14 : 11, 248, 155, "right", "Helvetica-Bold", total ? color : muted);
        label(value, y, total ? 14 : 11, 410, w - 478, "right", "Helvetica-Bold", total ? color : ink);
        y += 24;
      }
      y += 13;
      if (q.terms) {
        space(54);
        label("Terms", y, 12, 62, width, "left", bold, color);
        y += 20;
        paragraph(q.terms, 11);
      }
    } else {
      if (pdf === "Receipt") {
        label(
          "Paid by UPI    INR " + (record.payment.amount / 100).toFixed(2),
          y,
          18,
          62,
          width,
          "left",
          bold,
          color,
        );
        label(record.payment.id, y + 27, 11);
        y += 61;
      }
      for (const field of form.fields) {
        if (!Object.hasOwn(record.answers, field.id)) continue;
        space(48);
        label(field.label, y, 11, 62, width, "left", "Helvetica-Bold", color);
        y += 17;
        paragraph(record.answers[field.id]);
      }
    }
    if (flow.footer) {
      space(64);
      y += 10;
      paragraph(flow.footer, 10);
    }
  }
  doc.end();
  return output;
}
