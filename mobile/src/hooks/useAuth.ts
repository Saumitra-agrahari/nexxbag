import { useMutation } from '@tanstack/react-query';
import { authApi } from '../api/auth.api';
import { useAuthStore } from '../store/auth.store';
import { storageService } from '../services/storage.service';
import Toast from 'react-native-toast-message';

export const useAuth = () => {
  const setAuth = useAuthStore((state) => state.setAuth);
  const logoutState = useAuthStore((state) => state.logout);

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: async (data: any) => {
      const { user, accessToken, refreshToken } = data.data;
      
      // Store refresh token securely
      await storageService.setRefreshToken(refreshToken);
      
      // Update global auth state
      setAuth(user, accessToken);
      
      Toast.show({
        type: 'success',
        text1: 'Login Successful',
        text2: `Welcome back, ${user.fullName}!`,
      });
    },
    onError: (error: any) => {
      Toast.show({
        type: 'error',
        text1: 'Login Failed',
        text2: error.message || 'Invalid credentials.',
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: async (data: any) => {
      // API might auto-login or just return success
      // If it returns tokens:
      if (data.data?.accessToken) {
        const { user, accessToken, refreshToken } = data.data;
        await storageService.setRefreshToken(refreshToken);
        setAuth(user, accessToken);
      }
      
      Toast.show({
        type: 'success',
        text1: 'Registration Successful',
        text2: 'Welcome to Smart Bag-Pack!',
      });
    },
    onError: (error: any) => {
      Toast.show({
        type: 'error',
        text1: 'Registration Failed',
        text2: error.message || 'Could not create account.',
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const refreshToken = await storageService.getRefreshToken();
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    },
    onSettled: async () => {
      await storageService.removeRefreshToken();
      logoutState();
    },
  });

  return {
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    
    register: registerMutation.mutateAsync,
    isRegistering: registerMutation.isPending,
    
    logout: logoutMutation.mutateAsync,
    isLoggingOut: logoutMutation.isPending,
  };
};
