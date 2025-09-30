// models/Message.js
import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  sender: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  content: { 
    type: String, 
    required: [true, 'Message content is required'],
    trim: true,
    maxlength: [1000, 'Message cannot exceed 1000 characters']
  },
  messageType: { 
    type: String, 
    enum: ['text', 'file', 'image'], 
    default: 'text' 
  },
  fileName: String,
  fileUrl: String,
  fileSize: Number,
  reactions: [{
    user: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User' 
    },
    emoji: { 
      type: String, 
      required: true 
    },
    createdAt: { 
      type: Date, 
      default: Date.now 
    }
  }],
  room: { 
    type: String, 
    default: 'general' 
  },
  editedAt: Date,
  isDeleted: { 
    type: Boolean, 
    default: false 
  }
}, { 
  timestamps: true 
});

messageSchema.index({ room: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });
messageSchema.index({ isDeleted: 1 });

const Message = mongoose.model('Message', messageSchema);

export default Message;