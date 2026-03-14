const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const Message = require('../models/Message');
const { authMiddleware } = require('../utils/auth');

router.get('/', authMiddleware, async (req, res) => {
  try {
    const room = req.query.room || 'general';

    const messages = await Message.find({ room })
      .sort({ createdAt: 1 })
      .populate('sender', 'username');

    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

const FILE_DIR = path.join(__dirname, '..', 'uploads', 'files');
const AUDIO_DIR = path.join(__dirname, '..', 'uploads', 'audio');

if (!fs.existsSync(FILE_DIR)) {
  fs.mkdirSync(FILE_DIR, { recursive: true });
}
if (!fs.existsSync(AUDIO_DIR)) {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
}

const fileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.mimetype.startsWith('audio/')) {
      cb(null, AUDIO_DIR);
    } else {
      cb(null, FILE_DIR);
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    const safeName = file.fieldname + '-' + Date.now() + ext.toLowerCase();
    cb(null, safeName);
  }
});

const upload = multer({
  storage: fileStorage,
  limits: { fileSize: 10 * 1024 * 1024 }
});

router.post(
  '/file',
  authMiddleware,
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      const room = (req.body.room || 'general').trim() || 'general';
      const isAudio = req.file.mimetype.startsWith('audio/');

      const relativePath = isAudio
        ? `/uploads/audio/${req.file.filename}`
        : `/uploads/files/${req.file.filename}`;

      const doc = {
        sender: req.user.id,
        room,
        type: isAudio ? 'audio' : 'file'
      };

      if (isAudio) {
        doc.audioUrl = relativePath;
        if (req.body.duration) {
          const dur = Number(req.body.duration);
          if (!Number.isNaN(dur)) doc.audioDuration = dur;
        }
      } else {
        doc.fileUrl = relativePath;
        doc.fileName = req.file.originalname;
        doc.fileType = req.file.mimetype;
        doc.text = req.body.text || '';
      }

      const message = await Message.create(doc);
      const populated = await message.populate('sender', 'username');

      const io = req.app.get('io');
      if (io) {
        io.to(room).emit('new_message', populated);
      }

      res.json(populated);
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

module.exports = router;

