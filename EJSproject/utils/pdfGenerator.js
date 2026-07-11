const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

// ----------------------
// Colors
// ----------------------
const COLORS = {
  primary: "#2E7D32",
  secondary: "#43A047",
  lightGreen: "#E8F5E9",
  danger: "#D32F2F",
  dangerBg: "#FFEBEE",
  warning: "#F9A825",
  blue: "#1565C0",
  blueBg: "#E3F2FD",
  dark: "#263238",
  grey: "#757575",
  light: "#F5F5F5",
  white: "#FFFFFF"
};

const PAGE_WIDTH = 595.28; // A4 @ 72dpi
const MARGIN = 40;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2; // 515.28 -> we'll use 505 like original

// ----------------------
// Draw helpers
// ----------------------

function drawTitle(doc, text, x, y, size = 20, color = COLORS.dark) {
  doc.fillColor(color).font("Helvetica-Bold").fontSize(size).text(text, x, y);
}

function drawText(doc, text, x, y, size = 11, color = COLORS.dark) {
  doc.fillColor(color).font("Helvetica").fontSize(size).text(text, x, y);
}

function drawCard(doc, x, y, w, h, color, radius = 12) {
  doc.roundedRect(x, y, w, h, radius).fill(color);
}

function drawDivider(doc, y) {
  doc
    .moveTo(MARGIN, y)
    .lineTo(PAGE_WIDTH - MARGIN, y)
    .strokeColor("#DDDDDD")
    .lineWidth(1)
    .stroke();
}

function drawProgressBar(doc, x, y, width, percent, color) {
  doc.roundedRect(x, y, width, 10, 5).fill("#E0E0E0");
  const filled = Math.max(0, Math.min(100, percent));
  doc.roundedRect(x, y, width * (filled / 100), 10, 5).fill(color);
}

function drawSectionHeader(doc, text, y, color = COLORS.blue, size = 17) {
  drawTitle(doc, text, MARGIN, y, size, color);
  doc
    .moveTo(MARGIN, y + size + 6)
    .lineTo(MARGIN + 60, y + size + 6)
    .strokeColor(color)
    .lineWidth(2)
    .stroke();
}

// ----------------------
// Business logic
// ----------------------

function calculateHealth(data) {
  let score = 100;

  if (data.ph < 5.5 || data.ph > 7.5) score -= 15;
  if (data.temperature < 15 || data.temperature > 35) score -= 10;
  if (data.humidity < 40 || data.humidity > 90) score -= 10;
  if (data.rainfall < 50) score -= 15;
  if (data.nitrogen < 20) score -= 10;
  if (data.phosphorus < 20) score -= 10;
  if (data.potassium < 20) score -= 10;

  return Math.max(score, 0);
}

function getRecommendations(data) {
  const tips = [];

  if (data.ph < 5.5) tips.push("Apply lime to reduce soil acidity.");
  if (data.ph > 7.5) tips.push("Use organic compost to lower alkalinity.");
  if (data.rainfall < 60) tips.push("Provide additional irrigation.");
  if (data.temperature > 35) tips.push("Irrigate during early morning or evening.");
  if (data.humidity < 45) tips.push("Maintain soil moisture using mulch.");
  if (data.nitrogen < 20) tips.push("Apply nitrogen-rich fertilizer.");
  if (data.phosphorus < 20) tips.push("Add phosphorus fertilizer.");
  if (data.potassium < 20) tips.push("Increase potassium application.");

  if (tips.length === 0) {
    tips.push("Excellent soil conditions.");
    tips.push("Continue balanced fertilizer management.");
    tips.push("Monitor crops regularly.");
  }

  return tips;
}

function getStatus(value, min, max) {
  if (value < min) return { text: "LOW", color: COLORS.danger };
  if (value > max) return { text: "HIGH", color: COLORS.warning };
  return { text: "GOOD", color: COLORS.secondary };
}

// ----------------------
// Main
// ----------------------

function generateCropPDF(req, res) {
  const {
    prediction,
    nitrogen,
    phosphorus,
    potassium,
    temperature,
    humidity,
    ph,
    rainfall
  } = req.body;

  if (!prediction) {
    return res.status(400).json({ error: "Missing 'prediction' in request body." });
  }

  const data = {
    nitrogen: Number(nitrogen),
    phosphorus: Number(phosphorus),
    potassium: Number(potassium),
    temperature: Number(temperature),
    humidity: Number(humidity),
    ph: Number(ph),
    rainfall: Number(rainfall)
  };

  const doc = new PDFDocument({ size: "A4", margin: MARGIN });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=KrishiSarthi_Report.pdf"
  );

  doc.pipe(res);

  // ---------------------------------------------------
  // PAGE 1 HEADER
  // ---------------------------------------------------

  doc.rect(0, 0, PAGE_WIDTH, 110).fill(COLORS.primary);

  const logoPath = path.join(process.cwd(), "public/images/logo.png");
  if (fs.existsSync(logoPath)) {
    try {
      doc.image(logoPath, 35, 22, { width: 55, height: 55 });
    } catch (err) {
      // Silently skip logo if it fails to load — don't break the report
    }
  }

  doc
    .fillColor(COLORS.white)
    .font("Helvetica-Bold")
    .fontSize(26)
    .text("KRISHI SARTHI", 100, 28);

  doc
    .font("Helvetica")
    .fontSize(14)
    .text("AI Crop Recommendation Report", 102, 62);

  const reportId = "KS-" + Math.floor(100000 + Math.random() * 900000);
  const now = new Date();

  doc
    .fillColor(COLORS.white)
    .fontSize(9)
    .font("Helvetica")
    .text(`Report ID: ${reportId}`, 390, 30, { width: 155, align: "right" })
    .text(now.toLocaleDateString(), 390, 46, { width: 155, align: "right" })
    .text(now.toLocaleTimeString(), 390, 62, { width: 155, align: "right" });

  // ---------------------------------------------------
  // RECOMMENDED CROP + SOIL HEALTH SCORE
  // ---------------------------------------------------

  drawCard(doc, MARGIN, 135, 335, 90, COLORS.lightGreen);
  drawTitle(doc, "Recommended Crop", MARGIN + 20, 150, 15, COLORS.primary);
  doc
    .fillColor(COLORS.dark)
    .font("Helvetica-Bold")
    .fontSize(28)
    .text(prediction.toUpperCase(), MARGIN + 20, 178, { width: 295 });

  const score = calculateHealth(data);
  let scoreColor = COLORS.secondary;
  if (score < 80) scoreColor = COLORS.warning;
  if (score < 60) scoreColor = COLORS.danger;

  const scoreCardX = MARGIN + 355;
  drawCard(doc, scoreCardX, 135, 505 - 355, 90, scoreColor);
  doc
    .fillColor(COLORS.white)
    .font("Helvetica-Bold")
    .fontSize(12)
    .text("SOIL HEALTH", scoreCardX, 155, { width: 150, align: "center" });
  doc
    .fontSize(26)
    .text(`${score}/100`, scoreCardX, 178, { width: 150, align: "center" });

  // ---------------------------------------------------
  // AI SUMMARY
  // ---------------------------------------------------

  drawDivider(doc, 245);
  drawSectionHeader(doc, "AI Analysis", 260, COLORS.blue, 16);

  doc.roundedRect(MARGIN, 290, 505, 85, 10).fill(COLORS.blueBg);
  doc
    .fillColor(COLORS.dark)
    .font("Helvetica")
    .fontSize(12)
    .text(
      `Our AI model analyzed the soil nutrients and climatic conditions and predicts that "${prediction.toUpperCase()}" is the most suitable crop for cultivation under the given environmental conditions.`,
      MARGIN + 15,
      312,
      { width: 475 }
    );

  // ---------------------------------------------------
  // SOIL & CLIMATE PARAMETER TABLE
  // ---------------------------------------------------

  let y = 400;
  drawSectionHeader(doc, "Soil & Climate Parameters", y, COLORS.blue, 16);
  y += 40;

  const parameters = [
    { label: "Nitrogen", value: data.nitrogen, min: 20, max: 120 },
    { label: "Phosphorus", value: data.phosphorus, min: 20, max: 120 },
    { label: "Potassium", value: data.potassium, min: 20, max: 120 },
    { label: "Temperature", value: data.temperature, min: 18, max: 35 },
    { label: "Humidity", value: data.humidity, min: 45, max: 90 },
    { label: "Soil pH", value: data.ph, min: 5.5, max: 7.5 },
    { label: "Rainfall", value: data.rainfall, min: 60, max: 250 }
  ];

  const tableRowHeight = 28;
  const tableRowGap = 8;

  parameters.forEach((item, i) => {
    const status = getStatus(item.value, item.min, item.max);
    const rowFill = i % 2 === 0 ? "#FAFAFA" : "#F1F1F1";

    doc.roundedRect(MARGIN, y, 505, tableRowHeight, 6).fill(rowFill);
    drawText(doc, item.label, MARGIN + 15, y + 8, 11);
    drawText(doc, item.value.toString(), MARGIN + 170, y + 8, 11);

    doc.roundedRect(MARGIN + 300, y + 4, 75, 18, 6).fill(status.color);
    doc
      .fillColor(COLORS.white)
      .font("Helvetica-Bold")
      .fontSize(9)
      .text(status.text, MARGIN + 300, y + 9, { width: 75, align: "center" });

    drawProgressBar(
      doc,
      MARGIN + 395,
      y + 9,
      90,
      Math.min(item.value, 100),
      status.color
    );

    y += tableRowHeight + tableRowGap;
  });

  // ---------------------------------------------------
  // DANGER ZONE
  // ---------------------------------------------------

  const warnings = [];
  if (data.ph < 5.5) warnings.push("Acidic Soil");
  if (data.ph > 7.5) warnings.push("Alkaline Soil");
  if (data.temperature > 38) warnings.push("High Temperature");
  if (data.humidity < 40) warnings.push("Low Humidity");
  if (data.rainfall < 50) warnings.push("Insufficient Rainfall");
  if (warnings.length === 0) warnings.push("No critical issues detected.");

  const dangerBoxHeight = 45 + warnings.length * 18 + 10;

  // If the danger box would run off the page, start a fresh page for it
  if (y + dangerBoxHeight > 760) {
    doc.addPage();
    y = MARGIN;
  }

  doc.roundedRect(MARGIN, y, 505, dangerBoxHeight, 10).fill(COLORS.dangerBg);
  drawTitle(doc, "Risk Factors", MARGIN + 15, y + 15, 15, COLORS.danger);

  let wy = y + 42;
  warnings.forEach((w) => {
    drawText(doc, "• " + w, MARGIN + 15, wy, 11, COLORS.danger);
    wy += 18;
  });

  // ---------------------------------------------------
  // PAGE 2 — RECOMMENDATIONS
  // ---------------------------------------------------

  doc.addPage();
  doc.rect(0, 0, PAGE_WIDTH, 70).fill(COLORS.primary);
  doc
    .fillColor(COLORS.white)
    .fontSize(22)
    .font("Helvetica-Bold")
    .text("Farming Recommendations", MARGIN, 25);

  const tips = getRecommendations(data);

  y = 105;
  drawTitle(doc, "AI Suggestions", MARGIN, y, 14, COLORS.dark);
  y += 32;

  tips.forEach((tip) => {
    doc.roundedRect(MARGIN, y - 5, 505, 30, 8).fill(COLORS.light);
    doc
      .fillColor(COLORS.primary)
      .font("Helvetica")
      .fontSize(12)
      .text("✔ " + tip, MARGIN + 15, y + 3, { width: 470 });
    y += 40;
  });

  // ---------------------------------------------------
  // BEST PRACTICES
  // ---------------------------------------------------

  y += 15;
  drawSectionHeader(doc, "Best Farming Practices", y, COLORS.blue, 16);
  y += 40;

  const practices = [
    "Use certified quality seeds",
    "Monitor crops weekly",
    "Avoid excessive fertilizer use",
    "Follow crop rotation",
    "Use drip irrigation where possible",
    "Test soil before every season"
  ];

  practices.forEach((p) => {
    doc.circle(MARGIN + 8, y + 7, 3).fill(COLORS.secondary);
    drawText(doc, p, MARGIN + 25, y, 12, COLORS.dark);
    y += 25;
  });

  // ---------------------------------------------------
  // FOOTER
  // ---------------------------------------------------

  doc
    .moveTo(MARGIN, 730)
    .lineTo(PAGE_WIDTH - MARGIN, 730)
    .strokeColor("#DDDDDD")
    .stroke();

  doc
    .fillColor(COLORS.grey)
    .fontSize(11)
    .text("Generated by Krishi Sarthi AI", MARGIN, 745, {
      width: 505,
      align: "center"
    });

  doc.fontSize(10).text("Helping Farmers Grow Smarter", MARGIN, 762, {
    width: 505,
    align: "center"
  });

  doc
    .fontSize(9)
    .fillColor("#999999")
    .text(
      "This report is AI-generated and should be used as a decision-support tool. Farmers are encouraged to consult local agricultural experts before making final cultivation decisions.",
      MARGIN + 15,
      785,
      { width: 475, align: "center" }
    );

  doc.end();
}

module.exports = generateCropPDF;