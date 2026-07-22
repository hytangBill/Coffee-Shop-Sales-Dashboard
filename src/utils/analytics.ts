/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SalesRecord, CleanedSalesRecord, RFMRecord, ProfileSummary } from "../types";

/**
 * Clean and augment raw sales records
 */
export function cleanAndAugmentData(rawRecords: SalesRecord[]): CleanedSalesRecord[] {
  return rawRecords.map(record => {
    // Standardize product name (remove trailing spaces, e.g. "Scottish Cream Scone ")
    const cleanedProduct = typeof record.product === "string" ? record.product.trim() : "";
    const cleanCategory = typeof record.category === "string" ? record.category.trim() : "Unknown";
    const cleanLocation = typeof record.location === "string" ? record.location.trim() : "Unknown";

    // Handle flexible date format (e.g., "1/1/2023", "2023-01-01")
    let parsedDate = record.date || "2023-01-01";
    // Standardize dates from "M/D/YYYY" to "YYYY-MM-DD" for chronological sorting
    if (typeof parsedDate === "string" && parsedDate.includes("/")) {
      const parts = parsedDate.split("/");
      if (parts.length === 3) {
        const m = parts[0].padStart(2, "0");
        const d = parts[1].padStart(2, "0");
        let y = parts[2];
        if (y.length === 2) y = `20${y}`;
        parsedDate = `${y}-${m}-${d}`;
      }
    }

    // Standardize time format (ensure we have HH:MM:SS)
    let timeStr = record.time || "00:00:00";
    if (timeStr && typeof timeStr === "string" && !timeStr.includes(":")) {
      timeStr = "00:00:00";
    } else if (timeStr && typeof timeStr === "string") {
      const parts = timeStr.split(":");
      if (parts.length === 2) {
        timeStr = `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}:00`;
      } else if (parts.length === 3) {
        timeStr = `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}:${parts[2].padStart(2, "0")}`;
      }
    }

    // Safe Datetime Construction
    let datetime = new Date(`${parsedDate}T${timeStr}`);
    if (isNaN(datetime.getTime())) {
      datetime = new Date(parsedDate);
    }
    if (isNaN(datetime.getTime())) {
      datetime = new Date();
    }

    const hour = datetime.getHours() || 0;

    // Create unique transaction ID (grouping concurrent purchases by the same customer)
    const transactionId = `${parsedDate}_${timeStr}_${record.customer_id}`;

    return {
      ...record,
      product: cleanedProduct,
      category: cleanCategory,
      location: cleanLocation,
      date: parsedDate,
      time: timeStr,
      datetime,
      hour,
      transaction_id: transactionId,
      sales: Number(record.sales) || 0,
      quantity: Number(record.quantity) || 0
    };
  });
}

/**
 * Sorts array and assigns quintile rank scores (1 to 5)
 * Port of pandas qcut(rank(method='first'))
 */
function calculateQuintiles(
  items: { id: string; val: number }[],
  ascending: boolean
): Record<string, number> {
  // Sort by value. If values are equal, sort alphabetically by id to break ties (method='first')
  const sorted = [...items].sort((a, b) => {
    if (a.val !== b.val) {
      return a.val - b.val;
    }
    return a.id.localeCompare(b.id);
  });

  const n = sorted.length;
  const scores: Record<string, number> = {};

  sorted.forEach((item, index) => {
    // index ranges from 0 to n-1
    // We want to divide this into 5 bins
    // Math.floor((index * 5) / n) gives bins 0, 1, 2, 3, 4
    const bin = Math.floor((index * 5) / n); // 0-indexed bin (0 to 4)
    
    if (ascending) {
      // Ascending (for Frequency & Monetary: higher is better)
      // Bin 0 (lowest values) -> score 1
      // Bin 4 (highest values) -> score 5
      scores[item.id] = bin + 1;
    } else {
      // Descending (for Recency: lower days is better)
      // Bin 0 (lowest values, e.g. most recent) -> score 5
      // Bin 4 (highest values, e.g. least recent) -> score 1
      scores[item.id] = 5 - bin;
    }
  });

  return scores;
}

/**
 * Build dynamic RFM Segmentation
 */
export function calculateRFM(records: CleanedSalesRecord[]): RFMRecord[] {
  if (records.length === 0) return [];

  // Get dynamic max date (avoiding spread operator to prevent call stack size exceeded on large datasets)
  let maxTime = 0;
  for (const r of records) {
    const t = r.datetime.getTime();
    if (t > maxTime) {
      maxTime = t;
    }
  }
  const maxDate = new Date(maxTime);

  // Step 1: Aggregate Recency, Frequency, and Monetary by customer_id
  const customerMap: Record<string, { latestDate: Date; transactions: Set<string>; totalSales: number }> = {};

  records.forEach(r => {
    if (!customerMap[r.customer_id]) {
      customerMap[r.customer_id] = {
        latestDate: r.datetime,
        transactions: new Set<string>(),
        totalSales: 0
      };
    }
    const c = customerMap[r.customer_id];
    if (r.datetime.getTime() > c.latestDate.getTime()) {
      c.latestDate = r.datetime;
    }
    c.transactions.add(r.transaction_id);
    c.totalSales += r.sales;
  });

  const customerList = Object.keys(customerMap).map(id => {
    const c = customerMap[id];
    // Recency: exact fractional days from the latest transaction in the dataset
    const recencyDays = (maxDate.getTime() - c.latestDate.getTime()) / (1000 * 60 * 60 * 24);
    return {
      id,
      recency: recencyDays,
      frequency: c.transactions.size,
      monetary: c.totalSales
    };
  });

  const n = customerList.length;
  if (n === 0) return [];

  // Step 2: Calculate Quintile Scores
  const recencyItems = customerList.map(c => ({ id: c.id, val: c.recency }));
  const frequencyItems = customerList.map(c => ({ id: c.id, val: c.frequency }));
  const monetaryItems = customerList.map(c => ({ id: c.id, val: c.monetary }));

  // For Recency, ascending=true because smaller values (fewer days ago) are better (get score 5).
  // Wait, in our calculateQuintiles function:
  // if ascending is false, lower days get score 5 (perfect!)
  const rScores = calculateQuintiles(recencyItems, false);
  const fScores = calculateQuintiles(frequencyItems, true);
  const mScores = calculateQuintiles(monetaryItems, true);

  // Step 3: Combine and Profile
  return customerList.map(c => {
    const rScore = rScores[c.id] || 1;
    const fScore = fScores[c.id] || 1;
    const mScore = mScores[c.id] || 1;
    const rfmSegment = `${rScore}${fScore}${mScore}`;

    // Apply industry-standard profiles
    let profile = "Mid-Tier / Need Attention";
    if (rfmSegment === "555") {
      profile = "Champions";
    } else if (rScore >= 4 && fScore >= 4) {
      profile = "Loyal Customers";
    } else if (rScore >= 4 && fScore <= 2) {
      profile = "Recent & Promising";
    } else if (rScore <= 2 && fScore >= 4) {
      profile = "At-Risk Loyalists";
    } else if (rfmSegment === "111") {
      profile = "Lost / One-Offs";
    }

    return {
      customer_id: c.id,
      recency: Number(c.recency.toFixed(4)),
      frequency: c.frequency,
      monetary: Number(c.monetary.toFixed(2)),
      rScore,
      fScore,
      mScore,
      rfmSegment,
      profile
    };
  });
}

/**
 * Summarize RFM Profiles
 */
export function getProfileSummary(rfmRecords: RFMRecord[]): ProfileSummary[] {
  const profiles = [
    { name: "Champions", color: "#15803d" }, // green-700
    { name: "Loyal Customers", color: "#1d4ed8" }, // blue-700
    { name: "Recent & Promising", color: "#a21caf" }, // magenta-700
    { name: "At-Risk Loyalists", color: "#b45309" }, // amber-700
    { name: "Lost / One-Offs", color: "#be123c" }, // rose-700
    { name: "Mid-Tier / Need Attention", color: "#4b5563" } // gray-600
  ];

  const total = rfmRecords.length;
  if (total === 0) return [];

  const counts: Record<string, { count: number; totalMonetary: number }> = {};
  profiles.forEach(p => counts[p.name] = { count: 0, totalMonetary: 0 });

  rfmRecords.forEach(r => {
    if (!counts[r.profile]) {
      counts[r.profile] = { count: 0, totalMonetary: 0 };
    }
    counts[r.profile].count++;
    counts[r.profile].totalMonetary += r.monetary;
  });

  return profiles.map(p => {
    const data = counts[p.name] || { count: 0, totalMonetary: 0 };
    return {
      profile: p.name,
      count: data.count,
      percentage: Number(((data.count / total) * 100).toFixed(1)),
      avgMonetary: data.count > 0 ? Number((data.totalMonetary / data.count).toFixed(2)) : 0,
      color: p.color
    };
  }).filter(p => p.count > 0 || p.profile === "Champions" || p.profile === "Loyal Customers"); // show primary profiles
}

/**
 * Compute Store Location shares
 */
export interface LocationShare {
  location: string;
  revenue: number;
  transactions: number;
  share: number;
}

export function getLocationShares(records: CleanedSalesRecord[], totalRevenue: number): LocationShare[] {
  const map: Record<string, { revenue: number; transactions: Set<string> }> = {};

  records.forEach(r => {
    if (!map[r.location]) {
      map[r.location] = { revenue: 0, transactions: new Set() };
    }
    map[r.location].revenue += r.sales;
    map[r.location].transactions.add(r.transaction_id);
  });

  return Object.keys(map).map(loc => {
    const data = map[loc];
    return {
      location: loc,
      revenue: Number(data.revenue.toFixed(2)),
      transactions: data.transactions.size,
      share: totalRevenue > 0 ? Number(((data.revenue / totalRevenue) * 100).toFixed(1)) : 0
    };
  }).sort((a, b) => b.revenue - a.revenue);
}

/**
 * Compute Categories mix
 */
export interface CategoryMix {
  category: string;
  revenue: number;
  quantity: number;
  share: number;
}

export function getCategoryMix(records: CleanedSalesRecord[], totalRevenue: number): CategoryMix[] {
  const map: Record<string, { revenue: number; quantity: number }> = {};

  records.forEach(r => {
    if (!map[r.category]) {
      map[r.category] = { revenue: 0, quantity: 0 };
    }
    map[r.category].revenue += r.sales;
    map[r.category].quantity += r.quantity;
  });

  return Object.keys(map).map(cat => {
    const data = map[cat];
    return {
      category: cat,
      revenue: Number(data.revenue.toFixed(2)),
      quantity: data.quantity,
      share: totalRevenue > 0 ? Number(((data.revenue / totalRevenue) * 100).toFixed(1)) : 0
    };
  }).sort((a, b) => b.revenue - a.revenue);
}

/**
 * Compute Top Products ranked
 */
export interface ProductRevenue {
  product: string;
  category: string;
  revenue: number;
  quantity: number;
}

export function getTopProducts(records: CleanedSalesRecord[], limit: number = 10): ProductRevenue[] {
  const map: Record<string, { category: string; revenue: number; quantity: number }> = {};

  records.forEach(r => {
    if (!map[r.product]) {
      map[r.product] = { category: r.category, revenue: 0, quantity: 0 };
    }
    map[r.product].revenue += r.sales;
    map[r.product].quantity += r.quantity;
  });

  return Object.keys(map).map(prod => {
    const data = map[prod];
    return {
      product: prod,
      category: data.category,
      revenue: Number(data.revenue.toFixed(2)),
      quantity: data.quantity
    };
  }).sort((a, b) => b.revenue - a.revenue).slice(0, limit);
}

/**
 * Compute hourly trend metrics
 */
export interface HourlyTrend {
  hour: number;
  hourLabel: string;
  revenue: number;
  transactions: number;
}

export function getHourlyTrends(records: CleanedSalesRecord[]): HourlyTrend[] {
  const map: Record<number, { revenue: number; transactions: Set<string> }> = {};

  records.forEach(r => {
    if (!map[r.hour]) {
      map[r.hour] = { revenue: 0, transactions: new Set() };
    }
    map[r.hour].revenue += r.sales;
    map[r.hour].transactions.add(r.transaction_id);
  });

  // Hours normally range from 0 to 23. Let's find hours represented.
  const hours = Object.keys(map).map(Number).sort((a, b) => a - b);
  return hours.map(h => {
    const data = map[h];
    const hourLabel = `${h % 12 === 0 ? 12 : h % 12} ${h >= 12 ? "PM" : "AM"}`;
    return {
      hour: h,
      hourLabel,
      revenue: Number(data.revenue.toFixed(2)),
      transactions: data.transactions.size
    };
  });
}

/**
 * Compute daily trend metrics if multi-day
 */
export interface DailyTrend {
  date: string;
  revenue: number;
  transactions: number;
}

export function getDailyTrends(records: CleanedSalesRecord[]): DailyTrend[] {
  const map: Record<string, { revenue: number; transactions: Set<string> }> = {};

  records.forEach(r => {
    if (!map[r.date]) {
      map[r.date] = { revenue: 0, transactions: new Set() };
    }
    map[r.date].revenue += r.sales;
    map[r.date].transactions.add(r.transaction_id);
  });

  const dates = Object.keys(map).sort();
  return dates.map(d => {
    const data = map[d];
    return {
      date: d,
      revenue: Number(data.revenue.toFixed(2)),
      transactions: data.transactions.size
    };
  });
}

/**
 * Data Quality Auditing Report
 */
export interface AuditReport {
  rowCount: number;
  colCount: number;
  missingValuesCount: number;
  trailingSpacesFound: boolean;
  trailingSpacesCount: number;
  dateRangeStart: string;
  dateRangeEnd: string;
  totalDays: number;
  uniqueMonths: string[];
  isSingleDay: boolean;
  supportsRFM: boolean;
  warnings: string[];
}

export function auditDataset(rawRecords: SalesRecord[]): AuditReport {
  const rowCount = rawRecords.length;
  // Estimate column count based on keys of the first record
  const colCount = rowCount > 0 ? Object.keys(rawRecords[0]).length : 0;

  let missingValuesCount = 0;
  let trailingSpacesCount = 0;
  const uniqueMonthsSet = new Set<string>();

  const dateTimes: number[] = [];

  rawRecords.forEach(r => {
    // Check for missing values in core fields
    if (!r.customer_id || r.sales === undefined || r.quantity === undefined || !r.date) {
      missingValuesCount++;
    }

    // Check product trailing spaces
    if (typeof r.product === "string" && r.product.endsWith(" ")) {
      trailingSpacesCount++;
    }

    // Parse date for month count
    if (r.date && typeof r.date === "string") {
      let mStr = "";
      if (r.date.includes("/")) {
        const parts = r.date.split("/");
        if (parts.length > 0) mStr = parts[0]; // month number
      } else if (r.date.includes("-")) {
        const parts = r.date.split("-");
        if (parts.length > 1) mStr = parts[1]; // month number
      }

      // Convert month number or name to full name
      const monthsMap: Record<string, string> = {
        "1": "January", "01": "January", "Jan": "January", "january": "January",
        "2": "February", "02": "February", "Feb": "February", "february": "February",
        "3": "March", "03": "March", "Mar": "March", "march": "March",
        "4": "April", "04": "April", "Apr": "April", "april": "April",
        "5": "May", "05": "May", "may": "May",
        "6": "June", "06": "June", "Jun": "June", "june": "June",
        "7": "July", "07": "July", "Jul": "July", "july": "July",
        "8": "August", "08": "August", "Aug": "August", "august": "August",
        "9": "September", "09": "September", "Sep": "September", "september": "September",
        "10": "October", "october": "October",
        "11": "November", "november": "November",
        "12": "December", "december": "December"
      };

      const monthName = monthsMap[mStr] || "Unknown";
      if (monthName !== "Unknown") {
        uniqueMonthsSet.add(monthName);
      } else {
        // Fallback: try default date parser month name
        try {
          const dateObj = new Date(r.date);
          const name = dateObj.toLocaleString("en-US", { month: "long" });
          if (name && name !== "Invalid Date") uniqueMonthsSet.add(name);
        } catch (e) {
          // ignore
        }
      }

      // Collect timestamps
      let timeStr = r.time || "00:00:00";
      let parsedDate = r.date;
      if (typeof r.date === "string" && r.date.includes("/")) {
        const parts = r.date.split("/");
        if (parts.length === 3) {
          parsedDate = `${parts[2]}-${parts[0].padStart(2, "0")}-${parts[1].padStart(2, "0")}`;
        }
      }
      try {
        const dObj = new Date(`${parsedDate}T${timeStr}`);
        if (!isNaN(dObj.getTime())) {
          dateTimes.push(dObj.getTime());
        } else {
          // try fallback parse
          const fallbackObj = new Date(parsedDate);
          if (!isNaN(fallbackObj.getTime())) {
            dateTimes.push(fallbackObj.getTime());
          }
        }
      } catch (e) {
        // ignore
      }
    }
  });

  const uniqueMonths = Array.from(uniqueMonthsSet);

  let dateRangeStart = "N/A";
  let dateRangeEnd = "N/A";
  let totalDays = 0;
  let isSingleDay = true;

  if (dateTimes.length > 0) {
    let minTime = Infinity;
    let maxTime = -Infinity;
    for (let i = 0; i < dateTimes.length; i++) {
      const t = dateTimes[i];
      if (t < minTime) minTime = t;
      if (t > maxTime) maxTime = t;
    }
    dateRangeStart = new Date(minTime).toLocaleString();
    dateRangeEnd = new Date(maxTime).toLocaleString();
    totalDays = Math.ceil((maxTime - minTime) / (1000 * 60 * 60 * 24));
    isSingleDay = totalDays <= 1;
  }

  const warnings: string[] = [];
  if (isSingleDay) {
    warnings.push("The dataset spans only a single day! Weekly/monthly customer loyalty cannot be measured.");
    warnings.push("Recency scoring will compute in exact seconds/minutes rather than standard calendar days.");
  } else if (totalDays < 30) {
    warnings.push("The dataset spans less than 30 days. Loyalty frequency thresholds may be heavily skewed.");
  }

  if (trailingSpacesCount > 0) {
    warnings.push(`Found ${trailingSpacesCount} product names with trailing whitespace. These were automatically stripped to prevent split groupings.`);
  }

  return {
    rowCount,
    colCount,
    missingValuesCount,
    trailingSpacesFound: trailingSpacesCount > 0,
    trailingSpacesCount,
    dateRangeStart,
    dateRangeEnd,
    totalDays: totalDays === 0 ? 1 : totalDays,
    uniqueMonths,
    isSingleDay,
    supportsRFM: totalDays >= 30,
    warnings
  };
}
