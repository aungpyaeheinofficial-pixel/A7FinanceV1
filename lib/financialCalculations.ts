/**
 * Strict Financial Calculation Layer
 * All calculations are performed client-side with precise arithmetic
 * NO AI is used for mathematical operations
 */

export interface FinancialData {
  revenue: number;
  expenses: number;
  month: string;
  [key: string]: any;
}

export interface CalculatedFinancials {
  net_profit: number;
  margin: string;
  growth: string;
  rawData: FinancialData[];
  monthlyData: {
    month: string;
    revenue: number;
    expenses: number;
    profit: number;
  }[];
  costBreakdown: {
    name: string;
    value: number;
    percentage: number;
  }[];
}

/**
 * Calculate financial metrics from raw data
 */
export function calculateFinancials(rawData: FinancialData[]): CalculatedFinancials {
  if (!rawData || rawData.length === 0) {
    return {
      net_profit: 0,
      margin: '0.00',
      growth: '0.00',
      rawData: [],
      monthlyData: [],
      costBreakdown: []
    };
  }

  // Calculate totals from all months
  const totalRevenue = rawData.reduce((sum, item) => sum + (Number(item.revenue) || 0), 0);
  const totalExpenses = rawData.reduce((sum, item) => sum + (Number(item.expenses) || 0), 0);
  const netProfit = totalRevenue - totalExpenses;
  
  // Calculate margin percentage
  const margin = totalRevenue > 0 
    ? ((netProfit / totalRevenue) * 100).toFixed(2)
    : '0.00';

  // Calculate growth (compare last month to previous month)
  let growth = '0.00';
  if (rawData.length >= 2) {
    const sortedData = [...rawData].sort((a, b) => {
      // Simple string comparison - assumes month format like "Jan", "Feb", etc.
      return a.month.localeCompare(b.month);
    });
    const lastMonth = Number(sortedData[sortedData.length - 1].revenue) || 0;
    const previousMonth = Number(sortedData[sortedData.length - 2].revenue) || 0;
    
    if (previousMonth > 0) {
      growth = (((lastMonth - previousMonth) / previousMonth) * 100).toFixed(2);
    }
  }

  // Prepare monthly data for charts
  const monthlyData = rawData.map(item => ({
    month: item.month || 'Unknown',
    revenue: Number(item.revenue) || 0,
    expenses: Number(item.expenses) || 0,
    profit: (Number(item.revenue) || 0) - (Number(item.expenses) || 0)
  }));

  // Extract cost breakdown from data
  // Look for expense categories in the data
  const costBreakdown: { name: string; value: number; percentage: number }[] = [];
  const expenseKeys = Object.keys(rawData[0] || {}).filter(
    key => key.toLowerCase().includes('cost') || 
           key.toLowerCase().includes('expense') ||
           key.toLowerCase().includes('spending')
  );

  if (expenseKeys.length > 0) {
    const totalExpenseValue = totalExpenses || 1; // Avoid division by zero
    expenseKeys.forEach(key => {
      const totalForCategory = rawData.reduce((sum, item) => sum + (Number(item[key]) || 0), 0);
      if (totalForCategory > 0) {
        costBreakdown.push({
          name: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
          value: totalForCategory,
          percentage: (totalForCategory / totalExpenseValue) * 100
        });
      }
    });
  } else {
    // Fallback: use total expenses as single category
    if (totalExpenses > 0) {
      costBreakdown.push({
        name: 'Total Expenses',
        value: totalExpenses,
        percentage: 100
      });
    }
  }

  return {
    net_profit: netProfit,
    margin,
    growth,
    rawData,
    monthlyData,
    costBreakdown
  };
}

/**
 * Generate a readable context string for AI
 */
export function generateFinancialContext(data: CalculatedFinancials): string {
  if (!data.rawData || data.rawData.length === 0) {
    return 'No financial data available.';
  }

  const latestMonth = data.monthlyData[data.monthlyData.length - 1];
  const context = `
Data Context:
- Total Revenue: ${data.rawData.reduce((sum, item) => sum + (Number(item.revenue) || 0), 0).toLocaleString()} MMK
- Total Expenses: ${data.rawData.reduce((sum, item) => sum + (Number(item.expenses) || 0), 0).toLocaleString()} MMK
- Net Profit: ${data.net_profit.toLocaleString()} MMK
- Profit Margin: ${data.margin}%
- Revenue Growth: ${data.growth}%
${latestMonth ? `- Latest Month (${latestMonth.month}): Revenue ${latestMonth.revenue.toLocaleString()} MMK, Expenses ${latestMonth.expenses.toLocaleString()} MMK` : ''}
${data.costBreakdown.length > 0 ? `- Cost Breakdown: ${data.costBreakdown.map(c => `${c.name} (${c.percentage.toFixed(1)}%)`).join(', ')}` : ''}
`.trim();

  return context;
}

