import api, { ApiResponse } from './api_client';

interface User {
  id: number;
  name: string;
  email: string;
}

async function testApiClient() {
  console.log('Testing API Client...');
  
  // Test GET request
  const usersResponse: ApiResponse<User[]> = await api.get<User[]>('/users');
  if (usersResponse.data) {
    console.log(`Retrieved ${usersResponse.data.length} users`);
  }
  
  // Test POST request
  const newUser = { name: 'John Doe', email: 'john@example.com' };
  const createResponse = await api.post<User>('/users', newUser);
  
  // Test error handling
  const invalidResponse = await api.get('/invalid-endpoint');
  if (invalidResponse.error) {
    console.log(`Error handled: ${invalidResponse.error}`);
  }
  
  console.log('API Client test complete');
}

testApiClient();