# Sample Financial Data Files

This directory contains sample financial data files for testing the Analytics Dashboard.

## Files Available

### 1. `sample_financial_data.csv`
Basic format with:
- Month
- Revenue
- Expenses
- Cost_Operations
- Cost_Marketing
- Cost_Staff

### 2. `sample_financial_data_detailed.csv`
Detailed format with:
- Month
- Revenue
- Expenses
- Operating_Costs
- Marketing
- Staff_Salaries
- Rent
- Utilities
- Other

## Usage in Analytics Dashboard

1. Navigate to the Analytics section in the sidebar
2. Click "Import Data" or drag & drop the CSV file
3. The dashboard will automatically:
   - Parse the data
   - Calculate metrics (Profit, Margin, Growth)
   - Display charts (Revenue vs Expenses, Cost Breakdown)
   - Enable AI chat for insights

## Data Format Requirements

The CSV/Excel file should have:
- **Required columns:**
  - `Month` or `month` (text: Jan, January, etc.)
  - `Revenue` or `revenue` (number in MMK)
  - `Expenses` or `expenses` (number in MMK)

- **Optional columns:**
  - Any column containing "cost", "expense", or "spending" will be included in the cost breakdown pie chart

## Sample Data Overview

The sample data shows:
- **12 months** of financial data (January to December)
- **Revenue growth:** Starting at 15M MMK, growing to 45M MMK
- **Expense breakdown:** Operations, Marketing, Staff, Rent, Utilities
- **Profit margins:** Improving over time

All amounts are in Myanmar Kyat (MMK).

## Creating Your Own Excel File

To create an Excel file:

1. Open Excel or Google Sheets
2. Create columns: Month, Revenue, Expenses (and optional cost categories)
3. Enter your data
4. Save as `.xlsx` or `.csv`
5. Upload to the Analytics Dashboard

## Example Excel Structure

| Month | Revenue | Expenses | Marketing | Operations | Staff |
|-------|---------|----------|-----------|------------|-------|
| January | 15000000 | 10000000 | 2000000 | 6000000 | 2000000 |
| February | 18000000 | 11000000 | 2500000 | 6500000 | 2000000 |

