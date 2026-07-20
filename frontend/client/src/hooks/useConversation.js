import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

export const useConversations = () => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchConversations = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/conversations');
      setConversations(data);
    } catch (err) {
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  }, []);

  const createConversation = async (participantId) => {
    try {
      const { data } = await api.post('/conversations', { participantId });
      setConversations(prev => [data, ...prev]);
      return data;
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to create conversation');
      throw err;
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  return { conversations, loading, fetchConversations, createConversation };
};