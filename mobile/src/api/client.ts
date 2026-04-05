import axios from 'axios';
import { useAuthStore } from '../store/auth.store';
import { storageService } from '../services/storage.service';
import Toast from 'react-native-toast-message';
// Use process.env if available (e.g., via babel-plugin-transform-inline-environment-variables)
// For bare react native without extra plugins, you might use react-native-config or hardcode for dev:
// Assuming BACKEND_URL is available from a .env file loaded by expo/metro or defined in constants
const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://192.168.1.100:3000/v1'; // fallback

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach Access Token
apiClient.interceptors.request.use(
  (config) => {
    const accessToken = useAuthStore.getState().accessToken;
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle 401 & 429
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle Rate Limit (429)
    if (error.response?.status === 429) {
      Toast.show({
        type: 'error',
        text1: 'Too Many Requests',
        text2: 'Please try again later.',
      });
      return Promise.reject(error);
    }

    // Handle Unauthorized (401) - Token refresh logic
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = await storageService.getRefreshToken();
        if (!refreshToken) {
          useAuthStore.getState().logout();
          return Promise.reject(error);
        }

        // Call refresh endpoint directly using axios to avoid circular dependency
        const refreshResponse = await axios.post(`${BASE_URL}/auth/refresh`, {
          refreshToken,
        });

        const newAccessToken = refreshResponse.data.data.accessToken;
        const newRefreshToken = refreshResponse.data.data.refreshToken;

        // Save new tokens
        await storageService.setRefreshToken(newRefreshToken);
        
        // Update user state if provided in refresh response
        if (refreshResponse.data.data.user) {
            useAuthStore.getState().setAuth(refreshResponse.data.data.user, newAccessToken);
        } else {
            // Alternatively, just update the token if the action supports it
            useAuthStore.setState({ accessToken: newAccessToken });
        }


        // Retry original request 
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
        
      } catch (refreshError) {
        // Refresh failed, logout user
        await storageService.removeRefreshToken();
        useAuthStore.getState().logout();
        return Promise.reject(refreshError);
      }
    }

    // Format error response
    if (error.response?.data?.message) {
       error.message = error.response.data.message;
    }

    return Promise.reject(error);
  }
);
