const Conversation = require('../model/Conversation.js');
const User = require('../model/user.js');
const Message = require('../model/message.js');

// Get all conversations of the logged-in user, populated with participants and lastMessage
exports.getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: { $in: [req.user.id] }
    })
      .populate('participants', 'name profilePic email online lastSeen')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'name profilePic' }
      })
      .sort({ updatedAt: -1 });
    res.json(conversations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Create a new conversation (1-on-1 by default)
exports.createConversation = async (req, res) => {
  try {
    const { participantId, isGroup, groupName } = req.body;

    if (!isGroup) {
      // Check if a conversation already exists between these two users
      const existing = await Conversation.findOne({
        isGroup: false,
        participants: { $all: [req.user.id, participantId], $size: 2 }
      });
      if (existing) return res.status(400).json({ msg: 'Conversation already exists' });
    }

    const conversation = new Conversation({
      participants: isGroup ? [req.user.id, ...participantId] : [req.user.id, participantId],
      isGroup: isGroup || false,
      groupName: isGroup ? groupName : undefined,
      groupAdmin: isGroup ? req.user.id : undefined
    });

    await conversation.save();
    const populated = await conversation.populate('participants', 'name profilePic email');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get a single conversation by ID
exports.getConversationById = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id)
      .populate('participants', 'name profilePic email online lastSeen')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'name profilePic' }
      });
    if (!conversation) return res.status(404).json({ msg: 'Conversation not found' });
    // Check if user is a participant
    if (!conversation.participants.some(p => p._id.toString() === req.user.id)) {
      return res.status(403).json({ msg: 'Not authorized' });
    }
    res.json(conversation);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Delete a conversation (only if user is admin for groups)
exports.deleteConversation = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ msg: 'Conversation not found' });

    // For group: only admin can delete
    if (conversation.isGroup && conversation.groupAdmin.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Only group admin can delete this conversation' });
    }
    // For 1-on-1: either participant can delete (we'll allow both)
    if (!conversation.participants.includes(req.user.id)) {
      return res.status(403).json({ msg: 'Not a participant' });
    }

    await Conversation.findByIdAndDelete(req.params.id);
    // Also delete all messages in this conversation
    await Message.deleteMany({ conversation: req.params.id });
    res.json({ msg: 'Conversation deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};