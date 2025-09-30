// controllers/messageController.js
import Message from '../models/Message.js';

export const getMessages = async (req, res) => {
  try {
    const { room } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const messages = await Message.find({ 
      room,
      isDeleted: false 
    })
      .populate('sender', 'username avatar isOnline')
      .populate('reactions.user', 'username')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    const reversedMessages = messages.reverse();

    const totalMessages = await Message.countDocuments({ 
      room, 
      isDeleted: false 
    });

    res.json({
      messages: reversedMessages,
      pagination: {
        page,
        limit,
        total: totalMessages,
        hasMore: skip + messages.length < totalMessages
      }
    });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch messages',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const createMessage = async (req, res) => {
  try {
    const { content, messageType, fileName, fileUrl, room } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ 
        message: 'Message content is required' 
      });
    }

    const message = new Message({
      sender: req.user._id,
      content: content.trim(),
      messageType: messageType || 'text',
      fileName,
      fileUrl,
      room: room || 'general'
    });

    await message.save();
    await message.populate('sender', 'username avatar isOnline');

    console.log(`💬 New message created in ${room || 'general'}: ${req.user.username}`);

    res.status(201).json({
      message: 'Message sent successfully',
      data: message
    });

  } catch (error) {
    console.error('Create message error:', error);
    res.status(500).json({ 
      message: 'Failed to send message',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ 
        message: 'Message not found' 
      });
    }

    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        message: 'You can only delete your own messages' 
      });
    }

    message.isDeleted = true;
    await message.save();

    console.log(`🗑️ Message deleted by ${req.user.username}`);

    res.json({ 
      message: 'Message deleted successfully' 
    });

  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ 
      message: 'Failed to delete message',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};