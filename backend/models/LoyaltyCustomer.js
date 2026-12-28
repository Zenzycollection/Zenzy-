
const mongoose = require('mongoose');
const crypto = require('crypto');

const schema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  phone: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  cardToken: {
    type: String,
    unique: true,
    default: () => crypto.randomBytes(24).toString('hex')
  },
  stamps: {
    type: Number,
    default: 0,
    min: 0,
    max: 6
  },
  totalPurchases: {
    type: Number,
    default: 0
  },
  totalRewards: {
    type: Number,
    default: 0
  },
  history: [{
    type: {
      type: String,
      enum: ['STAMP', 'REDEEM']
    },
    amount: {
      type: Number,
      default: 0
    },
    description: String,
    createdAt: {
      type: Date,
      default: Date.now
    },
    createdBy: String
  }]
}, { timestamps: true });

schema.index({ createdAt: -1 });

module.exports =
  mongoose.models.LoyaltyCustomer ||
  mongoose.model('LoyaltyCustomer', schema);
