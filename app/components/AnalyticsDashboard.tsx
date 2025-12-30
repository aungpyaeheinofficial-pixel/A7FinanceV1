'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import * as XLSX from 'xlsx';
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { PredictiveRevenueChart, CashFlowWaterfallChart, BreakEvenAnalysisChart } from './analytics/AdvancedCharts';
import { Upload, FileSpreadsheet, TrendingUp, DollarSign, Percent, MessageCircle, AlertTriangle, AlertCircle, BarChart3, CheckCircle, TrendingDown } from 'lucide-react';
import { calculateFinancials, generateFinancialContext, FinancialData, CalculatedFinancials } from '../../lib/financialCalculations';
import { Message, Sender, ModelProvider, MessageType } from '../../types';
import { generateFinancialInsights, AIInsight } from '../../lib/analytics/aiInsights';
import { FinancialForecaster } from '../../lib/analytics/forecasting';

const COLORS = ['#4A90E2', '#7B68EE', '#5856D6', '#50C878', '#FF6B6B', '#FFD93D', '#95E1D3', '#F38181'];

interface AnalyticsDashboardProps {
  financialData: CalculatedFinancials | null;
  onDataUpdate: (data: CalculatedFinancials) => void;
}

export default function AnalyticsDashboard({ financialData, onDataUpdate }: AnalyticsDashboardProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [showForecast, setShowForecast] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const onDrop = async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const data = await parseFile(file);
      const calculated = calculateFinancials(data);
      onDataUpdate(calculated);
      
      // Store data for analytics page
      sessionStorage.setItem('analytics_financial_data', JSON.stringify(data));
      localStorage.setItem('financial_data', JSON.stringify(data));
      
      // Generate AI insights
      const generatedInsights = generateFinancialInsights(data);
      setInsights(generatedInsights);
    } catch (error) {
      console.error('Error parsing file:', error);
      alert('Failed to parse file. Please ensure it\'s a valid .xlsx or .csv file.');
    } finally {
      setIsUploading(false);
    }
  };

  // Update insights when financial data changes
  useEffect(() => {
    if (financialData && financialData.rawData.length > 0) {
      const generatedInsights = generateFinancialInsights(financialData.rawData);
      setInsights(generatedInsights);
    }
  }, [financialData]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'text/csv': ['.csv']
    },
    multiple: false
  });

  const parseFile = async (file: File): Promise<FinancialData[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'binary' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          const jsonData = XLSX.utils.sheet_to_json(firstSheet);
          
          // Transform to our format
          const transformedData = jsonData.map((row: any) => {
            // Try to find common column names
            const month = row.month || row.Month || row.date || row.Date || row['Month'] || '';
            const revenue = row.revenue || row.Revenue || row.income || row.Income || row['Revenue'] || 0;
            const expenses = row.expenses || row.Expenses || row.cost || row.Cost || row['Expenses'] || 0;
            
            return {
              month: String(month),
              revenue: Number(revenue) || 0,
              expenses: Number(expenses) || 0,
              ...row
            } as FinancialData;
          });

          resolve(transformedData);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsBinaryString(file);
    });
  };

  const handleChatSend = async () => {
    if (!chatInput.trim() || !financialData || isChatLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: chatInput,
      sender: Sender.USER,
      timestamp: new Date(),
      type: MessageType.TEXT
    };

    setChatMessages(prev => [...prev, userMessage]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const context = generateFinancialContext(financialData);
      
      const response = await fetch('/api/analytics/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: chatInput,
          context: context,
          history: chatMessages.map(m => ({ role: m.sender === Sender.USER ? 'user' : 'assistant', content: m.text }))
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get AI response');
      }

      const data = await response.json();

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.text || 'No response received',
        sender: Sender.AI,
        timestamp: new Date(),
        provider: ModelProvider.GROQ,
        type: MessageType.ANALYSIS
      };

      setChatMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'စနစ်တွင် ပြဿနာတစ်ခု ဖြစ်ပေါ်နေပါသည်။',
        sender: Sender.AI,
        timestamp: new Date(),
        provider: ModelProvider.SYSTEM,
        type: MessageType.ERROR
      };
      setChatMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsChatLoading(false);
    }
  };

  if (!financialData || financialData.rawData.length === 0) {
    return (
      <div className="p-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Financial Analytics Dashboard</h1>
          <p className="text-gray-600 mb-8">Upload your financial data to get started</p>

          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
              isDragActive
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
            } ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}
          >
            <input {...getInputProps()} />
            <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            {isUploading ? (
              <p className="text-lg text-gray-600">Processing file...</p>
            ) : (
              <>
                <p className="text-lg font-semibold text-gray-700 mb-2">
                  {isDragActive ? 'Drop your file here' : 'Drag & drop your file here'}
                </p>
                <p className="text-sm text-gray-500">
                  Supports .xlsx and .csv files
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  Required columns: Month, Revenue, Expenses
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Financial Analytics</h1>
          <p className="text-gray-600 mt-1">Real-time insights from your data</p>
        </div>
        <div
          {...getRootProps()}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
        >
          <input {...getInputProps()} />
          <Upload className="w-4 h-4 text-gray-600" />
          <span className="text-sm text-gray-700">Import Data</span>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Total Revenue</span>
            <DollarSign className="w-5 h-5 text-blue-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {financialData.rawData.reduce((sum, item) => sum + (Number(item.revenue) || 0), 0).toLocaleString()} MMK
          </p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Net Profit</span>
            <TrendingUp className="w-5 h-5 text-green-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {financialData.net_profit.toLocaleString()} MMK
          </p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Profit Margin</span>
            <Percent className="w-5 h-5 text-purple-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {financialData.margin}%
          </p>
        </div>
      </div>

      {/* Advanced Charts Section */}
      {financialData.monthlyData.length >= 3 && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Advanced Analytics</h2>
          <div className="space-y-8">
            {/* Predictive Revenue Chart */}
            {(() => {
              const revenueHistory = financialData.monthlyData.map(d => d.revenue);
              const forecast = FinancialForecaster.forecastRevenue(revenueHistory, 6);
              const forecastWithConfidence = forecast.map(value => ({
                value,
                confidenceInterval: FinancialForecaster.calculateConfidenceInterval(revenueHistory, value)
              }));
              
              return (
                <div>
                  <h3 className="text-md font-medium text-gray-700 mb-3">Revenue Forecast with Confidence Intervals</h3>
                  <PredictiveRevenueChart 
                    historical={financialData.monthlyData.map(d => ({ revenue: d.revenue }))}
                    forecast={forecastWithConfidence}
                  />
                </div>
              );
            })()}

            {/* Cash Flow Waterfall */}
            {financialData.costBreakdown.length > 0 && (() => {
              const waterfallData = [
                { category: 'Starting\nCash', value: 0 },
                ...financialData.costBreakdown.map(cost => ({
                  category: cost.name.replace(/\s+/g, '\n'),
                  value: -cost.value
                })),
                { 
                  category: 'Total\nRevenue', 
                  value: financialData.rawData.reduce((sum, item) => sum + (Number(item.revenue) || 0), 0)
                },
                { 
                  category: 'Net Cash\nFlow', 
                  value: financialData.net_profit
                }
              ];
              
              return (
                <div>
                  <h3 className="text-md font-medium text-gray-700 mb-3">Cash Flow Waterfall</h3>
                  <CashFlowWaterfallChart data={waterfallData} />
                </div>
              );
            })()}

            {/* Break-Even Analysis */}
            {(() => {
              // Estimate break-even data based on available metrics
              const avgRevenuePerMonth = financialData.monthlyData.reduce((sum, d) => sum + d.revenue, 0) / financialData.monthlyData.length;
              const avgExpensesPerMonth = financialData.monthlyData.reduce((sum, d) => sum + d.expenses, 0) / financialData.monthlyData.length;
              const fixedCostEstimate = avgExpensesPerMonth * 0.4; // Estimate 40% as fixed costs
              const estimatedUnits = Math.max(1, Math.round(avgRevenuePerMonth / 10000)); // Rough estimate
              const variableCostPerUnit = estimatedUnits > 0 ? (avgExpensesPerMonth - fixedCostEstimate) / estimatedUnits : 0;
              const pricePerUnit = estimatedUnits > 0 ? avgRevenuePerMonth / estimatedUnits : 0;
              
              const breakEvenData: Array<{ units: number; revenue: number; totalCost: number; fixedCost: number }> = [];
              const maxUnits = Math.max(estimatedUnits * 2, 100);
              for (let units = 0; units <= maxUnits; units += Math.max(1, Math.floor(maxUnits / 50))) {
                const revenue = units * pricePerUnit;
                const variableCost = units * variableCostPerUnit;
                const totalCost = fixedCostEstimate + variableCost;
                breakEvenData.push({ units, revenue, totalCost, fixedCost: fixedCostEstimate });
              }
              
              return (
                <div>
                  <h3 className="text-md font-medium text-gray-700 mb-3">Break-Even Analysis</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Estimated based on average revenue and expenses. Adjust inputs for accurate analysis.
                  </p>
                  <BreakEvenAnalysisChart data={breakEvenData} />
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Line Chart - Revenue vs Expenses with Forecasting */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Revenue vs Expenses</h2>
            <button
              onClick={() => setShowForecast(!showForecast)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-blue-200"
            >
              <TrendingUp className="w-4 h-4" />
              {showForecast ? 'Hide Forecast' : 'Show Forecast'}
            </button>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={(() => {
              const chartData: any[] = [...financialData.monthlyData];
              
              if (showForecast && financialData.monthlyData.length >= 3) {
                const revenueHistory = financialData.monthlyData.map(d => d.revenue);
                const expensesHistory = financialData.monthlyData.map(d => d.expenses);
                
                const forecast = FinancialForecaster.forecastMultipleMetrics(
                  revenueHistory,
                  expensesHistory,
                  3
                );
                
                // Add separator (null values) to break the line
                const lastDataPoint = chartData[chartData.length - 1];
                chartData.push({
                  month: lastDataPoint.month,
                  revenue: null,
                  expenses: null,
                  profit: null,
                  revenueForecast: null,
                  expensesForecast: null,
                  profitForecast: null
                });
                
                // Add forecast data points
                const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                const lastMonthIndex = monthNames.findIndex(m => m === financialData.monthlyData[financialData.monthlyData.length - 1].month);
                
                forecast.revenue.forEach((value, i) => {
                  const monthIndex = lastMonthIndex >= 0 ? (lastMonthIndex + 1 + i) % 12 : i;
                  chartData.push({
                    month: monthNames[monthIndex] || `Month ${i + 1}`,
                    revenue: null,
                    expenses: null,
                    profit: null,
                    revenueForecast: value,
                    expensesForecast: forecast.expenses[i],
                    profitForecast: forecast.profit[i]
                  });
                });
              }
              
              return chartData;
            })()}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value: number) => value ? value.toLocaleString() + ' MMK' : ''} />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#4A90E2" strokeWidth={2} name="Revenue" dot={{ fill: '#4A90E2', r: 3 }} connectNulls={false} />
              <Line type="monotone" dataKey="expenses" stroke="#FF6B6B" strokeWidth={2} name="Expenses" dot={{ fill: '#FF6B6B', r: 3 }} connectNulls={false} />
              <Line type="monotone" dataKey="profit" stroke="#50C878" strokeWidth={2} name="Profit" dot={{ fill: '#50C878', r: 3 }} connectNulls={false} />
              {showForecast && financialData.monthlyData.length >= 3 && (
                <>
                  <Line type="monotone" dataKey="revenueForecast" stroke="#4A90E2" strokeWidth={2} strokeDasharray="5 5" name="Revenue Forecast" dot={{ fill: '#4A90E2', r: 4 }} connectNulls={false} />
                  <Line type="monotone" dataKey="expensesForecast" stroke="#FF6B6B" strokeWidth={2} strokeDasharray="5 5" name="Expenses Forecast" dot={{ fill: '#FF6B6B', r: 4 }} connectNulls={false} />
                  <Line type="monotone" dataKey="profitForecast" stroke="#50C878" strokeWidth={2} strokeDasharray="5 5" name="Profit Forecast" dot={{ fill: '#50C878', r: 4 }} connectNulls={false} />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
          {showForecast && financialData.monthlyData.length >= 3 && (() => {
            const revenueHistory = financialData.monthlyData.map(d => d.revenue);
            const expensesHistory = financialData.monthlyData.map(d => d.expenses);
            const forecast = FinancialForecaster.forecastMultipleMetrics(revenueHistory, expensesHistory, 3);
            
            return (
              <div className="mt-4 space-y-2">
                <p className="text-xs text-gray-500">
                  Forecast generated using Linear Regression (next 3 months)
                </p>
                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-200">
                  {forecast.revenue.map((rev, i) => (
                    <div key={i} className="bg-blue-50 rounded-lg p-2">
                      <p className="text-xs text-gray-600 mb-1">Month {i + 1}</p>
                      <p className="text-sm font-semibold text-blue-700">
                        Revenue: {rev.toLocaleString()} MMK
                      </p>
                      <p className="text-xs text-gray-600">
                        Profit: {forecast.profit[i].toLocaleString()} MMK
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Pie Chart - Cost Breakdown */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Cost Breakdown</h2>
          {financialData.costBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={financialData.costBreakdown}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => {
                    const percentage = (percent * 100).toFixed(1);
                    return `${name}: ${percentage}%`;
                  }}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {financialData.costBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => value.toLocaleString() + ' MMK'} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-500">
              <p>No cost breakdown data available</p>
            </div>
          )}
        </div>
      </div>

      {/* AI Insights Section */}
      {insights.length > 0 && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 mb-6">
            <BarChart3 className="w-5 h-5 text-purple-500" />
            <h2 className="text-lg font-semibold text-gray-900">AI Financial Insights</h2>
            <span className="ml-auto text-sm text-gray-500">{insights.length} insights</span>
          </div>

          <div className="space-y-4">
            {insights.map((insight, index) => {
              const Icon = 
                insight.type === 'alert' ? AlertCircle :
                insight.type === 'warning' ? AlertTriangle :
                insight.type === 'opportunity' ? TrendingUp :
                insight.type === 'trend' ? BarChart3 :
                CheckCircle;

              const bgColor =
                insight.type === 'alert' ? 'bg-red-50 border-red-200' :
                insight.type === 'warning' ? 'bg-yellow-50 border-yellow-200' :
                insight.type === 'opportunity' ? 'bg-green-50 border-green-200' :
                'bg-blue-50 border-blue-200';

              const iconColor =
                insight.type === 'alert' ? 'text-red-600' :
                insight.type === 'warning' ? 'text-yellow-600' :
                insight.type === 'opportunity' ? 'text-green-600' :
                'text-blue-600';

              const impactColor =
                insight.impact === 'high' ? 'bg-red-100 text-red-700' :
                insight.impact === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                'bg-gray-100 text-gray-700';

              return (
                <div
                  key={index}
                  className={`border rounded-lg p-4 ${bgColor} transition-all hover:shadow-md`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`flex-shrink-0 w-10 h-10 rounded-lg ${bgColor.replace('50', '100')} flex items-center justify-center`}>
                      <Icon className={`w-5 h-5 ${iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 text-sm mb-1">
                            {insight.title}
                          </h3>
                          <h4 className="font-medium text-gray-700 text-xs mb-2 font-myanmar">
                            {insight.titleMM}
                          </h4>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${impactColor}`}>
                          {insight.impact} impact
                        </span>
                      </div>
                      
                      <p className="text-sm text-gray-700 mb-2">
                        {insight.description}
                      </p>
                      <p className="text-xs text-gray-600 mb-3 font-myanmar">
                        {insight.descriptionMM}
                      </p>
                      
                      <div className="bg-white rounded p-3 border border-gray-200">
                        <p className="text-xs font-semibold text-gray-700 mb-1">Recommendation:</p>
                        <p className="text-sm text-gray-800 mb-1">
                          {insight.recommendation}
                        </p>
                        <p className="text-xs text-gray-600 font-myanmar">
                          {insight.recommendationMM}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* AI Chat Section */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="flex items-center gap-2 mb-4">
          <MessageCircle className="w-5 h-5 text-blue-500" />
          <h2 className="text-lg font-semibold text-gray-900">AI Financial Insights</h2>
        </div>

        {/* Chat Messages */}
        <div className="h-64 overflow-y-auto mb-4 space-y-4 p-4 bg-gray-50 rounded-lg">
          {chatMessages.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              Ask questions about your financial data to get AI-powered insights
            </p>
          ) : (
            chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === Sender.USER ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    msg.sender === Sender.USER
                      ? 'bg-blue-500 text-white'
                      : 'bg-white text-gray-700 border border-gray-200'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            ))
          )}
          {isChatLoading && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-200 rounded-lg px-4 py-2">
                <div className="flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input */}
        <div className="flex gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleChatSend()}
            placeholder="Ask about your financial data..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isChatLoading}
          />
          <button
            onClick={handleChatSend}
            disabled={!chatInput.trim() || isChatLoading}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

