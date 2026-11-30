import axios, { AxiosError } from 'axios';
import type { ApiResponse } from '../types';

let inMemoryAuthToken: string | null = null;

export function setApiToken(token: string | null) {
  inMemoryAuthToken = token;
}

export function getApiToken(): string | null {
  return inMemoryAuthToken;
}

export const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryAuthToken) {
    config.headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return config;
});

export interface ExtractedApiError {
  message: string;
  fieldErrors: Record<string, string[]>;
  status?: number;
}

export function extractApiError(err: unknown): ExtractedApiError {
  if (axios.isAxiosError(err)) {
    const axErr = err as AxiosError<ApiResponse<unknown>>;
    const status = axErr.response?.status;
    const data = axErr.response?.data;
    return {
      message: data?.message || axErr.message || 'Request failed',
      fieldErrors: data?.errors || {},
      status,
    };
  }
  if (err instanceof Error) {
    return { message: err.message, fieldErrors: {} };
  }
  return { message: 'An unexpected error occurred', fieldErrors: {} };
}
