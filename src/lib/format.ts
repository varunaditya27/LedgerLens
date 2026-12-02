const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

export const money = (minor: number) => inr.format(minor / 100);

/** Wall-clock time in India, whatever the viewer's zone, so shared screenshots agree. */
export const clock = (ms: number) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" }).format(ms);

export const pct = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;
