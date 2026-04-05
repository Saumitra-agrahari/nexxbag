import { apiClient } from './client';

export const lockApi = {
  getStatus: async () => {
    const response = await apiClient.get('/lock/status');
    return response.data;
  },

  sendCommand: async (action: 'LOCK' | 'UNLOCK') => {
    // Generate idempotency_key in real app (uuid)
    const idempotencyKey = crypto.randomUUID ? crypto.randomUUID() : new Date().getTime().toString();
    const response = await apiClient.post('/lock/command', { action, idempotencyKey });
    return response.data;
  },

  getHistory: async (limit?: number) => {
    const params = limit ? { limit } : {};
    const response = await apiClient.get('/lock/history', { params });
    return response.data;
  },
};
