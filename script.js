
const byId = (id) => document.getElementById(id);

const number = (id) => Number(byId(id).value);

function money(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2
  }).format(value);
}

function calculate() {
  const symbol = byId("symbol").value.trim().toUpperCase();
  const price = number("price");
  const circulating = number("circulating");
  const total = number("total");
  const tvl = number("tvl");
  const revenue = number("revenue");

  const values = [
    price, circulating, total, tvl, revenue
  ];

  if (values.some(v => !Number.isFinite(v) || v < 0)) {
    byId("warning").textContent =
      "يرجى إدخال أرقام صحيحة غير سالبة.";
    return;
  }

  if (circulating > total && total > 0) {
    byId("warning").textContent =
      "المعروض المتداول أكبر من إجمالي المعروض!";
    return;
  }

  const marketCap = price * circulating;
  const fdv = price * total;

  const floatPercent = total > 0
    ? (circulating / total) * 100
    : null;

  const mcapTvl = tvl > 0
    ? marketCap / tvl
    : null;

  byId("resultTitle").textContent =
    `نتائج ${symbol || "TOKEN"}`;

  byId("marketCap").textContent = money(marketCap);
  byId("fdv").textContent = money(fdv);

  byId("floatPct").textContent =
    floatPercent === null
      ? "غير متاح"
      : floatPercent.toFixed(2) + "%";

  byId("mcapTvl").textContent =
    mcapTvl === null
      ? "غير متاح"
      : mcapTvl.toFixed(2) + "x";

  byId("warning").textContent =
    "هذه مؤشرات وصفية وليست تقييماً للقيمة العادلة. يجب التحقق من مصادر البيانات قبل إصدار الحكم.";
}

byId("calculate").addEventListener("click", calculate);

calculate();


