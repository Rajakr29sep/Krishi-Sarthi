const axios = require("axios");

const FAST_API_URL = process.env.FAST_API_URL;

async function getCropRecommendation(data) {
    try {
        const response = await axios.post(FAST_API_URL, data);
        return response.data;
    } catch (error) {
        console.error("FastAPI Error:", error.message);

        throw new Error("Unable to connect to Crop Recommendation API");
    }
}

module.exports = {
    getCropRecommendation
};