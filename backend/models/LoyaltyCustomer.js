
const mongoose = require('mongoose');
const crypto = require('crypto');

const makeSlug = async name => {
  const first = String(name || '').trim().split(/\s+/)[0]
    .toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'zenzy';
  const r = await mongoose.connection.collection('counters').findOneAndUpdate(
    { _id: 'loyalty' },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  const seq = r.value ? r.value.seq : r.seq;
  return first + '-zc' + String(seq).padStart(4, '0');
};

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
    slug: {
    type: String,
    unique: true,
        sparse: true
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

// पुराने customers के लिए पहली बार में छोटा link बनाता है
schema.pre('save', async function () {
  if (this.isNew && !this.slug) this.slug = await makeSlug(this.name);
});

schema.statics.ensureSlug = async function (c) {
  if (/-zc\d+$/.test(c.slug || '')) return c.slug;
  await this.updateOne(
    { _id: c._id, slug: c.slug || { $exists: false } },
    { $set: { slug: await makeSlug(c.name) } },
    { timestamps: false }
  );
  const saved = await this.findById(c._id).select('slug').lean();
  return saved?.slug || c.cardToken;
};
module.exports =
  mongoose.models.LoyaltyCustomer ||
  mongoose.model('LoyaltyCustomer', schema);
