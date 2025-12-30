/**
 * Comprehensive Financial Metrics Calculation
 * Extends basic calculations with advanced ratios and metrics
 */

import { FinancialData } from '../financialCalculations';

export interface CalculatedMetrics {
  // Basic metrics
  revenue: number;
  expenses: number;
  netProfit: number;
  grossProfit: number;
  netProfitMargin: number;
  grossProfitMargin: number;
  
  // Growth metrics
  revenueGrowth: number;
  expenseGrowth: number;
  profitGrowth: number;
  
  // Liquidity ratios
  currentRatio: number;
  quickRatio: number;
  
  // Profitability ratios
  roe: number; // Return on Equity
  roa: number; // Return on Assets
  roi: number; // Return on Investment
  
  // Leverage ratios
  debtToEquity: number;
  debtToAssets: number;
  
  // Efficiency ratios
  assetTurnover: number;
  inventoryTurnover: number;
}

export function calculateAdvancedMetrics(
  rawData: FinancialData[],
  additionalData?: {
    currentAssets?: number;
    currentLiabilities?: number;
    totalAssets?: number;
    totalEquity?: number;
    totalDebt?: number;
    inventory?: number;
    cogs?: number;
  }
): CalculatedMetrics {
  if (!rawData || rawData.length === 0) {
    return getDefaultMetrics();
  }

  // Calculate basic totals
  const totalRevenue = rawData.reduce((sum, item) => sum + (Number(item.revenue) || 0), 0);
  const totalExpenses = rawData.reduce((sum, item) => sum + (Number(item.expenses) || 0), 0);
  const netProfit = totalRevenue - totalExpenses;
  
  // Calculate COGS if available (sum of cost categories, or estimate from expenses)
  const cogs = additionalData?.cogs || totalExpenses * 0.6; // Estimate 60% of expenses as COGS
  const grossProfit = totalRevenue - cogs;
  
  // Calculate margins
  const netProfitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
  const grossProfitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;
  
  // Calculate growth rates
  const sortedData = [...rawData].sort((a, b) => a.month.localeCompare(b.month));
  const revenueGrowth = calculateGrowthRate(sortedData, 'revenue');
  const expenseGrowth = calculateGrowthRate(sortedData, 'expenses');
  const profitGrowth = calculateProfitGrowth(sortedData);
  
  // Liquidity ratios (use provided data or estimate)
  const currentAssets = additionalData?.currentAssets || totalRevenue * 0.3; // Estimate 30% of revenue
  const currentLiabilities = additionalData?.currentLiabilities || totalExpenses * 0.2; // Estimate 20% of expenses
  const currentRatio = currentLiabilities > 0 ? currentAssets / currentLiabilities : 0;
  const quickRatio = currentLiabilities > 0 ? (currentAssets - (additionalData?.inventory || 0)) / currentLiabilities : 0;
  
  // Profitability ratios
  const totalAssets = additionalData?.totalAssets || totalRevenue * 0.8; // Estimate
  const totalEquity = additionalData?.totalEquity || totalAssets * 0.5; // Estimate 50% equity
  const roe = totalEquity > 0 ? (netProfit / totalEquity) * 100 : 0;
  const roa = totalAssets > 0 ? (netProfit / totalAssets) * 100 : 0;
  const roi = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0; // Simplified ROI
  
  // Leverage ratios
  const totalDebt = additionalData?.totalDebt || (totalAssets - totalEquity);
  const debtToEquity = totalEquity > 0 ? totalDebt / totalEquity : 0;
  const debtToAssets = totalAssets > 0 ? totalDebt / totalAssets : 0;
  
  // Efficiency ratios
  const assetTurnover = totalAssets > 0 ? totalRevenue / totalAssets : 0;
  const inventory = additionalData?.inventory || 0;
  const inventoryTurnover = inventory > 0 && cogs > 0 ? cogs / inventory : 0;

  return {
    revenue: totalRevenue,
    expenses: totalExpenses,
    netProfit,
    grossProfit,
    netProfitMargin,
    grossProfitMargin,
    revenueGrowth,
    expenseGrowth,
    profitGrowth,
    currentRatio,
    quickRatio,
    roe,
    roa,
    roi,
    debtToEquity,
    debtToAssets,
    assetTurnover,
    inventoryTurnover
  };
}

function calculateGrowthRate(data: FinancialData[], field: keyof FinancialData): number {
  if (data.length < 2) return 0;
  
  const recent = Number(data[data.length - 1][field]) || 0;
  const previous = Number(data[data.length - 2][field]) || 0;
  
  if (previous === 0) return 0;
  return ((recent - previous) / previous) * 100;
}

function calculateProfitGrowth(data: FinancialData[]): number {
  if (data.length < 2) return 0;
  
  const recent = (Number(data[data.length - 1].revenue) || 0) - (Number(data[data.length - 1].expenses) || 0);
  const previous = (Number(data[data.length - 2].revenue) || 0) - (Number(data[data.length - 2].expenses) || 0);
  
  if (previous === 0) return 0;
  return ((recent - previous) / Math.abs(previous)) * 100;
}

function getDefaultMetrics(): CalculatedMetrics {
  return {
    revenue: 0,
    expenses: 0,
    netProfit: 0,
    grossProfit: 0,
    netProfitMargin: 0,
    grossProfitMargin: 0,
    revenueGrowth: 0,
    expenseGrowth: 0,
    profitGrowth: 0,
    currentRatio: 0,
    quickRatio: 0,
    roe: 0,
    roa: 0,
    roi: 0,
    debtToEquity: 0,
    debtToAssets: 0,
    assetTurnover: 0,
    inventoryTurnover: 0
  };
}


