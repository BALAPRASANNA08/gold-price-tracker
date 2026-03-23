const CONFIG = {
  GOLD_MULTIPLIER: 1.095,
  SILVER_MULTIPLIER: 1.13
};

let history = JSON.parse(localStorage.getItem("history")) || {
  gold: [],
  silver: []
};

let goldChart, silverChart;

// Chart creator
function createChart(ctx, label) {
  return new Chart(ctx, {
    type: "line",
    data: {
      labels: [],
      datasets: [{
        label: label,
        data: [],
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        zoom: {
          zoom: {
            wheel: { enabled: true },
            pinch: { enabled: true },
            mode: 'x'
          },
          pan: {
            enabled: true,
            mode: 'x'
          }
        }
      }
    }
  });
}

// Init charts
function initCharts() {
  goldChart = createChart(document.getElementById("goldChart"), "Gold");
  silverChart = createChart(document.getElementById("silverChart"), "Silver");
}

// Trend
function trend(arr) {
  if (arr.length < 2) return "—";
  return arr[arr.length-1] > arr[arr.length-2] ? "📈 Up" : "📉 Down";
}

// Fetch
async function fetchData() {
  try {
    const [goldRes, silverRes, forexRes] = await Promise.all([
      fetch("https://api.gold-api.com/price/XAU"),
      fetch("https://api.gold-api.com/price/XAG"),
      fetch("https://api.frankfurter.app/latest?from=USD&to=INR")
    ]);

    const goldData = await goldRes.json();
    const silverData = await silverRes.json();
    const forexData = await forexRes.json();

    const usdToInr = forexData.rates.INR;

    const goldUSD = goldData.price;
    const silverUSD = silverData.price;

    // Base conversion
    const goldPerGram = (goldUSD / 31.1035) * usdToInr;
    const silverPerGram = (silverUSD / 31.1035) * usdToInr;

    // Adjusted
    const gold24 = goldPerGram * CONFIG.GOLD_MULTIPLIER;
    const gold22 = gold24 * (22/24);

    const silverPerKg = silverPerGram * CONFIG.SILVER_MULTIPLIER * 1000;

    // UI update
    document.getElementById("goldUSD").innerText = goldUSD.toFixed(2);
    document.getElementById("silverUSD").innerText = silverUSD.toFixed(2);

    document.getElementById("g24").innerText =
      gold24.toLocaleString('en-IN', { maximumFractionDigits: 0 });

    document.getElementById("g22").innerText =
      gold22.toLocaleString('en-IN', { maximumFractionDigits: 0 });

    document.getElementById("silver").innerText =
      silverPerKg.toLocaleString('en-IN', { maximumFractionDigits: 0 });

    // Store
    history.gold.push(gold24);
    history.silver.push(silverPerKg);

    if (history.gold.length > 40) {
      history.gold.shift();
      history.silver.shift();
    }

    localStorage.setItem("history", JSON.stringify(history));

    // Trends
    document.getElementById("goldTrend").innerText = trend(history.gold);
    document.getElementById("silverTrend").innerText = trend(history.silver);

    // Charts
    function updateChart(chart, data) {
      chart.data.labels = data.map((_, i) => i + 1);
      chart.data.datasets[0].data = data;
      chart.update();
    }

    updateChart(goldChart, history.gold);
    updateChart(silverChart, history.silver);

    document.getElementById("time").innerText =
      new Date().toLocaleTimeString();

    document.getElementById("status").innerText = "● LIVE";

  } catch (err) {
    console.error(err);
    document.getElementById("status").innerText = "Error loading data";
  }
}

// Init
initCharts();
fetchData();
setInterval(fetchData, 60000);