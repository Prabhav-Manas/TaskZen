const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  refreshTokenHash: {
    type: String,
    required: true
  },

  absoluteExpiresAt: {
    type: Date,
    required: true,
    index: true
  },

  isRevoked: {
    type: Boolean,
    default: false
  },

  revokedAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

module.exports = mongoose.model('Session', sessionSchema);