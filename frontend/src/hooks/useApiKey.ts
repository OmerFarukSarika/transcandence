import { useState } from 'react';
import { api } from '../lib/api';

export function useApiKey() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateApiKey = async (endpoint: string = '/users/me/api-key') => {
    setLoading(true);
    setError(null);
    try {
      // You mentioned backend already checks if mail is verified and returns the key.
      const res = await api.post(endpoint);
      const generatedKey = res.data?.api_key || res.data?.apiKey || (typeof res.data === 'string' ? res.data : null); 
      if (generatedKey) {
        setApiKey(generatedKey);
        return generatedKey;
      }
      return null;
    } catch (err: any) {
      console.error('Failed to generate API Key:', err);
      setError(err?.response?.data?.message || 'Failed to generate API Key');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const clearApiKey = () => setApiKey(null);

  return { apiKey, loading, error, generateApiKey, clearApiKey };
}
