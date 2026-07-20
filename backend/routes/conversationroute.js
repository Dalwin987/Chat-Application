const express = require('express');
const {
  getConversations,
  createConversation,
  getConversationById,
  deleteConversation
} = require('../controllers/conversationcontroler.js');
const auth = require('../middleware/auth.js');
const router = express.Router();

// Get all conversations for the logged-in user
router.get('/', auth, getConversations);

// Create a new conversation (1-on-1 or group)
router.post('/', auth, createConversation);

// Get a specific conversation by ID
router.get('/:id', auth, getConversationById);

// Delete a conversation (only if user is admin for groups)
router.delete('/:id', auth, deleteConversation);

module.exports = router;