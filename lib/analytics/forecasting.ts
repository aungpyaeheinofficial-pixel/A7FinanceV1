/**
 * Financial Forecasting Module
 * Provides forecasting capabilities using statistical methods
 */

export class FinancialForecaster {
  /**
   * Simple Linear Regression for revenue forecasting
   */
  static forecastRevenue(historicalData: number[], periodsAhead: number = 3): number[] {
    const n = historicalData.length;
    if (n < 3) return [];
    
    // Calculate trend using simple linear regression
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += historicalData[i];
      sumXY += i * historicalData[i];
      sumX2 += i * i;
    }
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // Generate forecasts
    const forecasts = [];
    for (let i = 0; i < periodsAhead; i++) {
      const x = n + i;
      const forecast = slope * x + intercept;
      forecasts.push(Math.max(0, forecast)); // Ensure non-negative
    }
    
    return forecasts;
  }
  
  /**
   * Moving Average for smoothing
   */
  static movingAverage(data: number[], window: number = 3): number[] {
    const result = [];
    for (let i = 0; i < data.length; i++) {
      const start = Math.max(0, i - window + 1);
      const slice = data.slice(start, i + 1);
      const avg = slice.reduce((a, b) => a + b, 0) / slice.length;
      result.push(avg);
    }
    return result;
  }
  
  /**
   * Exponential Smoothing for forecasting
   */
  static exponentialSmoothing(data: number[], alpha: number = 0.3): number[] {
    const smoothed = [data[0]];
    
    for (let i = 1; i < data.length; i++) {
      const value = alpha * data[i] + (1 - alpha) * smoothed[i - 1];
      smoothed.push(value);
    }
    
    return smoothed;
  }
  
  /**
   * Calculate confidence intervals
   */
  static calculateConfidenceInterval(
    data: number[],
    forecast: number,
    confidenceLevel: number = 0.95
  ): { lower: number; upper: number } {
    const n = data.length;
    const mean = data.reduce((a, b) => a + b, 0) / n;
    const variance = data.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / n;
    const stdDev = Math.sqrt(variance);
    
    // Z-score for 95% confidence
    const zScore = 1.96;
    const margin = zScore * stdDev;
    
    return {
      lower: Math.max(0, forecast - margin),
      upper: forecast + margin
    };
  }

  /**
   * Forecast multiple metrics (revenue, expenses, profit)
   */
  static forecastMultipleMetrics(
    revenueHistory: number[],
    expensesHistory: number[],
    periodsAhead: number = 3
  ): {
    revenue: number[];
    expenses: number[];
    profit: number[];
    revenueConfidence: Array<{ lower: number; upper: number }>;
    expensesConfidence: Array<{ lower: number; upper: number }>;
  } {
    const revenueForecast = this.forecastRevenue(revenueHistory, periodsAhead);
    const expensesForecast = this.forecastRevenue(expensesHistory, periodsAhead);
    const profitForecast = revenueForecast.map((rev, i) => rev - expensesForecast[i]);

    const revenueConfidence = revenueForecast.map(forecast =>
      this.calculateConfidenceInterval(revenueHistory, forecast)
    );
    const expensesConfidence = expensesForecast.map(forecast =>
      this.calculateConfidenceInterval(expensesHistory, forecast)
    );

    return {
      revenue: revenueForecast,
      expenses: expensesForecast,
      profit: profitForecast,
      revenueConfidence,
      expensesConfidence
    };
  }

  /**
   * Calculate forecast accuracy metrics (for validation)
   */
  static calculateForecastAccuracy(
    actual: number[],
    forecast: number[]
  ): {
    mae: number; // Mean Absolute Error
    mape: number; // Mean Absolute Percentage Error
    rmse: number; // Root Mean Squared Error
  } {
    if (actual.length !== forecast.length || actual.length === 0) {
      return { mae: 0, mape: 0, rmse: 0 };
    }

    const errors = actual.map((a, i) => Math.abs(a - forecast[i]));
    const mae = errors.reduce((a, b) => a + b, 0) / errors.length;

    const percentageErrors = actual.map((a, i) =>
      a !== 0 ? Math.abs((a - forecast[i]) / a) * 100 : 0
    );
    const mape = percentageErrors.reduce((a, b) => a + b, 0) / percentageErrors.length;

    const squaredErrors = actual.map((a, i) => Math.pow(a - forecast[i], 2));
    const mse = squaredErrors.reduce((a, b) => a + b, 0) / squaredErrors.length;
    const rmse = Math.sqrt(mse);

    return { mae, mape, rmse };
  }
}


