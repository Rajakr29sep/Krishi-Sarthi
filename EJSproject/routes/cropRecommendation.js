const express = require("express");

const router = express.Router();

const cropController = require("../controllers/cropController");
const { getCropRecommendation } = require("../services/fastApiService");

const generateCropPDF = require("../utils/pdfGenerator");


router.get("/", (req, res) => {
    res.render("crop", {
        prediction: null,
        formData: {}
    });
});
router.post("/", cropController.predictCrop);

// router.post("/download-pdf", async (req, res) => {

//   const prediction = req.body.prediction;

//   const PDFDocument = require("pdfkit");
//   const doc = new PDFDocument();

//   res.setHeader(
//     "Content-Disposition",
//     "attachment; filename=CropReport.pdf"
//   );

//   res.setHeader(
//     "Content-Type",
//     "application/pdf"
//   );

//   doc.pipe(res);

//   doc.fontSize(22).text("Krishi Sarthi", {
//     align: "center",
//   });

//   doc.moveDown();

//   doc.fontSize(18).text("AI Crop Recommendation Report");

//   doc.moveDown();

//   doc.text(`Recommended Crop: ${prediction}`);
//   doc.text(`Nitrogen: ${req.body.nitrogen}`);
//   doc.text(`Phosphorus: ${req.body.phosphorus}`);
//   doc.text(`Potassium: ${req.body.potassium}`);
//   doc.text(`Temperature: ${req.body.temperature}`);
//   doc.text(`Humidity: ${req.body.humidity}`);
//   doc.text(`pH: ${req.body.ph}`);
//   doc.text(`Rainfall: ${req.body.rainfall}`);

//   doc.end();
// });


router.post("/download-pdf", generateCropPDF);

module.exports = router;
