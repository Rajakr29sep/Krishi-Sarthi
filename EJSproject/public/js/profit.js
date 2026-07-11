/* ===========================================================
   KRISHI SARTHI - PROFIT PREDICTION
   profit.js (WITHOUT MANDI SEARCH)
=========================================================== */

// ===============================
// ELEMENTS
// ===============================

const profitForm = document.getElementById("profitForm");

const crop = document.getElementById("crop");

const state = document.getElementById("state");

const district = document.getElementById("district");

const land = document.getElementById("land");

const yieldInput = document.getElementById("yield");

const price = document.getElementById("price");

const cost = document.getElementById("cost");

const fetchPriceBtn = document.getElementById("fetchPrice");

// Result Elements

const revenueResult = document.getElementById("revenueResult");

const costResult = document.getElementById("costResult");

const profitResult = document.getElementById("profitResult");

const roiResult = document.getElementById("roiResult");

const acreResult = document.getElementById("acreResult");

const livePrice = document.getElementById("livePrice");





// ===============================
// HELPERS
// ===============================

function formatMoney(value) {
  return (
    "₹ " +
    Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function num(element) {
  return Number(element.value) || 0;
}

// ===============================
// VALIDATION
// ===============================

function validateForm() {
  let fields = [
    [crop, "Enter Crop"],

    [state, "Enter State"],

    [district, "Enter District"],
  ];

  for (let item of fields) {
    if (item[0].value.trim() === "") {
      alert(item[1]);

      item[0].focus();

      return false;
    }
  }

  return true;
}

// ===============================
// BUTTON LOADING
// ===============================

function setLoading(status) {
  if (status) {
    fetchPriceBtn.disabled = true;

    fetchPriceBtn.innerHTML = "Fetching...";
  } else {
    fetchPriceBtn.disabled = false;

    fetchPriceBtn.innerHTML = `<i class="fas fa-sync-alt"></i> Live Price`;
  }
}

// ===============================
// PROFIT CALCULATION
// ===============================

function calculateProfit() {
  let area = num(land);

  let cropYield = num(yieldInput);

  let marketPrice = num(price);

  let totalCost = num(cost);

  let revenue = cropYield * marketPrice;

  let profit = revenue - totalCost;

  let roi = 0;

  if (totalCost > 0) {
    roi = (profit / totalCost) * 100;
  }

  let perAcre = 0;

  if (area > 0) {
    perAcre = profit / area;
  }

  revenueResult.innerHTML = formatMoney(revenue);

  costResult.innerHTML = formatMoney(totalCost);

  profitResult.innerHTML = formatMoney(profit);

  roiResult.innerHTML = roi.toFixed(2) + "%";

  acreResult.innerHTML = formatMoney(perAcre);

  profitResult.style.color = profit >= 0 ? "green" : "red";
}

// ===============================
// API BUILDER
// ===============================

function buildAPI() {
  let params = new URLSearchParams();

  if (crop.value.trim()) {
    params.append("commodity", crop.value.trim());
  }

  if (state.value.trim()) {
    params.append("state", state.value.trim());
  }

  if (district.value.trim()) {
    params.append("district", district.value.trim());
  }

  return `/api/live-price?${params.toString()}`;
}
// ===============================
// LIVE PRICE FETCH
// ===============================

async function getLivePrice() {
  if (!validateForm()) return;

  setLoading(true);

  try {
    let url = buildAPI();

    console.log("API URL:", url);

    let response = await fetch(url);

    let data = await response.json();

    console.log("API DATA:", data);

    if (!data.records || data.records.length === 0) {
      livePrice.innerHTML = "No mandi data found";
      Swal.fire({
        icon: "info",
        title: "Live Mandi Price Not Available",
        text: "The prices are fetched from the Government of India's Data.gov.in portal. The selected crop may not be available in your chosen district/mandi at the moment, or today's prices may not have been reported yet.",
        confirmButtonText: "OK",
      });

      return;
    }

    let cropName = crop.value.toLowerCase().trim();

    let selected = data.records.find((item) => {
      let name = String(item.commodity || "").toLowerCase();

      return name.includes(cropName);
    });

    if (!selected) {
      selected = data.records[0];
    }

    console.log("SELECTED RECORD:", selected);

    const marketInfo = document.getElementById("marketInfo");

marketInfo.innerHTML = `
<div class="market-card">

    <h3>🌾 Live Mandi Price Details</h3>

    <div class="market-grid">

        <div class="market-item">
            <span>Crop</span>
            <strong>${selected.commodity}</strong>
        </div>

        <div class="market-item">
            <span>Market</span>
            <strong>${selected.market}</strong>
        </div>

        <div class="market-item">
            <span>District</span>
            <strong>${selected.district}</strong>
        </div>

        <div class="market-item">
            <span>State</span>
            <strong>${selected.state}</strong>
        </div>

        <div class="market-item">
            <span>Variety</span>
            <strong>${selected.variety}</strong>
        </div>

        <div class="market-item">
            <span>Grade</span>
            <strong>${selected.grade}</strong>
        </div>

        <div class="market-item">
            <span>Arrival Date</span>
            <strong>${selected.arrival_date}</strong>
        </div>

        <div class="market-item">
            <span>Minimum Price</span>
            <strong>₹ ${selected.min_price}</strong>
        </div>

        <div class="market-item">
            <span>Modal Price</span>
            <strong style="color:#28a745;">₹ ${selected.modal_price}</strong>
        </div>

        <div class="market-item">
            <span>Maximum Price</span>
            <strong>₹ ${selected.max_price}</strong>
        </div>

    </div>

</div>
`;

    // Find price field automatically

    let priceKey = Object.keys(selected).find((key) => {
      let k = key.toLowerCase();

      return k.includes("modal") || k.includes("price") || k.includes("max");
    });

    if (!priceKey) {
      livePrice.innerHTML = "Price field missing";

      return;
    }

    let mandiPrice = Number(String(selected[priceKey]).replace(/,/g, ""));

    if (isNaN(mandiPrice) || mandiPrice <= 0) {
      livePrice.innerHTML = "Invalid price";

      return;
    }

    price.value = mandiPrice;

    livePrice.innerHTML = formatMoney(mandiPrice);

    calculateProfit();
  } catch (error) {
    console.log(error);

    livePrice.innerHTML = "API Error";
  } finally {
    setLoading(false);
  }
}

// ===============================
// EVENTS
// ===============================

[land, yieldInput, price, cost].forEach((input) => {
  input.addEventListener("input", calculateProfit);
});

profitForm.addEventListener("submit", function (e) {
  e.preventDefault();

  calculateProfit();
});

fetchPriceBtn.addEventListener("click", getLivePrice);

// ===============================
// RESET
// ===============================

function clearResults() {
  revenueResult.innerHTML = "₹0";

  costResult.innerHTML = "₹0";

  profitResult.innerHTML = "₹0";

  roiResult.innerHTML = "0%";

  acreResult.innerHTML = "₹0";

  livePrice.innerHTML = "₹0";
}

window.onload = function () {
  clearResults();

  console.log("Krishi Sarthi Loaded");
};

console.log("Profit Module Ready");


document.getElementById("downloadOfficialData").addEventListener("click", () => {
    window.open(
        "https://www.data.gov.in/catalog/current-daily-price-various-commodities-various-markets-mandi",
        "_blank"
    );
});

const fetchPriceBtn2 = document.getElementById("fetchPriceBtn");

fetchPriceBtn2.addEventListener("click", function () {
    document.getElementById("resultSection").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});