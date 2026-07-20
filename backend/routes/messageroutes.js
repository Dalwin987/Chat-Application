// backend/routes/messageroutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { upload } = require('../utils/cloudinary');   // 👈 destructure upload
const {
  sendMessage,
  getMessages,
  markAsRead,
  deleteMessage,
  getUnreadCount
} = require('../controllers/messageController');

// All routes require authentication
router.use(auth);

// ─── SPECIFIC routes FIRST ──────────────────────────────
router.get('/unread/count', getUnreadCount);   // must come before /:conversationId

// ─── PARAMETERIZED routes AFTER ─────────────────────────
router.get('/:conversationId', getMessages);
router.post('/', upload.single('image'), sendMessage);   // upload is now defined
router.put('/:messageId/read', markAsRead);
router.delete('/:messageId', deleteMessage);

module.exports = router;