import axios from "axios";
import Setting from "../models/setting.js";
import { getRazorpayKeys } from "../config/razorpay.js";

export function roundMoney(n) {
  return parseFloat(Number(n || 0).toFixed(2));
}

/**
 * Normalize a GST rate to a 0–1 fraction.
 * Values in (1, 100] are treated as percents (18 → 0.18).
 */
export function normalizeGstRate(value) {
  const n = parseFloat(value);
  if (!Number.isFinite(n) || n < 0) {
    throw new Error("GST rate must be a number between 0 and 100");
  }
  if (n > 100) {
    throw new Error("GST rate cannot exceed 100%");
  }
  const fraction = n > 1 ? n / 100 : n;
  return parseFloat(fraction.toFixed(4));
}

export function coerceGstEnabled(value) {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "1" || value === 1) return true;
  if (value === "false" || value === "0" || value === 0) return false;
  throw new Error("gstEnabled must be a boolean");
}

export function applyGst(taxableAmount, config) {
  const taxable = roundMoney(Math.max(0, Number(taxableAmount) || 0));
  const effectiveRate = Number(config?.effectiveRate) || 0;
  const tax = roundMoney(taxable * effectiveRate);
  const grandTotal = roundMoney(taxable + tax);
  return {
    tax,
    grandTotal,
    gstRate: effectiveRate,
    enabled: Boolean(config?.enabled && effectiveRate > 0),
  };
}

export async function getGstConfig() {
  try {
    const enabled = await Setting.getGstEnabled();
    let rate = parseFloat(await Setting.getGstRate());
    if (!Number.isFinite(rate) || rate < 0) rate = 0;
    if (rate > 1 && rate <= 100) rate = rate / 100;
    if (rate > 1) rate = 0;
    return {
      enabled,
      rate,
      effectiveRate: enabled ? rate : 0,
    };
  } catch (err) {
    console.error("Failed to load GST config, defaulting to GST off:", err?.message || err);
    return { enabled: false, rate: 0, effectiveRate: 0 };
  }
}

export function gstNotesFromConfig(config) {
  return {
    gstEnabled: config?.enabled ? "true" : "false",
    gstRate: String(config?.rate ?? 0),
  };
}

export function parseGstSnapshotFromNotes(notes, fallbackConfig) {
  if (
    !notes ||
    (notes.gstEnabled === undefined &&
      notes.gstRate === undefined &&
      notes.gstEffectiveRate === undefined)
  ) {
    return fallbackConfig;
  }

  const enabledRaw = notes.gstEnabled;
  const enabled =
    enabledRaw === undefined || enabledRaw === ""
      ? fallbackConfig.enabled
      : String(enabledRaw) === "true" || enabledRaw === true || String(enabledRaw) === "1";

  let rate =
    notes.gstRate !== undefined && notes.gstRate !== ""
      ? parseFloat(notes.gstRate)
      : fallbackConfig.rate;
  if (!Number.isFinite(rate) || rate < 0) rate = 0;
  if (rate > 1 && rate <= 100) rate = rate / 100;
  if (rate > 1) rate = 0;

  return {
    enabled,
    rate,
    effectiveRate: enabled ? rate : 0,
  };
}

export async function fetchRazorpayOrderNotes(orderId) {
  if (!orderId) return null;
  try {
    const { keyId, keySecret } = await getRazorpayKeys();
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await axios.get(`https://api.razorpay.com/v1/orders/${orderId}`, {
      headers: { Authorization: `Basic ${auth}` },
      timeout: 15000,
    });
    return res.data?.notes || null;
  } catch (err) {
    console.warn(
      "Could not fetch Razorpay order notes for GST snapshot:",
      err?.message || err
    );
    return null;
  }
}

export async function resolveGstConfigForOrder(orderId, fallbackConfig) {
  const notes = await fetchRazorpayOrderNotes(orderId);
  return parseGstSnapshotFromNotes(notes, fallbackConfig);
}

export async function computeGstForCharge(taxableAmount, { razorpayOrderId } = {}) {
  const live = await getGstConfig();
  const config = razorpayOrderId
    ? await resolveGstConfigForOrder(razorpayOrderId, live)
    : live;
  return { config, ...applyGst(taxableAmount, config) };
}
