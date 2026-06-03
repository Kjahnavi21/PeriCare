import { useAuth } from '@clerk/clerk-expo';
import { useCallback } from 'react';
import { API_BASE_URL, getAuthHeaders } from '../config/api';

/**
 * Returns a fetch function that adds the Clerk session token to requests.
 * Use for all authenticated API calls (logs, cycle, plant, reports, chat).
 */
export function useAuthFetch() {
  const { getToken } = useAuth();

  const authFetch = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const token = await getToken();
      const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
      const headers = {
        ...getAuthHeaders(token),
        ...(options.headers as Record<string, string>),
      };
      
      try {
        const response = await fetch(url, { ...options, headers });
        
        // Check if response is actually JSON before trying to parse
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          // If not JSON, read as text to see what we got
          const text = await response.text();
          throw new Error(`Expected JSON but got ${contentType}. Response: ${text.substring(0, 100)}`);
        }
        
        return response;
      } catch (error: any) {
        // If it's a network error, provide helpful message
        if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
          throw new Error(`Cannot connect to backend at ${API_BASE_URL}. Make sure the backend server is running on port 5000.`);
        }
        throw error;
      }
    },
    [getToken]
  );

  return { authFetch, API_BASE_URL };
}
