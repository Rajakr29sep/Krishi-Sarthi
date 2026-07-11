const { getCropRecommendation } = require("../services/fastApiService");

exports.predictCrop = async (req, res) => {
  console.log("✅ Controller reached");
  console.log(req.body);
  try {
    const {
      nitrogen,
      phosphorus,
      potassium,
      temperature,
      humidity,
      ph,
      rainfall,
    } = req.body;

    const prediction = await getCropRecommendation({
      N: Number(nitrogen),
      P: Number(phosphorus),
      K: Number(potassium),
      temperature: Number(temperature),
      humidity: Number(humidity),
      ph: Number(ph),
      rainfall: Number(rainfall),
    });

    res.render("crop", {
      prediction: prediction.recommended_crop,
      formData: req.body,
    });
  } catch (err) {
    console.log(err);

    req.flash("error", "Unable to predict crop.");

    res.redirect("/crop");
  }
};
