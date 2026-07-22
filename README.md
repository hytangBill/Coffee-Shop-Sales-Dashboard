# ☕ Coffee Shop RFM Marketing Dashboard

An AI-generated, interactive **RFM (Recency, Frequency, Monetary) analytics dashboard** for a 3-location coffee shop chain, built with Google AI Studio's "Make This an App" feature using natural-language prompt engineering — no manual front-end code was written by hand.

**🔗 Live app:** [coffeeshopdashboardbilltang.ai.studio](https://coffeeshopdashboardbilltang.ai.studio/)

---
(Test data: coffee_sales_dataset - Sales.csv)

## 📖 Overview

This project acts as a lead Data Strategist dashboard for a coffee shop chain operating three locations in New York — **Lower Manhattan, Hell's Kitchen, and Astoria**. It segments customers using RFM analysis and connects those segments to actionable sales, product, and store-level insights.

Built for the *Business Intelligence & AI* course, In-Class Assignment — Session 3: *The AI-Driven Marketing & RFM Dashboard*.

## ✨ Features

- **Multi-tab layout** — Overview, RFM Segments, Product Analytics, and Store Performance views
- **Clickable RFM donut chart** — selecting a segment (e.g. Champions) filters every other chart on the page via a shared filter state
- **Multi-directional cross-filtering** — clicking a store or a product also filters back into the RFM view, not just one direction
- **Composite metrics** — Average Order Value per RFM segment, and peak-hour activity crossed with customer segment
- **Dynamic, percentile-based RFM scoring** — thresholds recalculate automatically from whichever dataset is loaded, instead of hardcoded fixed values
- **Dark/light mode toggle** with a consistent warm, coffee-shop color palette across all views
- **Tooltips throughout**, explaining what each metric means in plain business language

## 🧠 RFM Methodology

Customers are scored 1–5 on each dimension using **quintiles calculated live from the active dataset**, rather than fixed thresholds — this keeps the logic valid whether the app is loaded with the small sample file or the full dataset:

| Metric | Definition | Scoring |
|---|---|---|
| **Recency (R)** | How recently a customer last purchased | Quintile of days since last transaction (most recent 20% = 5) |
| **Frequency (F)** | How often they purchase | Quintile of **distinct `transaction_id`** count per customer (not row count, to avoid inflating multi-item baskets) |
| **Monetary (M)** | How much they spend | Quintile of total revenue per customer |

Combined R-F-M scores map to four segments:

- **Champions** — High R, High F, High M
- **Loyalists** — Medium-High R, High F, Medium M
- **At-Risk** — Low R, High F
- **Lost / Hibernating** — Low R, Low F, Low M

## 📊 Data

- `coffee_sales_dataset - Sales.csv` — full transaction-level dataset (~149,000 rows)
- `Sample-coffee_sales_dataset - Sales.csv` — smaller sample used for prototyping/logic testing before scaling to the full dataset

Columns: `id, date, time, quantity, location, unit_price, category, product, detail, sales, month, day, year, weekday, hour, time_of_day, customer_id, transaction_id`

> Note: the dataset contains revenue (`sales`) but no cost/margin data, so all financial KPIs are reported as **revenue**, not profit.

## 🛠️ Tech Stack

- **Google AI Studio** — "Make This an App" (natural language → interactive web app)
- Built through iterative, conversational prompt engineering (data validation → RFM logic testing in text → UI generation → conversational refinement)
- Deployed via Google Cloud Run

## 📝 Business Assumptions

_Fill in with your final confirmed numbers before submitting:_

- **Analysis window:** [your confirmed date range]
- **Why percentile-based thresholds:** Coffee is a high-frequency, low-cost purchase, so relative (quintile) scoring adapts automatically to whatever time window is analyzed, rather than relying on an arbitrary fixed day-count cutoff.
- **KPI rationale:** AOV-per-segment and peak-hour-by-segment were included because they connect customer value directly to actionable decisions (e.g., timing loyalty promotions, prioritizing staffing/inventory by store).


## 👤 Author

Bill Tang — Management student, Business Intelligence & AI course

---

*Built as part of an in-class assignment exploring AI-assisted ("vibe coding") dashboard development.*
