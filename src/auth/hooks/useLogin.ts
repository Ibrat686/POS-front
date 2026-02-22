import { useState } from 'react';
import { AuthService } from '../services/authService';
import { LoginSchema } from '../schemas';
import type { LoginFormValues } from '../schemas';

interface UseLoginResult {
  login: (values: LoginFormValues) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export function useLogin(): UseLoginResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (values: LoginFormValues) => {
    // Validate before sending
    const parsed = LoginSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? 'Validation error');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await AuthService.login(parsed.data);
    } catch (e: unknown) {
      const axiosError = e as { response?: { data?: { error?: string }; status?: number } };
      if (axiosError?.response?.status === 401) {
        setError('Invalid email or password');
      } else if (axiosError?.response?.status === 422) {
        setError(axiosError.response.data?.error ?? 'Validation error');
      } else {
        setError('Connection error. Please check your network.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return { login, isLoading, error };
}
