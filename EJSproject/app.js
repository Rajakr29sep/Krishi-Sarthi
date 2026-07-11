require("dotenv").config();

const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
// const cors = require("cors");
const methodOverride = require("method-override");
const app = express();
const session = require("express-session");
const User = require("./models/users");
const userRouters = require("./routes/users");
const voiceRoutes = require("./routes/voice");
const flash = require("connect-flash");
const cropRoutes = require("./routes/cropRecommendation");

const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ===============================
// Middleware
// ===============================
// app.use(
//   cors({
//     origin: "http://localhost:5173", // React URL
//     credentials: true,
//   }),
// );

app.use(express.urlencoded({ extended: true }));

app.use(express.json());

// ===============================
// Static Files
// ===============================
app.use(express.static(path.join(__dirname, "public")));

// ===============================
// View Engine
// ===============================
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

main()
  .then(() => {
    console.log("✅ Connected to MongoDB");
  })
  .catch((err) => {
    console.log(err);
  });

async function main() {
  await mongoose.connect("mongodb://127.0.0.1:27017/krishiSarthi");
}

const sessionOptions = {
  secret: process.env.SECRET,
  resave: false,
  saveUninitialized: false,

  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,

    sameSite: "lax",
    secure: false, // localhost only
  },
};

app.use(session(sessionOptions));

app.use(flash());

// for authentication passport
const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;

app.use(passport.initialize());
app.use(passport.session());

passport.use(
  new LocalStrategy({ usernameField: "email" }, User.authenticate()),
);

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// ✅ This middleware must come BEFORE routes
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currUser = req.user;
  next();
});

// ✅ Then register routes
app.use("/user", userRouters);
app.use("/crop", cropRoutes);

app.use("/voice", voiceRoutes);

// ===============================
// Routes
// ===============================

app.use(
  "/weather-assets",
  express.static(path.join(__dirname, "weather/dist")),
);

//weather
const axios = require("axios");

app.get("/api/weather", async (req, res) => {
  try {
    const city = req.query.city;

    const geo = await axios.get(
      "http://api.openweathermap.org/geo/1.0/direct",
      {
        params: {
          q: city,
          limit: 1,
          appid: process.env.OPENWEATHER_API_KEY,
        },
      },
    );

    if (geo.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: "City not found",
      });
    }

    const { lat, lon, name, state, country } = geo.data[0];

    const weather = await axios.get(
      "https://api.openweathermap.org/data/2.5/weather",
      {
        params: {
          lat,
          lon,
          units: "metric",
          appid: process.env.OPENWEATHER_API_KEY,
        },
      },
    );

    const result = weather.data;

    res.json({
      success: true,

      city: name,
      state,
      country,
      latitude: lat,
      longitude: lon,

      temperature: result.main.temp,
      feelsLike: result.main.feels_like,
      maxTemperature: result.main.temp_max,
      minTemperature: result.main.temp_min,

      humidity: result.main.humidity,
      pressure: result.main.pressure,
      seaLevel: result.main.sea_level || null,
      groundLevel: result.main.grnd_level || null,

      windSpeed: result.wind.speed,
      windDegree: result.wind.deg,
      windGust: result.wind.gust || null,

      cloudiness: result.clouds.all,
      visibility: result.visibility,

      weather: result.weather[0].main,
      description: result.weather[0].description,
      icon: result.weather[0].icon,

      rainLast1Hour: result.rain?.["1h"] || 0,
      rainLast3Hours: result.rain?.["3h"] || 0,

      snowLast1Hour: result.snow?.["1h"] || 0,

      sunrise: new Date(result.sys.sunrise * 1000).toLocaleTimeString(),
      sunset: new Date(result.sys.sunset * 1000).toLocaleTimeString(),

      timezone: result.timezone,
      dateTime: new Date().toLocaleString(),
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// Home Page
app.get("/", (req, res) => {
  res.render("index", {
    title: "Krishi Sarthi",
  });
});

// app.get("/check-auth", (req, res) => {
//   console.log("Session:", req.session);
//   console.log("User:", req.user);

//   res.json({
//     authenticated: req.isAuthenticated(),
//     user: req.user,
//   });
// });

// About Page
app.get("/about", (req, res) => {
  res.render("about", {
    title: "About Us",
  });
});

// Contact Page
app.get("/contact", (req, res) => {
  res.render("contact", {
    title: "Contact",
  });
});

// Dashboard
app.get("/dashboard", (req, res) => {
  res.render("dashboard", {
    title: "Dashboard",
  });
});

// Crop Recommendation

// Disease Prediction
app.get("/disease", (req, res) => {
  res.render("disease", {
    title: "Disease Prediction",
  });
});

// Profit Prediction
app.get("/profit", (req, res) => {
  res.render("profit", {
    title: "Profit Prediction",
  });
});

// Estimated Cost

app.post("/cost", async (req, res) => {
  const { crop, land, seed, fertilizer, labour, irrigation, others } = req.body;

  const total =
    Number(seed) +
    Number(fertilizer) +
    Number(labour) +
    Number(irrigation) +
    Number(others);

  const prompt = `
You are a concise agricultural advisor for Indian farmers. Be brief and use bullet points only.

Crop: "${crop}" | Land: ${land} acres | Total Cost: ₹${total}
Costs: Seed ₹${seed}, Fertilizer ₹${fertilizer}, Labour ₹${labour}, Irrigation ₹${irrigation}, Others ₹${others}

Respond with EXACTLY these 6 sections using markdown. Keep each section to 2-3 bullet points max:

## ✅ Cost Assessment
(Are these costs reasonable for ${crop} in India? Yes/No + 1 line reason)

## ⚠️ Missing Costs
(2-3 commonly missed expenses for this crop)

## 📈 Yield & Profit
(Expected yield in quintals and estimated profit for ${land} acres)

## 💡 Cost-Saving Tips
(3 specific tips for ${crop})

## 🏛️ Government Schemes
(2-3 relevant schemes/subsidies for ${crop} farmers in India)

## 🔴 Key Risks
(2-3 main risks to watch out for)

Be short, factual, and farmer-friendly. No long paragraphs.
    `;

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const result = await model.generateContent(prompt);

    const aiResponse = result.response.text();
    const aiResponseHTML = marked(aiResponse);

    res.render("cost", {
      title: "Estimated cost",
      total,
      crop,
      land,
      seed,
      fertilizer,
      labour,
      irrigation,
      others,
      aiResponse: aiResponseHTML,
    });
  } catch (err) {
    console.error("Gemini AI Error : ", err);
    req.flash("error", "AI service failed . Please try again");
    res.redirect("/cost");
  }
});

// Estimated Cost
app.get("/cost", (req, res) => {
  
  res.render("cost", {
    title: "Estimated Cost",
    total: null,
    crop: null,
    land: null,
    seed: null,
    fertilizer: null,
    labour: null,
    irrigation: null,
    others: null,
    aiResponse: null,
  });
});

// Government Schemes
app.get("/schemes", (req, res) => {
  res.render("schemes", {
    title: "Government Schemes",
  });
});

// AI Chatbot
app.get("/chatbot", (req, res) => {
  res.render("chatbot", {
    title: "AI Chatbot",
  });
});

app.get("/weather", (req, res) => {
  res.render("weather", {
    title: "Weather",
  });
});

app.get("/api/live-price", async (req, res) => {
  try {
    const { commodity, state, district } = req.query;

    const params = new URLSearchParams({
      "api-key": process.env.PROFIT_API,
      format: "json",
      limit: "100",
    });

    if (commodity) {
      params.append("filters[commodity]", commodity);
    }

    if (state) {
      params.append("filters[state]", state);
    }

    if (district) {
      params.append("filters[district]", district);
    }

    const url = `https://api.data.gov.in/resource/${process.env.RESOURCE_ID}?${params}`;

    const response = await fetch(url);
    const data = await response.json();

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch data" });
  }
});

//speech TO text recognition
const askGroq = require("./services/groqService");
app.post("/api/transcript", async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({
      success: false,
      reply: "Please login first.",
    });
  }

  const { text } = req.body;

  const reply = await askGroq(req.user._id, text);

  res.json({
    success: true,
    reply,
  });
});

// ===============================
// 404 Page
// ===============================
app.use((req, res) => {
  res.status(404).send("404 | Page Not Found");
});

// ===============================
// Server
// ===============================
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server is running at http://localhost:${PORT}`);
});
