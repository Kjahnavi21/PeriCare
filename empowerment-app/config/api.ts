/**
 * Backend base URL. 
 * - Production: Set EXPO_PUBLIC_API_URL environment variable (e.g., https://peri-production.up.railway.app)
 * - Local: http://localhost:5000 or http://127.0.0.1:5000
 */
const getApiBaseUrl = () => {
  // Check for environment variable first (for production/Vercel)
  // In Expo web, env vars are embedded at build time
  const envApiUrl = typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL 
    ? process.env.EXPO_PUBLIC_API_URL
    : null;
  
  if (envApiUrl) {
    return envApiUrl;
  }
  
  // Production fallback: if we're on Vercel (not localhost), use Railway backend
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    // If deployed on Vercel (vercel.app domain), use Railway backend
    if (hostname.includes('vercel.app') || hostname.includes('vercel.com')) {
      return 'https://peri-production.up.railway.app';
    }
    // For localhost development
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://127.0.0.1:5000';
    }
  }
  
  // Default to localhost for local development
  return 'http://localhost:5000';
};

export const API_BASE_URL = getApiBaseUrl();

export function getAuthHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}
