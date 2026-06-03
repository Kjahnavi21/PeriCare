/**
 * Test script to verify all backend features are working
 * Run: node test-features.js
 */

const axios = require('axios');
const BASE_URL = 'http://localhost:5000';

// Test user will be created by mockAuth middleware
const testEndpoints = [
  {
    name: 'Health Check',
    method: 'GET',
    url: '/',
    needsAuth: false
  },
  {
    name: 'Get Daily Logs',
    method: 'GET',
    url: '/api/logs/daily',
    needsAuth: true
  },
  {
    name: 'Get Current Cycle',
    method: 'GET',
    url: '/api/cycle/current',
    needsAuth: true
  },
  {
    name: 'Get Cycle History',
    method: 'GET',
    url: '/api/cycle/history',
    needsAuth: true
  },
  {
    name: 'Get Daily Notification (Cycle Insights)',
    method: 'GET',
    url: '/api/cycle/daily-notification',
    needsAuth: true
  },
  {
    name: 'Get Movement Insights',
    method: 'GET',
    url: '/api/insights/movement',
    needsAuth: true
  },
  {
    name: 'Get Nutrition Insights',
    method: 'GET',
    url: '/api/insights/nutrition',
    needsAuth: true
  },
  {
    name: 'Get Cycle Insights',
    method: 'GET',
    url: '/api/insights/cycle',
    needsAuth: true
  },
  {
    name: 'Get Symptoms Insights',
    method: 'GET',
    url: '/api/insights/symptoms',
    needsAuth: true
  },
  {
    name: 'Get Chat History',
    method: 'GET',
    url: '/api/chat/history',
    needsAuth: true
  },
  {
    name: 'Send Chat Message',
    method: 'POST',
    url: '/api/chat/message',
    needsAuth: true,
    body: { message: 'Hello, how are you?' }
  },
  {
    name: 'Get Reports',
    method: 'GET',
    url: '/api/reports',
    needsAuth: true
  },
  {
    name: 'Get Plant Status',
    method: 'GET',
    url: '/api/plant/status',
    needsAuth: true
  }
];

async function testEndpoint(endpoint) {
  try {
    const config = {
      method: endpoint.method,
      url: `${BASE_URL}${endpoint.url}`,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (endpoint.body) {
      config.data = endpoint.body;
    }

    const response = await axios(config);
    
    return {
      success: true,
      status: response.status,
      data: response.data,
      hasData: response.data && (response.data.data || response.data.success !== false)
    };
  } catch (error) {
    return {
      success: false,
      status: error.response?.status || 'N/A',
      error: error.response?.data?.error || error.message,
      hasData: false
    };
  }
}

async function runTests() {
  console.log('🧪 Testing Backend Features...\n');
  console.log('='.repeat(60));
  
  const results = [];
  
  for (const endpoint of testEndpoints) {
    process.stdout.write(`Testing ${endpoint.name}... `);
    const result = await testEndpoint(endpoint);
    results.push({ endpoint, result });
    
    if (result.success && result.hasData) {
      console.log(`✅ PASS (Status: ${result.status})`);
    } else if (result.success) {
      console.log(`⚠️  PARTIAL (Status: ${result.status}, but no data returned)`);
    } else {
      console.log(`❌ FAIL (${result.error})`);
    }
    
    // Small delay to avoid overwhelming the server
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('\n📊 Summary:\n');
  
  const passed = results.filter(r => r.result.success && r.result.hasData).length;
  const partial = results.filter(r => r.result.success && !r.result.hasData).length;
  const failed = results.filter(r => !r.result.success).length;
  
  console.log(`✅ Passed: ${passed}/${testEndpoints.length}`);
  console.log(`⚠️  Partial (no data): ${partial}/${testEndpoints.length}`);
  console.log(`❌ Failed: ${failed}/${testEndpoints.length}`);
  
  console.log('\n📝 Detailed Results:\n');
  results.forEach(({ endpoint, result }) => {
    if (!result.success || !result.hasData) {
      console.log(`\n${endpoint.name} (${endpoint.method} ${endpoint.url}):`);
      if (!result.success) {
        console.log(`  ❌ Error: ${result.error}`);
      } else {
        console.log(`  ⚠️  Status: ${result.status}, but no data returned`);
        console.log(`  Response: ${JSON.stringify(result.data).substring(0, 100)}...`);
      }
    }
  });
  
  console.log('\n✨ Test completed!\n');
}

// Check if server is running first
axios.get(`${BASE_URL}/`)
  .then(() => {
    console.log('✅ Backend server is running\n');
    runTests();
  })
  .catch(() => {
    console.error('❌ Backend server is not running!');
    console.error('Please start the server with: cd backend && npm start\n');
    process.exit(1);
  });
