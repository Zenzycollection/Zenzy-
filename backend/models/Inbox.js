const mongoose = require('mongoose');

const Order = mongoose.models.ShopOrder || mongoose.model('ShopOrder', new mongoose.Schema({
  orderId: { type: String, unique: true },
  customer: { name: String, email: String, phone: String, address: String },
  items: [{ id: String, name: String, size: String, qty: Number, price: Number }],
  total: Number,
  status: { type: String, enum: ['NEW', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'], default: 'NEW' }
}, { timestamps: true }));

const Message = mongoose.models.ContactMessage || mongoose.model('ContactMessage', new mongoose.Schema({
  name: String, email: String, message: String
}, { timestamps: true }));

module.exports = { Order, Message };
