/**
 * Sample Financial Data Generator
 * Run with: node data/generate_sample_data.js
 */

const fs = require('fs');
const path = require('path');

// Generate sample data with varying patterns
function generateSampleData() {
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                  'July', 'August', 'September', 'October', 'November', 'December'];
  
  let csvContent = 'Month,Revenue,Expenses,Marketing,Operations,Staff,Rent,Utilities\n';
  
  // Q1: Slow growth
  // Q2: Accelerated growth
  // Q3: Peak season
  // Q4: Holiday surge
  
  const baseRevenue = 15000000;
  const baseExpenses = 10000000;
  
  months.forEach((month, index) => {
    // Revenue growth pattern: accelerating growth with seasonal variations
    const growthFactor = 1 + (index * 0.08) + Math.sin(index * 0.5) * 0.1;
    const revenue = Math.round(baseRevenue * growthFactor);
    
    // Expenses grow slower than revenue (improving margins)
    const expenseGrowth = 1 + (index * 0.06);
    const expenses = Math.round(baseExpenses * expenseGrowth);
    
    // Cost breakdowns
    const marketing = Math.round(expenses * (0.25 - index * 0.01)); // Decreasing % over time
    const operations = Math.round(expenses * 0.45);
    const staff = Math.round(expenses * 0.20);
    const rent = Math.round(expenses * 0.05);
    const utilities = Math.round(expenses * 0.05);
    
    csvContent += `${month},${revenue},${expenses},${marketing},${operations},${staff},${rent},${utilities}\n`;
  });
  
  return csvContent;
}

// Generate quarterly summary data
function generateQuarterlyData() {
  return `Quarter,Revenue,Expenses,Profit,Margin
Q1,53000000,33000000,20000000,37.74
Q2,73000000,41000000,32000000,43.84
Q3,97000000,49500000,47500000,48.97
Q4,123000000,54000000,69000000,56.10`;
}

// Save files
const dataDir = path.join(__dirname);
const csvContent = generateSampleData();
const quarterlyContent = generateQuarterlyData();

fs.writeFileSync(path.join(dataDir, 'sample_quarterly_data.csv'), quarterlyContent);
fs.writeFileSync(path.join(dataDir, 'sample_generated_data.csv'), csvContent);

console.log('✅ Generated sample data files:');
console.log('  - sample_generated_data.csv (12 months with realistic growth patterns)');
console.log('  - sample_quarterly_data.csv (Quarterly summary)');
console.log('\n📊 Data Features:');
console.log('  - Realistic revenue growth trajectory');
console.log('  - Improving profit margins over time');
console.log('  - Seasonal variations');
console.log('  - Detailed cost breakdowns');

