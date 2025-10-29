#!/usr/bin/env node

const fetch = require('http').request;

// Simple fetch helper
function makeRequest(options, data) {
  return new Promise((resolve, reject) => {
    const req = fetch(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const result = body ? JSON.parse(body) : null;
          resolve({ status: res.statusCode, data: result });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    req.on('error', reject);
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function testBulkDelete() {
  try {
    console.log('Getting tasks...');
    
    // Get tasks
    const tasksResponse = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/schedules/eng-demo-123/tasks',
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    
    console.log(`Tasks response status: ${tasksResponse.status}`);
    console.log(`Number of tasks: ${tasksResponse.data?.length || 0}`);
    
    if (!tasksResponse.data || tasksResponse.data.length === 0) {
      console.log('No tasks found');
      return;
    }
    
    // Get first 2 task IDs for testing
    const taskIds = tasksResponse.data.slice(0, 2).map(task => task.id);
    console.log('Task IDs to delete:', taskIds);
    
    // Test bulk delete
    console.log('Testing bulk delete...');
    const deleteResponse = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/schedules/eng-demo-123/tasks/bulk',
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    }, { taskIds });
    
    console.log(`Bulk delete response status: ${deleteResponse.status}`);
    console.log('Bulk delete response:', deleteResponse.data);
    
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testBulkDelete();