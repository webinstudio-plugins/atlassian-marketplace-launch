/* global VENDOR_CONFIG */
(() => {
  const form = document.querySelector("#estimate-form");
  const result = document.querySelector("#estimate");
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: VENDOR_CONFIG.pricing.currency });
  const { pricing, apps } = VENDOR_CONFIG;

  function update() {
    if (!form.checkValidity()) {
      result.querySelector("strong").textContent = "—";
      result.querySelector(".breakdown").textContent = "Enter a valid value for each field to see your estimate.";
      return;
    }
    const app = apps.find(item => item.id === form.elements.app.value);
    const seats = form.elements.seats.valueAsNumber;
    let lower = 0;
    let cents = 0;
    if (seats > pricing.freeMax) {
      pricing.bands.forEach(({ ceiling }, index) => {
        const count = Math.max(0, Math.min(seats, ceiling) - lower);
        cents += count * app.rates[index];
        lower = ceiling;
      });
    }
    const annual = form.elements.cycle.value === "annual";
    const cost = cents / 100 * (annual ? pricing.annualMonthsCharged : 1);
    const hours = form.elements.reviews.valueAsNumber * form.elements.minutes.valueAsNumber / 60 * (annual ? 12 : 1);
    const benefit = hours * form.elements.hourly.valueAsNumber;
    const net = benefit - cost;
    const roi = cost ? ((net / cost) * 100).toLocaleString("en-US", { maximumFractionDigits: 1 }) + "%" : "N/A (no subscription cost)";
    result.querySelector(".result-label").textContent = annual ? "Estimated annual subscription" : "Estimated monthly subscription";
    result.querySelector("strong").textContent = money.format(cost);
    result.querySelector(".breakdown").textContent = hours.toLocaleString("en-US", {maximumFractionDigits: 1}) + " hours recovered · " + money.format(benefit) + " time value · " + money.format(net) + " net value · ROI " + roi + (annual ? " · Same-seat annual saving " + money.format(cents / 100 * (12 - pricing.annualMonthsCharged)) : "");
  }
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", event => { event.preventDefault(); update(); });
  update();
})();
