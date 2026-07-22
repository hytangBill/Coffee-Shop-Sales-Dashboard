/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SalesRecord {
  id: string | number;
  date: string;
  time: string;
  customer_id: string;
  sales: number;
  quantity: number;
  location: string;
  category: string;
  product: string;
}

export interface CleanedSalesRecord extends SalesRecord {
  datetime: Date;
  hour: number;
  transaction_id: string;
}

export interface RFMRecord {
  customer_id: string;
  recency: number; // in fractional days
  frequency: number; // count of distinct transaction_ids
  monetary: number; // total spend
  rScore: number; // 1-5
  fScore: number; // 1-5
  mScore: number; // 1-5
  rfmSegment: string; // e.g. "555"
  profile: string; // "Champions", "Loyal Customers", etc.
}

export interface ProfileSummary {
  profile: string;
  count: number;
  percentage: number;
  avgMonetary: number;
  color: string;
}
