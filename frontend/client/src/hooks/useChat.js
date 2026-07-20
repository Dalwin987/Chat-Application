import { useState, useEffect, useRef, useCallback } from 'react';
import io from 'socket.io-client';
import axios from 'axios';

// ─── Environment‑safe URL resolution ──────────────────────────
const getBackendUrl = () => {
  // default – change to your backend URL if different
  let url = 'http://localhost:5000';

  if (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL) {
    url = process.env.REACT_APP_API_URL;
  } else if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) {
    url = import.meta.env.VITE_API_URL;
  }
  return url;
};

const API_BASE = getBackendUrl();
const SOCKET_URL = API_BASE;

// ─── Custom hook ────────────────────────────────────────────────
export const useChat = (conversationId, userId, token) => {
  // ─── State ──────────────────────────────────────────────────
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const [isSending, setIsSending] = useState(false);

  const socketRef = useRef(null);
  const mounted = useRef(true);

  // ─── API helper ────────────────────────────────────────────
  const api = useCallback(
    () =>
      axios.create({
        baseURL: API_BASE,
        headers: { Authorization: `Bearer ${token}` },
      }),
    [token]
  );

  // ─── Fetch messages ────────────────────────────────────────
  const fetchMessages = useCallback(async () => {
    if (!conversationId || !token) return;
    try {
      const res = await api().get(`/api/messages/${conversationId}`);
      if (mounted.current) setMessages(res.data);
    } catch (err) {
      console.error('❌ fetchMessages error:', err.response?.data || err.message);
      setError('Could not load messages.');
    }
  }, [conversationId, token, api]);

  // ─── Fetch unread count ────────────────────────────────────
  const fetchUnreadCount = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api().get('/api/messages/unread/count');
      if (mounted.current) setUnreadCount(res.data.count);
    } catch (err) {
      console.error('❌ fetchUnreadCount error:', err.response?.data || err.message);
    }
  }, [token, api]);

  // ─── Socket connection ─────────────────────────────────────
  useEffect(() => {
    mounted.current = true;

    if (!conversationId || !userId || !token) {
      console.warn('⚠️ useChat: Missing required props');
      return;
    }

    // Initial data fetch
    fetchMessages();
    fetchUnreadCount();

    // Connect socket
    socketRef.current = io(SOCKET_URL, {
      query: { userId, conversationId },
      transports: ['websocket'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      forceNew: true,
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('🔗 Socket connected');
      setIsConnected(true);
      setError(null);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connect_error:', err.message);
      setIsConnected(false);
      setError('Connection lost. Retrying...');
    });

    socket.on('disconnect', () => {
      console.log('🔌 Socket disconnected');
      setIsConnected(false);
    });

    // ─── Real‑time events ──────────────────────────────────
    socket.on('newMessage', (newMsg) => {
      console.log('📨 newMessage received:', newMsg);
      setMessages((prev) => [...prev, newMsg]);
      // Auto‑mark as read if the message is from someone else
      if (newMsg.sender && newMsg.sender._id !== userId) {
        socket.emit('markAsRead', newMsg._id);
      }
      fetchUnreadCount();
    });

    socket.on('messageRead', ({ messageId, userId: readerId }) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg._id === messageId && !msg.readBy.includes(readerId)
            ? { ...msg, readBy: [...msg.readBy, readerId] }
            : msg
        )
      );
    });

    socket.on('messageDeleted', ({ messageId }) => {
      setMessages((prev) => prev.filter((msg) => msg._id !== messageId));
    });

    return () => {
      mounted.current = false;
      socket.off('connect');
      socket.off('connect_error');
      socket.off('disconnect');
      socket.off('newMessage');
      socket.off('messageRead');
      socket.off('messageDeleted');
      socket.disconnect();
    };
  }, [conversationId, userId, token, fetchMessages, fetchUnreadCount]);

  // ─── Send message ──────────────────────────────────────────
  const sendMessage = useCallback(
    async (text, imageFile = null) => {
      if ((!text || !text.trim()) && !imageFile) {
        console.warn('sendMessage called with empty content');
        return;
      }

      setIsSending(true);
      setError(null);

      const formData = new FormData();
      formData.append('conversationId', conversationId);
      formData.append('text', text || '');
      if (imageFile) formData.append('image', imageFile);

      try {
        const response = await axios.post(
          `${API_BASE}/api/messages`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data',
            },
          }
        );
        console.log('✅ Message sent:', response.data);
        // The server will emit 'newMessage' via socket – we wait for that.
        fetchUnreadCount();
        return response.data;
      } catch (err) {
        console.error('❌ sendMessage error:', err.response?.data || err.message);
        setError(err.response?.data?.error || 'Failed to send message.');
        throw err;
      } finally {
        setIsSending(false);
      }
    },
    [conversationId, token, fetchUnreadCount]
  );

  // ─── Mark as read ──────────────────────────────────────────
  const markAsRead = useCallback(
    async (messageId) => {
      if (!messageId) return;
      try {
        await api().put(`/api/messages/${messageId}/read`);
        // Update local state optimistically
        setMessages((prev) =>
          prev.map((msg) =>
            msg._id === messageId && !msg.readBy.includes(userId)
              ? { ...msg, readBy: [...msg.readBy, userId] }
              : msg
          )
        );
        fetchUnreadCount();
      } catch (err) {
        console.error('❌ markAsRead error:', err.response?.data || err.message);
      }
    },
    [api, userId, fetchUnreadCount]
  );

  // ─── Delete message ────────────────────────────────────────
  const deleteMessage = useCallback(
    async (messageId) => {
      if (!messageId) return;
      try {
        await api().delete(`/api/messages/${messageId}`);
        // Optimistically remove from state – socket will also sync
        setMessages((prev) => prev.filter((msg) => msg._id !== messageId));
      } catch (err) {
        console.error('❌ deleteMessage error:', err.response?.data || err.message);
        setError('Failed to delete message.');
      }
    },
    [api]
  );

  // ─── Expose ──────────────────────────────────────────────────
  return {
    messages,
    unreadCount,
    isConnected,
    error,
    isSending,
    sendMessage,
    markAsRead,
    deleteMessage,
    fetchMessages,
    fetchUnreadCount,
  };
};