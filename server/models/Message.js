const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    text: {
      type: String,
      trim: true,
      default: ''
    },
    room: {
      type: String,
      required: true,
      trim: true,
      default: 'general'
    },
    type: {
      type: String,
      enum: ['text', 'file', 'audio'],
      default: 'text'
    },
    fileUrl: { type: String, trim: true, default: '' },
    fileName: { type: String, trim: true, default: '' },
    fileType: { type: String, trim: true, default: '' },
    audioUrl: { type: String, trim: true, default: '' },
    audioDuration: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Message', messageSchema);


