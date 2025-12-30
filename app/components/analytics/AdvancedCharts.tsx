'use client';

import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine, Brush,
  ComposedChart, Scatter, Cell
} from 'recharts';

interface ForecastData {
  value: number;
  confidenceInterval: {
    lower: number;
    upper: number;
  };
}

interface HistoricalData {
  revenue: number;
  expenses?: number;
  profit?: number;
}

interface CashFlowItem {
  category: string;
  value: number;
}

interface BreakEvenData {
  units: number;
  revenue: number;
  totalCost: number;
  fixedCost: number;
}

export function PredictiveRevenueChart({ 
  historical, 
  forecast 
}: { 
  historical: HistoricalData[]; 
  forecast: ForecastData[] 
}) {
  const combinedData = [
    ...historical.map((d: HistoricalData, i: number) => ({
      period: `Month ${i + 1}`,
      actual: d.revenue,
      type: 'historical'
    })),
    ...forecast.map((f: ForecastData, i: number) => ({
      period: `Month ${historical.length + i + 1}`,
      forecast: f.value,
      lower: f.confidenceInterval.lower,
      upper: f.confidenceInterval.upper,
      type: 'forecast'
    }))
  ];
  
  return (
    <ResponsiveContainer width="100%" height={400}>
      <ComposedChart data={combinedData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis dataKey="period" stroke="#6B7280" />
        <YAxis stroke="#6B7280" />
        <Tooltip
          formatter={(value: number) => value ? value.toLocaleString() + ' MMK' : ''}
          contentStyle={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            color: '#1F2937'
          }}
        />
        <Legend />
        
        {/* Confidence interval area */}
        <Area
          type="monotone"
          dataKey="upper"
          stackId="1"
          fill="#7B68EE"
          fillOpacity={0.1}
          stroke="none"
        />
        <Area
          type="monotone"
          dataKey="lower"
          stackId="2"
          fill="#FFFFFF"
          fillOpacity={1}
          stroke="none"
        />
        
        {/* Historical actual data */}
        <Line
          type="monotone"
          dataKey="actual"
          stroke="#4A90E2"
          strokeWidth={3}
          dot={{ r: 5, fill: '#4A90E2' }}
          name="Actual Revenue"
          connectNulls={false}
        />
        
        {/* Forecasted data */}
        <Line
          type="monotone"
          dataKey="forecast"
          stroke="#7B68EE"
          strokeWidth={3}
          strokeDasharray="5 5"
          dot={{ r: 5, fill: '#7B68EE' }}
          name="Forecast"
          connectNulls={false}
        />
        
        {/* Divider between historical and forecast */}
        {historical.length > 0 && (
          <ReferenceLine
            x={`Month ${historical.length}`}
            stroke="#FF5252"
            strokeDasharray="3 3"
            label={{ value: 'Forecast Start', fill: '#FF5252', position: 'top', fontSize: 12 }}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function CashFlowWaterfallChart({ data }: { data: CashFlowItem[] }) {
  return (
    <ResponsiveContainer width="100%" height={400}>
      <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis dataKey="category" stroke="#6B7280" angle={-45} textAnchor="end" height={80} />
        <YAxis stroke="#6B7280" />
        <Tooltip
          formatter={(value: number) => value.toLocaleString() + ' MMK'}
          contentStyle={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            color: '#1F2937'
          }}
        />
        <Legend />
        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
          {data.map((entry: CashFlowItem, index: number) => (
            <Cell key={`cell-${index}`} fill={entry.value >= 0 ? '#50C878' : '#FF6B6B'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function BreakEvenAnalysisChart({ data }: { data: BreakEvenData[] }) {
  const breakEvenPoint = data.find((d: BreakEvenData) => d.revenue >= d.totalCost);
  
  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis 
          dataKey="units" 
          label={{ value: 'Units Sold', position: 'insideBottom', offset: -5, style: { fill: '#6B7280' } }}
          stroke="#6B7280"
        />
        <YAxis 
          label={{ value: 'MMK', angle: -90, position: 'insideLeft', style: { fill: '#6B7280' } }}
          stroke="#6B7280"
        />
        <Tooltip
          formatter={(value: number) => value.toLocaleString() + ' MMK'}
          contentStyle={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            color: '#1F2937'
          }}
        />
        <Legend />
        <Line type="monotone" dataKey="revenue" stroke="#4A90E2" strokeWidth={2} name="Revenue" dot={{ r: 4 }} />
        <Line type="monotone" dataKey="totalCost" stroke="#FF6B6B" strokeWidth={2} name="Total Cost" dot={{ r: 4 }} />
        <Line type="monotone" dataKey="fixedCost" stroke="#FFA726" strokeWidth={2} strokeDasharray="5 5" name="Fixed Cost" dot={{ r: 4 }} />
        {breakEvenPoint && (
          <ReferenceLine
            x={breakEvenPoint.units}
            stroke="#50C878"
            strokeWidth={2}
            label={{ value: `Break-Even: ${breakEvenPoint.units} units`, fill: '#50C878', position: 'top', fontSize: 12 }}
          />
        )}
      </LineChart>
    </ResponsiveContainer>
  );
}


