/**
 * AI Insights Engine for Financial Analytics
 * Generates actionable insights based on financial metrics in both English and Myanmar (Burmese)
 */

import { FinancialData } from '../financialCalculations';
import { CalculatedMetrics, calculateAdvancedMetrics } from '../calculations/financialMetrics';

export interface AIInsight {
  type: 'warning' | 'opportunity' | 'alert' | 'trend';
  title: string;
  titleMM: string;
  description: string;
  descriptionMM: string;
  impact: 'high' | 'medium' | 'low';
  recommendation: string;
  recommendationMM: string;
  metrics: any;
}

export class AIInsightsEngine {
  /**
   * Analyze financial data and generate actionable insights
   */
  static generateInsights(
    currentPeriod: CalculatedMetrics,
    previousPeriod: CalculatedMetrics,
    historicalData: FinancialData[]
  ): AIInsight[] {
    const insights: AIInsight[] = [];
    
    // 1. Profit Margin Analysis
    if (currentPeriod.netProfitMargin < 10) {
      insights.push({
        type: 'warning',
        title: 'Low Profit Margin Detected',
        titleMM: 'အမြတ်အစွန်း နည်းနေပါသည်',
        description: `Your net profit margin is ${currentPeriod.netProfitMargin.toFixed(2)}%, below industry standard of 15%`,
        descriptionMM: `သင့် net profit margin သည် ${currentPeriod.netProfitMargin.toFixed(2)}% ဖြစ်ပြီး စက်မှုလုပ်ငန်း စံချိန် 15% အောက်တွင် ရှိနေပါသည်`,
        impact: 'high',
        recommendation: 'Consider reducing COGS or increasing prices. Review supplier contracts and operational efficiency.',
        recommendationMM: 'ကုန်ကျစရိတ်လျော့ချရန် သို့မဟုတ် စျေးနှုန်းမြှင့်တင်ရန် စဉ်းစားပါ။ Supplier စာချုပ်များနှင့် လည်ပတ်မှု ထိရောက်မှုကို ပြန်လည်သုံးသပ်ပါ။',
        metrics: {
          current: currentPeriod.netProfitMargin,
          benchmark: 15,
          gap: 15 - currentPeriod.netProfitMargin
        }
      });
    }
    
    // 2. Cash Flow Warning
    if (currentPeriod.currentRatio < 1.2) {
      insights.push({
        type: 'alert',
        title: 'Liquidity Risk Alert',
        titleMM: 'ငွေသားစီးဆင်းမှု အန္တရာယ်',
        description: `Current ratio of ${currentPeriod.currentRatio.toFixed(2)}x indicates potential cash flow issues`,
        descriptionMM: `လက်ရှိ ratio ${currentPeriod.currentRatio.toFixed(2)}x သည် ငွေသားစီးဆင်းမှု ပြဿနာ ဖြစ်နိုင်ကြောင်း ညွှန်ပြနေပါသည်`,
        impact: 'high',
        recommendation: 'Urgent: Improve collections, delay non-critical payments, consider short-term financing',
        recommendationMM: 'အရေးကြီး: ပေးချေမှုများ မြန်မြန်စုဆောင်းပါ၊ မလိုအပ်သော ပေးချေမှုများ ရွှေ့ဆိုင်းပါ၊ ကာလတို ငွေကြေးအထောက်အပံ့ စဉ်းစားပါ',
        metrics: {
          current: currentPeriod.currentRatio,
          healthy: 1.5,
          critical: 1.0
        }
      });
    }
    
    // 3. Growth Opportunity
    const revenueGrowth = currentPeriod.revenueGrowth;
    if (revenueGrowth > 20) {
      insights.push({
        type: 'opportunity',
        title: 'Strong Growth Trajectory',
        titleMM: 'အားကောင်းသော တိုးတက်မှု လမ်းကြောင်း',
        description: `Revenue growing at ${revenueGrowth.toFixed(1)}% - consider expansion opportunities`,
        descriptionMM: `ဝင်ငွေ ${revenueGrowth.toFixed(1)}% နှုန်းဖြင့် တိုးတက်နေပါသည် - ချဲ့ထွင်ရေး အခွင့်အလမ်းများ စဉ်းစားပါ`,
        impact: 'medium',
        recommendation: 'Explore new markets, increase inventory, hire additional staff to support growth',
        recommendationMM: 'စျေးကွက်အသစ်များ ရှာဖွေပါ၊ ကုန်ပစ္စည်းစာရင်း တိုးမြှင့်ပါ၊ ဝန်ထမ်းအသစ်များ ခန့်အပ်ပါ',
        metrics: {
          growthRate: revenueGrowth,
          momentum: 'accelerating'
        }
      });
    }
    
    // 4. Cost Spike Detection
    const expenseGrowth = currentPeriod.expenseGrowth;
    if (expenseGrowth > revenueGrowth + 10) {
      insights.push({
        type: 'warning',
        title: 'Costs Growing Faster Than Revenue',
        titleMM: 'ကုန်ကျစရိတ် ဝင်ငွေထက် မြန်စွာ တိုးနေ',
        description: `Expenses growing at ${expenseGrowth.toFixed(1)}% vs revenue at ${revenueGrowth.toFixed(1)}%`,
        descriptionMM: `ကုန်ကျစရိတ် ${expenseGrowth.toFixed(1)}% နှုန်းဖြင့် တိုးနေပြီး ဝင်ငွေက ${revenueGrowth.toFixed(1)}% သာ ရှိပါသည်`,
        impact: 'high',
        recommendation: 'Immediate cost audit required. Focus on variable costs and negotiate better terms with suppliers',
        recommendationMM: 'ချက်ခြင်း ကုန်ကျစရိတ် စာရင်းစစ်ရန် လိုအပ်ပါသည်။ ပြောင်းလဲနိုင်သော ကုန်ကျစရိတ်များကို အာရုံစိုက်ပြီး supplier များနှင့် ပိုကောင်းသော စည်းကမ်းချက်များ ညှိနှိုင်းပါ',
        metrics: {
          expenseGrowth,
          revenueGrowth,
          gap: expenseGrowth - revenueGrowth
        }
      });
    }
    
    // 5. Seasonal Pattern Detection
    const seasonality = this.detectSeasonality(historicalData);
    if (seasonality.hasPattern) {
      insights.push({
        type: 'trend',
        title: 'Seasonal Pattern Detected',
        titleMM: 'ရာသီအလိုက် ပုံစံ တွေ့ရှိ',
        description: `Peak months: ${seasonality.peakMonths.join(', ')}. Plan inventory and staffing accordingly`,
        descriptionMM: `အမြင့်ဆုံး လများ: ${seasonality.peakMonths.join(', ')}။ ကုန်ပစ္စည်းနှင့် ဝန်ထမ်းများကို အလိုက်သင့် စီစဉ်ပါ`,
        impact: 'medium',
        recommendation: 'Build inventory 2 months before peak season. Consider seasonal promotions during slow periods',
        recommendationMM: 'အမြင့်ဆုံး ရာသီ မတိုင်မီ ၂ လက ကုန်ပစ္စည်း စုဆောင်းပါ။ နှေးကွေးသော ကာလများတွင် ရာသီအလိုက် ပရိုမိုးရှင်းများ စဉ်းစားပါ',
        metrics: seasonality
      });
    }
    
    // 6. ROE vs Industry Benchmark
    if (currentPeriod.roe < 15 && currentPeriod.roe > 0) {
      insights.push({
        type: 'opportunity',
        title: 'Below Industry ROE',
        titleMM: 'စက်မှုလုပ်ငန်း ROE အောက်တွင်',
        description: `Your ROE is ${currentPeriod.roe.toFixed(2)}%, industry average is 18-20%`,
        descriptionMM: `သင့် ROE သည် ${currentPeriod.roe.toFixed(2)}% ဖြစ်ပြီး စက်မှုလုပ်ငန်း ပျမ်းမျှ 18-20% ရှိပါသည်`,
        impact: 'medium',
        recommendation: 'Improve profitability or reduce equity to increase returns',
        recommendationMM: 'အမြတ်အစွန်း မြှင့်တင်ပါ သို့မဟုတ် equity လျော့ချ၍ returns တိုးပါ',
        metrics: {
          current: currentPeriod.roe,
          benchmark: 18,
          potential: 18 - currentPeriod.roe
        }
      });
    }
    
    // 7. Debt Management
    if (currentPeriod.debtToEquity > 2.0) {
      insights.push({
        type: 'alert',
        title: 'High Leverage Risk',
        titleMM: 'မြင့်မားသော အကြွေးဝန် အန္တရာယ်',
        description: `Debt-to-equity ratio of ${currentPeriod.debtToEquity.toFixed(2)}x is above safe threshold`,
        descriptionMM: `Debt-to-equity ratio ${currentPeriod.debtToEquity.toFixed(2)}x သည် ဘေးကင်းသော အဆင့် ကျော်လွန်နေပါသည်`,
        impact: 'high',
        recommendation: 'Priority: Pay down high-interest debt. Defer new borrowing. Consider equity financing',
        recommendationMM: 'ဦးစားပေး: အတိုး မြင့်သော အကြွေးများ ပြန်ဆပ်ပါ။ အကြွေးအသစ်များ ရွှေ့ဆိုင်းပါ။ Equity ငွေကြေးရှာဖွေမှု စဉ်းစားပါ',
        metrics: {
          current: currentPeriod.debtToEquity,
          safe: 1.5,
          critical: 2.5
        }
      });
    }
    
    // 8. Positive Profit Margin Improvement
    if (currentPeriod.netProfitMargin > previousPeriod.netProfitMargin && currentPeriod.netProfitMargin > 10) {
      insights.push({
        type: 'opportunity',
        title: 'Improving Profitability',
        titleMM: 'အမြတ်အစွန်း တိုးတက်နေ',
        description: `Profit margin improved from ${previousPeriod.netProfitMargin.toFixed(2)}% to ${currentPeriod.netProfitMargin.toFixed(2)}%`,
        descriptionMM: `အမြတ်အစွန်း margin သည် ${previousPeriod.netProfitMargin.toFixed(2)}% မှ ${currentPeriod.netProfitMargin.toFixed(2)}% အထိ တိုးတက်လာပါသည်`,
        impact: 'medium',
        recommendation: 'Maintain current strategies. Consider reinvesting profits for further growth',
        recommendationMM: 'လက်ရှိ မဟာဗျူဟာများကို ဆက်လက် ထိန်းသိမ်းပါ။ နောက်ထပ် တိုးတက်မှုအတွက် အမြတ်များကို ပြန်လည် ရင်းနှီးမြှုပ်နှံပါ',
        metrics: {
          previous: previousPeriod.netProfitMargin,
          current: currentPeriod.netProfitMargin,
          improvement: currentPeriod.netProfitMargin - previousPeriod.netProfitMargin
        }
      });
    }
    
    // 9. Declining Revenue Warning
    if (currentPeriod.revenueGrowth < -5) {
      insights.push({
        type: 'alert',
        title: 'Revenue Decline Detected',
        titleMM: 'ဝင်ငွေ ကျဆင်းမှု တွေ့ရှိ',
        description: `Revenue declined by ${Math.abs(currentPeriod.revenueGrowth).toFixed(1)}% - immediate action required`,
        descriptionMM: `ဝင်ငွေ ${Math.abs(currentPeriod.revenueGrowth).toFixed(1)}% ကျဆင်းသွားပါသည် - ချက်ခြင်း လုပ်ဆောင်မှု လိုအပ်ပါသည်`,
        impact: 'high',
        recommendation: 'Review sales strategy, customer retention, market competition. Consider promotional campaigns',
        recommendationMM: 'ရောင်းချမှု မဟာဗျူဟာ၊ ဖောက်သည် ထိန်းသိမ်းမှု၊ စျေးကွက် ယှဉ်ပြိုင်မှုကို ပြန်လည်သုံးသပ်ပါ။ ပရိုမိုးရှင်း လှုပ်ရှားမှုများ စဉ်းစားပါ',
        metrics: {
          growthRate: currentPeriod.revenueGrowth,
          trend: 'declining'
        }
      });
    }
    
    return insights.sort((a, b) => {
      const impactWeight = { high: 3, medium: 2, low: 1 };
      return impactWeight[b.impact] - impactWeight[a.impact];
    });
  }
  
  private static detectSeasonality(data: FinancialData[]): any {
    // Simple seasonality detection - can be enhanced
    if (data.length < 12) return { hasPattern: false };
    
    const monthlyRevenue = data.slice(-12).map(d => d.revenue || 0);
    const avg = monthlyRevenue.reduce((a, b) => a + b, 0) / 12;
    
    const peakMonths = monthlyRevenue
      .map((rev, idx) => ({ month: idx, revenue: rev }))
      .filter(m => m.revenue > avg * 1.2)
      .map(m => this.getMonthName(m.month));
    
    return {
      hasPattern: peakMonths.length > 0,
      peakMonths,
      avgRevenue: avg
    };
  }
  
  private static getMonthName(idx: number): string {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[idx % 12];
  }
}

/**
 * Convenience function to generate insights from financial data
 */
export function generateFinancialInsights(
  rawData: FinancialData[],
  additionalData?: any
): AIInsight[] {
  if (!rawData || rawData.length === 0) {
    return [];
  }

  // Calculate metrics for current and previous periods
  const currentPeriod = calculateAdvancedMetrics(rawData, additionalData);
  
  // Create previous period data (all but last month)
  const previousData = rawData.slice(0, -1);
  const previousPeriod = previousData.length > 0 
    ? calculateAdvancedMetrics(previousData, additionalData)
    : currentPeriod; // Fallback if no previous data

  return AIInsightsEngine.generateInsights(currentPeriod, previousPeriod, rawData);
}


