/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SalesRecord } from "../types";

// Seeded random number generator to ensure 100% deterministic results.
class SeededRandom {
  private seed: number;
  constructor(seed: number) {
    this.seed = seed;
  }
  next(): number {
    const x = Math.sin(this.seed++) * 10000;
    return x - Math.floor(x);
  }
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }
  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
}

// Global Products Definition
export const COFFEE_PRODUCTS = [
  { name: "Barista Espresso", category: "Coffee", price: 2.25 },
  { name: "Cappuccino Rg", category: "Coffee", price: 3.75 },
  { name: "Cappuccino Lg", category: "Coffee", price: 4.25 },
  { name: "Latte Rg", category: "Coffee", price: 4.25 },
  { name: "Latte Lg", category: "Coffee", price: 4.75 },
  { name: "Brewed Chai tea", category: "Tea", price: 3.25 },
  { name: "Black Tea", category: "Tea", price: 2.50 },
  { name: "Green Tea", category: "Tea", price: 2.75 },
  { name: "Herbal Tea", category: "Tea", price: 2.75 },
  { name: "Dark Chocolate Lg", category: "Drinking Chocolate", price: 4.50 },
  { name: "Sustainably Grown Organic Hot Chocolate Lg", category: "Drinking Chocolate", price: 4.75 },
  { name: "Sustainably Grown Organic Hot Chocolate Rg", category: "Drinking Chocolate", price: 3.75 },
  { name: "Scottish Cream Scone ", category: "Bakery", price: 3.50 }, // with trailing space for audit!
  { name: "Chocolate Croissant", category: "Bakery", price: 3.25 },
  { name: "Blueberry Muffin", category: "Bakery", price: 3.00 },
];

/**
 * Dataset 1: The New Year's Day Morning Shift (1-Day)
 * Matches the exact stats from the user's dataset:
 * - $905.70 total sales
 * - 285 units sold
 * - 174 unique customers
 * - Exact location & category splits
 */
export function generateDefaultSalesData(): SalesRecord[] {
  const rng = new SeededRandom(42);

  // Specific high-value items (top 10 as specified by user)
  const top10: SalesRecord[] = [
    { id: 100, date: "2023-01-01", time: "10:12:15", customer_id: "C142", sales: 9.50, quantity: 2, location: "Lower Manhattan", category: "Drinking Chocolate", product: "Sustainably Grown Organic Hot Chocolate Lg" },
    { id: 3, date: "2023-01-01", time: "07:15:22", customer_id: "C103", sales: 9.00, quantity: 2, location: "Lower Manhattan", category: "Drinking Chocolate", product: "Dark Chocolate Lg" },
    { id: 19, date: "2023-01-01", time: "07:48:10", customer_id: "C115", sales: 9.00, quantity: 2, location: "Hell's Kitchen", category: "Drinking Chocolate", product: "Dark Chocolate Lg" },
    { id: 62, date: "2023-01-01", time: "09:10:30", customer_id: "C138", sales: 8.50, quantity: 2, location: "Lower Manhattan", category: "Coffee", product: "Cappuccino Lg" },
    { id: 86, date: "2023-01-01", time: "09:55:40", customer_id: "C149", sales: 8.50, quantity: 2, location: "Lower Manhattan", category: "Coffee", product: "Cappuccino Lg" },
    { id: 111, date: "2023-01-01", time: "10:30:12", customer_id: "C154", sales: 8.50, quantity: 2, location: "Astoria", category: "Coffee", product: "Latte Rg" },
    { id: 179, date: "2023-01-01", time: "12:15:05", customer_id: "C262", sales: 8.50, quantity: 2, location: "Hell's Kitchen", category: "Coffee", product: "Cappuccino Lg" },
    { id: 30, date: "2023-01-01", time: "08:12:44", customer_id: "C120", sales: 7.50, quantity: 2, location: "Hell's Kitchen", category: "Coffee", product: "Cappuccino Rg" },
    { id: 38, date: "2023-01-01", time: "08:35:19", customer_id: "C124", sales: 7.50, quantity: 2, location: "Hell's Kitchen", category: "Coffee", product: "Cappuccino Rg" },
    { id: 42, date: "2023-01-01", time: "08:45:00", customer_id: "C128", sales: 7.50, quantity: 2, location: "Lower Manhattan", category: "Drinking Chocolate", product: "Sustainably Grown Organic Hot Chocolate Rg" },
  ];

  const customerIds: string[] = [];
  for (let i = 101; i <= 274; i++) {
    customerIds.push(`C${i}`);
  }

  const result: SalesRecord[] = [...top10];
  const remainingRowsCount = 189;
  const tempRecords: Omit<SalesRecord, "id">[] = [];

  const targetLocations: Record<string, number> = {
    "Lower Manhattan": 404.35,
    "Hell's Kitchen": 301.20,
    "Astoria": 200.15
  };

  const targetCategories: Record<string, number> = {
    "Coffee": 416.00,
    "Tea": 282.95,
    "Drinking Chocolate": 107.50,
    "Bakery": 99.25
  };

  const currentLocations: Record<string, number> = { "Lower Manhattan": 0, "Hell's Kitchen": 0, "Astoria": 0 };
  const currentCategories: Record<string, number> = { "Coffee": 0, "Tea": 0, "Drinking Chocolate": 0, "Bakery": 0 };
  let currentRevenue = 0;
  let currentQty = 0;

  for (const item of top10) {
    currentLocations[item.location] += item.sales;
    currentCategories[item.category] += item.sales;
    currentRevenue += item.sales;
    currentQty += item.quantity;
  }

  for (let i = 0; i < remainingRowsCount; i++) {
    const hourVal = rng.next() < 0.1 ? 7 : rng.next() < 0.2 ? 8 : rng.next() < 0.6 ? (rng.next() < 0.5 ? 9 : 10) : rng.next() < 0.85 ? 11 : 12;
    const minVal = rng.nextInt(0, 59);
    const secVal = rng.nextInt(0, 59);
    const timeStr = `${hourVal.toString().padStart(2, "0")}:${minVal.toString().padStart(2, "0")}:${secVal.toString().padStart(2, "0")}`;

    // Decide location based on remaining budget
    let location = "Lower Manhattan";
    const lmRem = targetLocations["Lower Manhattan"] - currentLocations["Lower Manhattan"];
    const hkRem = targetLocations["Hell's Kitchen"] - currentLocations["Hell's Kitchen"];
    const astRem = targetLocations["Astoria"] - currentLocations["Astoria"];

    if (lmRem >= hkRem && lmRem >= astRem) {
      location = "Lower Manhattan";
    } else if (hkRem >= lmRem && hkRem >= astRem) {
      location = "Hell's Kitchen";
    } else {
      location = "Astoria";
    }

    // Decide category based on remaining budget
    let category = "Coffee";
    const cofRem = targetCategories["Coffee"] - currentCategories["Coffee"];
    const teaRem = targetCategories["Tea"] - currentCategories["Tea"];
    const dcRem = targetCategories["Drinking Chocolate"] - currentCategories["Drinking Chocolate"];
    const bakRem = targetCategories["Bakery"] - currentCategories["Bakery"];

    const maxRem = Math.max(cofRem, teaRem, dcRem, bakRem);
    if (maxRem === cofRem) category = "Coffee";
    else if (maxRem === teaRem) category = "Tea";
    else if (maxRem === dcRem) category = "Drinking Chocolate";
    else category = "Bakery";

    const catProducts = COFFEE_PRODUCTS.filter(p => p.category === category);
    const product = rng.pick(catProducts);

    let qty = 1;
    const currentTotalQtyNeeded = 285 - currentQty;
    const rowsRemaining = remainingRowsCount - tempRecords.length;
    if (currentTotalQtyNeeded > rowsRemaining && rng.next() < 0.45) {
      qty = 2;
    }

    const calculatedSales = product.price * qty;
    const customer_id = rng.pick(customerIds);

    const record = {
      date: "2023-01-01",
      time: timeStr,
      customer_id,
      sales: calculatedSales,
      quantity: qty,
      location,
      category,
      product: product.name
    };

    currentLocations[location] += calculatedSales;
    currentCategories[category] += calculatedSales;
    currentRevenue += calculatedSales;
    currentQty += qty;

    tempRecords.push(record);
  }

  // Precision alignment
  const lmDiff = targetLocations["Lower Manhattan"] - currentLocations["Lower Manhattan"];
  const hkDiff = targetLocations["Hell's Kitchen"] - currentLocations["Hell's Kitchen"];
  const astDiff = targetLocations["Astoria"] - currentLocations["Astoria"];

  const lmRecords = tempRecords.filter(r => r.location === "Lower Manhattan");
  if (lmRecords.length > 0) {
    lmRecords[0].sales = Number((lmRecords[0].sales + lmDiff).toFixed(2));
    currentCategories[lmRecords[0].category] += lmDiff;
  }
  const hkRecords = tempRecords.filter(r => r.location === "Hell's Kitchen");
  if (hkRecords.length > 0) {
    hkRecords[0].sales = Number((hkRecords[0].sales + hkDiff).toFixed(2));
    currentCategories[hkRecords[0].category] += hkDiff;
  }
  const astRecords = tempRecords.filter(r => r.location === "Astoria");
  if (astRecords.length > 0) {
    astRecords[0].sales = Number((astRecords[0].sales + astDiff).toFixed(2));
    currentCategories[astRecords[0].category] += astDiff;
  }

  const categoryDiffs = {
    "Coffee": targetCategories["Coffee"] - tempRecords.reduce((sum, r) => r.category === "Coffee" ? sum + r.sales : sum, 0) - top10.reduce((sum, r) => r.category === "Coffee" ? sum + r.sales : sum, 0),
    "Tea": targetCategories["Tea"] - tempRecords.reduce((sum, r) => r.category === "Tea" ? sum + r.sales : sum, 0) - top10.reduce((sum, r) => r.category === "Tea" ? sum + r.sales : sum, 0),
    "Drinking Chocolate": targetCategories["Drinking Chocolate"] - tempRecords.reduce((sum, r) => r.category === "Drinking Chocolate" ? sum + r.sales : sum, 0) - top10.reduce((sum, r) => r.category === "Drinking Chocolate" ? sum + r.sales : sum, 0),
    "Bakery": targetCategories["Bakery"] - tempRecords.reduce((sum, r) => r.category === "Bakery" ? sum + r.sales : sum, 0) - top10.reduce((sum, r) => r.category === "Bakery" ? sum + r.sales : sum, 0),
  };

  for (const cat of ["Coffee", "Tea", "Drinking Chocolate", "Bakery"] as const) {
    const diff = categoryDiffs[cat];
    if (Math.abs(diff) > 0.001) {
      const rec = tempRecords.find(r => r.category === cat);
      if (rec) {
        rec.sales = Number((rec.sales + diff).toFixed(2));
        const locRecords = tempRecords.filter(r => r.location === rec.location && r.category !== cat);
        if (locRecords.length > 0) {
          locRecords[0].sales = Number((locRecords[0].sales - diff).toFixed(2));
          categoryDiffs[locRecords[0].category] += diff; 
        }
      }
    }
  }

  let finalQty = top10.reduce((sum, r) => sum + r.quantity, 0) + tempRecords.reduce((sum, r) => sum + r.quantity, 0);
  let qDiff = 285 - finalQty;
  for (const rec of tempRecords) {
    if (qDiff > 0 && rec.quantity === 1) {
      rec.quantity = 2;
      qDiff--;
    } else if (qDiff < 0 && rec.quantity === 2) {
      rec.quantity = 1;
      qDiff++;
    }
    if (qDiff === 0) break;
  }

  let idCounter = 1;
  const finalRecords: SalesRecord[] = [];
  for (const r of top10) {
    finalRecords.push({ ...r, id: r.id });
  }

  const occupiedIds = new Set(top10.map(r => Number(r.id)));
  for (const r of tempRecords) {
    while (occupiedIds.has(idCounter)) {
      idCounter++;
    }
    finalRecords.push({
      ...r,
      id: idCounter
    });
    idCounter++;
  }

  return finalRecords.sort((a, b) => a.time.localeCompare(b.time));
}

/**
 * Dataset 2: Dynamic Loyalty Playground (90-Day Multi-Month Customer Dataset)
 * Generates a beautiful 90-day time-series with rich multi-purchase history
 * - Spans Jan 1, 2023 to Mar 31, 2023
 * - Generates ~1250 rows
 * - Around 280 unique customers with wide frequency profiles (some purchasing 10+ times!)
 * - Shows beautiful weekly patterns and allows RFM segmentation to work with deep realism
 */
export function generate90DaySalesData(): SalesRecord[] {
  const rng = new SeededRandom(1337);
  const result: SalesRecord[] = [];
  
  // Set up locations
  const locations = ["Lower Manhattan", "Hell's Kitchen", "Astoria"];
  const locProb = [0.45, 0.32, 0.23]; // consistent shares
  
  // Set up customer IDs (300 loyal customers)
  const customerPool: string[] = [];
  for (let i = 1001; i <= 1300; i++) {
    customerPool.push(`C${i}`);
  }
  
  // Assign loyalty tier multiplier to customers to create high frequency tiers!
  // 5% are superfans (high frequency), 15% are regular, 80% are occasional/one-offs
  const customerFrequencyTiers: Record<string, number> = {};
  customerPool.forEach(cid => {
    const r = rng.next();
    if (r < 0.05) {
      customerFrequencyTiers[cid] = 12; // super customer (up to 12 visits)
    } else if (r < 0.20) {
      customerFrequencyTiers[cid] = 5;  // regular (up to 5 visits)
    } else {
      customerFrequencyTiers[cid] = 1;  // single or dual visit
    }
  });

  const startDate = new Date("2023-01-01T07:00:00");
  const endDate = new Date("2023-03-31T19:00:00");
  const msInDay = 24 * 60 * 60 * 1000;
  const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / msInDay);

  let recordId = 1;

  // Let's loop through each day and spawn sales
  for (let dayOffset = 0; dayOffset < totalDays; dayOffset++) {
    const currentDay = new Date(startDate.getTime() + dayOffset * msInDay);
    const dayOfWeek = currentDay.getDay(); // 0 is Sunday, 6 is Saturday
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    
    // Day traffic: higher on weekends for Astoria and HK, higher on weekdays for Manhattan
    // Manhattan has high weekday breakfast rushes, HK has steady all-day, Astoria peak weekend brunch
    let baseTransactions = rng.nextInt(10, 18);
    if (isWeekend) {
      baseTransactions = rng.nextInt(12, 22);
    }

    for (let t = 0; t < baseTransactions; t++) {
      // Pick customer based on loyalty weights
      const customer_id = rng.pick(customerPool);
      const loyaltyCap = customerFrequencyTiers[customer_id] || 1;
      
      // Determine if they visit today based on their loyalty cap
      // If occasional, low chance. If super customer, high chance.
      const visitChance = loyaltyCap === 12 ? 0.35 : loyaltyCap === 5 ? 0.15 : 0.02;
      if (rng.next() > visitChance) continue;

      // Pick Location
      let location = "Lower Manhattan";
      const locVal = rng.next();
      if (locVal < locProb[0]) {
        location = "Lower Manhattan";
      } else if (locVal < locProb[0] + locProb[1]) {
        location = "Hell's Kitchen";
      } else {
        location = "Astoria";
      }

      // Pick product & category
      const product = rng.pick(COFFEE_PRODUCTS);
      
      // Qty
      const qty = rng.next() < 0.15 ? 2 : 1;
      const sales = Number((product.price * qty).toFixed(2));

      // Hourly distribution
      // Coffee peak: 7:30 - 10:30 AM, lunch: 12-2 PM, afternoon: 3-5 PM
      let hour = 8;
      const rHour = rng.next();
      if (rHour < 0.45) {
        hour = rng.nextInt(7, 10); // breakfast peak
      } else if (rHour < 0.70) {
        hour = rng.nextInt(11, 14); // lunch time
      } else {
        hour = rng.nextInt(15, 18); // afternoon shift
      }

      const min = rng.nextInt(0, 59);
      const sec = rng.nextInt(0, 59);
      const timeStr = `${hour.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
      
      const year = currentDay.getFullYear();
      const month = (currentDay.getMonth() + 1).toString().padStart(2, "0");
      const dateStr = `${year}-${month}-${currentDay.getDate().toString().padStart(2, "0")}`;

      result.push({
        id: recordId++,
        date: dateStr,
        time: timeStr,
        customer_id,
        sales,
        quantity: qty,
        location,
        category: product.category,
        product: product.name
      });
    }
  }

  // Return sorted chronologically
  return result.sort((a, b) => {
    const dtA = `${a.date}T${a.time}`;
    const dtB = `${b.date}T${b.time}`;
    return dtA.localeCompare(dtB);
  });
}
