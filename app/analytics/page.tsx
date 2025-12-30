'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { generateFinancialInsights, AIInsight } from '@/lib/analytics/aiInsights';
import { FinancialForecaster } from '@/lib/analytics/forecasting';
import { calculateAdvancedMetrics } from '@/lib/calculations/financialMetrics';
import { FinancialData } from '@/lib/financialCalculations';
import { PredictiveRevenueChart, CashFlowWaterfallChart, BreakEvenAnalysisChart } from '@/app/components/analytics/AdvancedCharts';
import {
  TrendingUp, AlertTriangle, Lightbulb, TrendingDown,
  Target, Calendar, Download, RefreshCw, ArrowLeft,
  DollarSign, Percent, BarChart3
} from 'lucide-react';

export default function AnalyticsPage() {
  const router = useRouter();
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [forecast, setForecast] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [financialData, setFinancialData] = useState<FinancialData[]>([]);
  const [metrics, setMetrics] = useState<any>(null);

  useEffect(() => {
    // Try to load data from localStorage or sessionStorage
    loadFinancialData();
  }, []);

  function loadFinancialData() {
    try {
      // Check if data was passed from Analytics Dashboard
      const stored = sessionStorage.getItem('analytics_financial_data');
      if (stored) {
        const data = JSON.parse(stored);
        setFinancialData(data);
        analyzeData(data);
      } else {
        // Try localStorage as fallback
        const localStored = localStorage.getItem('financial_data');
        if (localStored) {
          const data = JSON.parse(localStored);
          setFinancialData(data);
          analyzeData(data);
        }
      }
    } catch (error) {
      console.error('Failed to load financial data:', error);
    }
  }

  async function analyzeData(data?: FinancialData[]) {
    const dataToAnalyze = data || financialData;
    
    if (!dataToAnalyze || dataToAnalyze.length < 2) {
      return;
    }

    setIsAnalyzing(true);
    
    try {
      // Calculate advanced metrics
      const currentMetrics = calculateAdvancedMetrics(dataToAnalyze);
      const previousMetrics = calculateAdvancedMetrics(dataToAnalyze.slice(0, -1));
      
      // Generate AI insights
      const generatedInsights = generateFinancialInsights(dataToAnalyze);
      setInsights(generatedInsights);
      
      // Calculate metrics
      setMetrics({
        current: currentMetrics,
        previous: previousMetrics
      });
      
      // Generate forecast
      const revenueHistory = dataToAnalyze.map(d => Number(d.revenue) || 0);
      if (revenueHistory.length >= 3) {
        const forecastedRevenue = FinancialForecaster.forecastRevenue(revenueHistory, 6);
        
        setForecast({
          periods: 6,
          values: forecastedRevenue,
          confidence: forecastedRevenue.map(f => 
            FinancialForecaster.calculateConfidenceInterval(revenueHistory, f)
          )
        });
      }
    } catch (error) {
      console.error('Analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleExportReport() {
    const report = {
      insights,
      forecast,
      metrics,
      generatedAt: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financial-analytics-report-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (financialData.length === 0) {
    return (
      <div className="min-h-screen bg-[#0A0E1A] text-white p-8">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 text-gray-400 hover:text-white mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          
          <div className="bg-[#151B2D] border border-[#1E293B] rounded-2xl p-12 text-center">
            <BarChart3 className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">No Financial Data Available</h2>
            <p className="text-gray-400 mb-6">
              Please upload financial data in the Analytics Dashboard first
            </p>
            <button
              onClick={() => router.push('/')}
              className="px-6 py-3 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 rounded-lg hover:bg-cyan-500/20 transition-colors"
            >
              Go to Analytics Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-white p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <button
              onClick={() => router.push('/')}
              className="flex items-center gap-2 text-gray-400 hover:text-white mb-4 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
            <h1 className="text-4xl font-bold mb-2">Financial Analytics</h1>
            <p className="text-gray-400">Real-time insights from your data</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => analyzeData()}
              disabled={isAnalyzing}
              className="px-4 py-2 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 rounded-lg hover:bg-cyan-500/20 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
              Refresh Analysis
            </button>
            <button
              onClick={handleExportReport}
              className="px-4 py-2 bg-[#151B2D] border border-[#1E293B] text-gray-300 rounded-lg hover:bg-[#1E293B] transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export Report
            </button>
          </div>
        </div>

        {/* Key Metrics Cards */}
        {metrics && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-[#151B2D] border border-[#1E293B] rounded-xl p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-400">Revenue</span>
                <DollarSign className="w-5 h-5 text-cyan-400" />
              </div>
              <p className="text-2xl font-bold text-white">
                {metrics.current.revenue.toLocaleString()} MMK
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Growth: {metrics.current.revenueGrowth > 0 ? '+' : ''}{metrics.current.revenueGrowth.toFixed(1)}%
              </p>
            </div>

            <div className="bg-[#151B2D] border border-[#1E293B] rounded-xl p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-400">Profit Margin</span>
                <Percent className="w-5 h-5 text-green-400" />
              </div>
              <p className="text-2xl font-bold text-white">
                {metrics.current.netProfitMargin.toFixed(2)}%
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Net Profit: {metrics.current.netProfit.toLocaleString()} MMK
              </p>
            </div>

            <div className="bg-[#151B2D] border border-[#1E293B] rounded-xl p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-400">ROE</span>
                <TrendingUp className="w-5 h-5 text-blue-400" />
              </div>
              <p className="text-2xl font-bold text-white">
                {metrics.current.roe.toFixed(2)}%
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Return on Equity
              </p>
            </div>

            <div className="bg-[#151B2D] border border-[#1E293B] rounded-xl p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-400">Current Ratio</span>
                <Target className="w-5 h-5 text-yellow-400" />
              </div>
              <p className="text-2xl font-bold text-white">
                {metrics.current.currentRatio.toFixed(2)}x
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {metrics.current.currentRatio > 1.5 ? 'Healthy' : 'Needs Attention'}
              </p>
            </div>
          </div>
        )}

        {/* AI Insights Section */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
              <Lightbulb className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold">AI Financial Insights</h2>
              <p className="text-sm text-gray-400">
                {insights.length} insights found • {isAnalyzing ? 'Analyzing...' : 'Updated just now'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {insights.map((insight, idx) => (
              <div
                key={idx}
                className={`bg-[#151B2D] border rounded-xl p-6 ${
                  insight.type === 'alert' ? 'border-red-500/30' :
                  insight.type === 'warning' ? 'border-yellow-500/30' :
                  insight.type === 'opportunity' ? 'border-green-500/30' :
                  'border-blue-500/30'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    insight.type === 'alert' ? 'bg-red-500/10' :
                    insight.type === 'warning' ? 'bg-yellow-500/10' :
                    insight.type === 'opportunity' ? 'bg-green-500/10' :
                    'bg-blue-500/10'
                  }`}>
                    {insight.type === 'alert' && <AlertTriangle className="w-5 h-5 text-red-400" />}
                    {insight.type === 'warning' && <AlertTriangle className="w-5 h-5 text-yellow-400" />}
                    {insight.type === 'opportunity' && <TrendingUp className="w-5 h-5 text-green-400" />}
                    {insight.type === 'trend' && <TrendingUp className="w-5 h-5 text-blue-400" />}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-bold text-white">{insight.titleMM}</h3>
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        insight.impact === 'high' ? 'bg-red-500/20 text-red-400' :
                        insight.impact === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-blue-500/20 text-blue-400'
                      }`}>
                        {insight.impact.toUpperCase()}
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-400 mb-3 font-myanmar leading-relaxed">
                      {insight.descriptionMM}
                    </p>
                    
                    <div className="bg-[#0A0E1A] rounded-lg p-3 mb-3">
                      <p className="text-xs text-gray-500 mb-1">အကြံပြုချက်:</p>
                      <p className="text-sm text-gray-300 font-myanmar leading-relaxed">
                        {insight.recommendationMM}
                      </p>
                    </div>
                    
                    {/* Metrics visualization */}
                    {insight.metrics && (
                      <div className="flex gap-4 text-xs flex-wrap">
                        {Object.entries(insight.metrics).map(([key, value]) => (
                          <div key={key}>
                            <span className="text-gray-500">{key}: </span>
                            <span className="text-white font-semibold">
                              {typeof value === 'number' ? value.toFixed(2) : String(value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Forecast Section */}
        {forecast && (
          <div className="bg-[#151B2D] border border-[#1E293B] rounded-2xl p-6 mb-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                <Target className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold">6-Month Revenue Forecast</h2>
                <p className="text-sm text-gray-400">Linear regression-based predictions</p>
              </div>
            </div>
            
            <PredictiveRevenueChart
              historical={financialData.map(d => ({ revenue: Number(d.revenue) || 0 }))}
              forecast={forecast.values.map((value: number, i: number) => ({
                value,
                confidenceInterval: forecast.confidence[i]
              }))}
            />
            
            <div className="grid grid-cols-3 gap-4 mt-6">
              {forecast.values.map((value: number, i: number) => (
                <div key={i} className="bg-[#0A0E1A] rounded-lg p-4">
                  <p className="text-xs text-gray-400 mb-1">Month {financialData.length + i + 1}</p>
                  <p className="text-lg font-bold text-white mb-1">
                    {value.toLocaleString()} MMK
                  </p>
                  <p className="text-xs text-gray-500">
                    Range: {forecast.confidence[i].lower.toLocaleString()} - {forecast.confidence[i].upper.toLocaleString()} MMK
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Advanced Charts */}
        {financialData.length >= 3 && (
          <div className="bg-[#151B2D] border border-[#1E293B] rounded-2xl p-6 mb-8">
            <h2 className="text-xl font-bold mb-6">Advanced Analytics</h2>
            <div className="space-y-8">
              {/* Cash Flow Waterfall */}
              {(() => {
                const totalRevenue = financialData.reduce((sum, d) => sum + (Number(d.revenue) || 0), 0);
                const totalExpenses = financialData.reduce((sum, d) => sum + (Number(d.expenses) || 0), 0);
                const netProfit = totalRevenue - totalExpenses;
                
                // Extract expense categories
                const expenseKeys = Object.keys(financialData[0] || {}).filter(
                  key => key.toLowerCase().includes('cost') || 
                         key.toLowerCase().includes('expense') ||
                         (key.toLowerCase().includes('marketing') || key.toLowerCase().includes('operations') || key.toLowerCase().includes('staff'))
                );
                
                const waterfallData = [
                  { category: 'Starting\nCash', value: 0 },
                  ...expenseKeys.slice(0, 5).map(key => {
                    const total = financialData.reduce((sum, d) => sum + (Number(d[key]) || 0), 0);
                    return { category: key.replace(/_/g, '\n'), value: -total };
                  }),
                  { category: 'Total\nRevenue', value: totalRevenue },
                  { category: 'Net Cash\nFlow', value: netProfit }
                ];
                
                return (
                  <div>
                    <h3 className="text-md font-medium text-gray-300 mb-3">Cash Flow Waterfall</h3>
                    <CashFlowWaterfallChart data={waterfallData} />
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

