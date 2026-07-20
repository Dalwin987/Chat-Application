const Message = require('../model/message.js');         // path corrected
const Conversation = require('../model/conversation');
const User = require('../model/user');
const { cloudinary } = require('../utils/cloudinary.js');

// ─── Send a new message (text or image) ──────────────────
exports.sendMessage = async (req, res) => {
  try {
    const { conversationId, text } = req.body;
    let imageUrl = null;

    // Upload image if present
    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: "chat_images",
        width: 800,
        crop: "scale",
      });
      imageUrl = result.secure_url;
    }

    // Create message
    const newMessage = new Message({
      sender: req.user.id,
      conversation: conversationId,
      text: text || "",
      image: imageUrl,
      readBy: [req.user.id], // sender has read it
    });

    await newMessage.save();

    // Update conversation's lastMessage
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: newMessage._id,
    });

    // Populate sender details
    const populated = await Message.findById(newMessage._id)
      .populate("sender", "name profilePic");

    // ─── Real‑time broadcast via Socket.IO ──────────────
    const io = req.app.get('io');
    if (io) {
      io.to(conversationId).emit('newMessage', populated);
    }

    res.status(201).json(populated);
  } catch (err) {
    console.error('❌ sendMessage error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ─── Get all messages for a conversation ────────────────
exports.getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'name profilePic')
      .populate('readBy', 'name')
      .sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    console.error('❌ getMessages error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ─── Mark a message as read ─────────────────────────────
exports.markAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ msg: 'Message not found' });
    }

    if (!message.readBy.includes(req.user.id)) {
      message.readBy.push(req.user.id);
      await message.save();

      // Optionally emit a 'messageRead' event to the conversation
      const io = req.app.get('io');
      if (io) {
        io.to(message.conversation.toString()).emit('messageRead', {
          messageId: message._id,
          userId: req.user.id,
        });
      }
    }
    res.json({ success: true });
  } catch (err) {
    console.error('❌ markAsRead error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ─── Delete a message (sender only) ─────────────────────
exports.deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ msg: 'Message not found' });
    }

    // Check ownership
    if (message.sender.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'You can only delete your own messages' });
    }

    await Message.findByIdAndDelete(messageId);

    // Update conversation's lastMessage if this was the last
    const conversation = await Conversation.findById(message.conversation);
    if (conversation && conversation.lastMessage?.toString() === messageId) {
      const lastMsg = await Message.findOne({ conversation: message.conversation })
        .sort({ createdAt: -1 });
      conversation.lastMessage = lastMsg ? lastMsg._id : null;
      await conversation.save();
    }

    // Emit deletion event (optional)
    const io = req.app.get('io');
    if (io) {
      io.to(message.conversation.toString()).emit('messageDeleted', { messageId });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('❌ deleteMessage error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ─── Get total unread messages count ────────────────────
exports.getUnreadCount = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: { $in: [req.user.id] }
    });
    const convIds = conversations.map(c => c._id);

    const count = await Message.countDocuments({
      conversation: { $in: convIds },
      readBy: { $ne: req.user.id }   // messages not read by this user
    });

    res.json({ count });
  } catch (err) {
    console.error('❌ getUnreadCount error:', err);
    res.status(500).json({ error: err.message });
  }
};