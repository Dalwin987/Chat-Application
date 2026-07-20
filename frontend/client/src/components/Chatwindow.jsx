import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../hooks/useChat';

const ChatWindow = ({ conversationId, userId, token }) => {
  const [inputText, setInputText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messageContainerRef = useRef(null);

  // ─── Use the chat hook ────────────────────────────────────
  const {
    messages,
    unreadCount,
    isConnected,
    error,
    isSending,
    sendMessage,
    markAsRead,
  } = useChat(conversationId, userId, token);

  // ─── Auto‑scroll to bottom ──────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ─── Read receipts via IntersectionObserver ──────────────
  useEffect(() => {
    const container = messageContainerRef.current;
    if (!container) return;

    const unreadElements = container.querySelectorAll('[data-message-id]');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const msgId = entry.target.dataset.messageId;
            const msg = messages.find((m) => m._id === msgId);
            if (
              msg &&
              msg.sender &&
              msg.sender._id !== userId &&
              !msg.readBy.includes(userId)
            ) {
              markAsRead(msgId);
            }
          }
        });
      },
      { threshold: 0.5 }
    );

    unreadElements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [messages, userId, markAsRead]);

  // ─── Send handler ─────────────────────────────────────────
  const handleSend = async (e) => {
    e.preventDefault();
    if ((!inputText.trim() && !imageFile) || isSending) return;

    try {
      await sendMessage(inputText, imageFile);
      setInputText('');
      setImageFile(null);
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      // error already handled in the hook
    }
  };

  // ─── File handling ────────────────────────────────────────
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ─── Keyboard shortcut ────────────────────────────────────
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  // ─── Render ──────────────────────────────────────────────
  return (
    <div style={styles.container}>
      {/* ─── Header ────────────────────────────────────────── */}
      <div style={styles.header}>
        <span>💬 Chat</span>
        <span style={styles.status}>
          {isConnected ? '🟢 Online' : '🔴 Offline'}
        </span>
        <span>📬 Unread: {unreadCount}</span>
      </div>

      {/* ─── Error banner ──────────────────────────────────── */}
      {error && (
        <div style={styles.errorBanner}>
          <span>⚠️ {error}</span>
          <button onClick={() => window.location.reload()} style={styles.retryBtn}>
            Retry
          </button>
        </div>
      )}

      {/* ─── Messages ──────────────────────────────────────── */}
      <div style={styles.messageArea} ref={messageContainerRef}>
        {messages.length === 0 && !error && (
          <div style={styles.emptyState}>✨ No messages yet. Say hello!</div>
        )}

        {messages.map((msg) => {
          const isMine = msg.sender?._id === userId;
          const readByOthers = (msg.readBy || []).filter((id) => id !== userId);
          const isRead = readByOthers.length > 0;

          return (
            <div
              key={msg._id}
              data-message-id={msg._id}
              style={{
                ...styles.messageBubble,
                alignSelf: isMine ? 'flex-end' : 'flex-start',
                backgroundColor: isMine ? '#dcf8c6' : '#fff',
              }}
            >
              {!isMine && (
                <strong style={styles.senderName}>
                  {msg.sender?.name || 'Unknown'}
                </strong>
              )}
              {msg.text && <p style={styles.messageText}>{msg.text}</p>}
              {msg.image && (
                <img
                  src={msg.image}
                  alt="attachment"
                  style={styles.attachmentImage}
                />
              )}
              <div style={styles.messageFooter}>
                <small style={styles.timestamp}>
                  {new Date(msg.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </small>
                {isMine && (
                  <small style={{ color: isRead ? '#34b7f1' : '#999' }}>
                    {isRead ? '✓✓ Read' : '✓ Sent'}
                  </small>
                )}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* ─── Image preview ──────────────────────────────────── */}
      {imagePreview && (
        <div style={styles.previewContainer}>
          <img src={imagePreview} alt="preview" style={styles.previewImage} />
          <button onClick={removeImage} style={styles.removeBtn}>✕</button>
        </div>
      )}

      {/* ─── Input form ────────────────────────────────────── */}
      <form onSubmit={handleSend} style={styles.inputForm}>
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          style={styles.input}
          disabled={!isConnected || isSending}
        />
        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleFileChange}
          style={{ display: 'none' }}
          id="image-upload"
        />
        <label htmlFor="image-upload" style={styles.fileLabel}>
          📎
        </label>
        <button
          type="submit"
          disabled={!isConnected || isSending || (!inputText.trim() && !imageFile)}
          style={styles.button}
        >
          {isSending ? '⏳ Sending...' : 'Send'}
        </button>
      </form>
    </div>
  );
};

// ─── Styles ────────────────────────────────────────────────────
const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: '400px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    overflow: 'hidden',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    background: '#fff',
  },
  header: {
    padding: '12px 16px',
    background: '#f5f5f5',
    borderBottom: '1px solid #ddd',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontWeight: 500,
  },
  status: { fontSize: '0.85rem' },
  errorBanner: {
    background: '#fee',
    color: '#c00',
    padding: '8px 12px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.9rem',
    borderBottom: '1px solid #fcc',
  },
  retryBtn: {
    background: '#007bff',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    padding: '4px 12px',
    cursor: 'pointer',
    fontSize: '0.8rem',
  },
  messageArea: {
    flex: 1,
    padding: '12px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    background: '#e5ddd5',
  },
  emptyState: {
    textAlign: 'center',
    color: '#888',
    margin: 'auto',
    fontSize: '1.1rem',
  },
  messageBubble: {
    maxWidth: '70%',
    padding: '8px 14px',
    borderRadius: '18px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
    wordWrap: 'break-word',
  },
  senderName: {
    display: 'block',
    fontSize: '0.8rem',
    color: '#075e54',
    marginBottom: '2px',
  },
  messageText: {
    margin: '4px 0',
    fontSize: '0.95rem',
    lineHeight: 1.4,
  },
  attachmentImage: {
    maxWidth: '200px',
    maxHeight: '200px',
    borderRadius: '8px',
    marginTop: '4px',
    display: 'block',
  },
  messageFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '4px',
    gap: '8px',
  },
  timestamp: {
    color: '#888',
    fontSize: '0.7rem',
  },
  inputForm: {
    display: 'flex',
    padding: '10px',
    borderTop: '1px solid #ddd',
    background: '#fff',
    alignItems: 'center',
    gap: '8px',
  },
  input: {
    flex: 1,
    padding: '10px 14px',
    borderRadius: '24px',
    border: '1px solid #ccc',
    outline: 'none',
    fontSize: '0.95rem',
  },
  fileLabel: {
    fontSize: '1.5rem',
    cursor: 'pointer',
    opacity: 0.7,
    transition: 'opacity 0.2s',
  },
  button: {
    padding: '10px 20px',
    borderRadius: '24px',
    border: 'none',
    background: '#007bff',
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: '0.95rem',
    transition: 'background 0.2s',
  },
  previewContainer: {
    position: 'relative',
    padding: '8px 12px',
    background: '#f0f0f0',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    borderTop: '1px solid #ddd',
  },
  previewImage: {
    maxHeight: '60px',
    borderRadius: '6px',
  },
  removeBtn: {
    background: 'red',
    color: 'white',
    border: 'none',
    borderRadius: '50%',
    width: '24px',
    height: '24px',
    cursor: 'pointer',
    fontSize: '14px',
    lineHeight: '24px',
    textAlign: 'center',
    padding: 0,
  },
};

export default ChatWindow;