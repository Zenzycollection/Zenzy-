
const express = require('express');
const crypto = require('crypto');
const protect = require('../middleware/adminAuth');
const Customer = require('../models/LoyaltyCustomer');

const router = express.Router();
const rewardOf = c => {
  let total = 0;
  for (const h of c?.history || [])
    total = h.type === 'REDEEM' ? 0 : total + (h.amount || 0);
  return Math.round(total * 0.1);
};

// Customer's card is public, but token is private and unguessable.
router.get('/card/:token', async (req, res) => {
  try {
        const key = String(req.params.token);
    if (/-zc\d+$/i.test(key)) return res.status(404).json({ error: 'Old link. Please scan the store QR again.' });
    const c = await Customer.findOne({
      $or: [{ slug: key.toLowerCase() }, { cardToken: key }]
    }).lean();

    if (!c) return res.status(404).json({
      error: 'Loyalty card not found.'
    });

    res.set('Cache-Control', 'no-store');

res.json({
    success: true,
  slug: await Customer.ensureSlug(c),
  name: c.name,
  stamps: c.stamps,
  totalPurchases: c.totalPurchases,
  totalRewards: c.totalRewards,
  rewardReady: c.stamps === 6,
  rewardAmount: rewardOf(c)
});
  } catch (e) {
    res.status(500).json({ error: 'Unable to load card.' });
  }
});

// Public customer purchase history using private reward card token
router.get('/history/:token', async (req, res) => {
  try {
    const key = String(req.params.token || '');

    if (!key || key.length > 150) {
      return res.status(400).json({
        error: 'Invalid reward card link.'
      });
    }

    const customer = await Customer.findOne({
      $or: [
        { slug: key.toLowerCase() },
        { cardToken: key }
      ]
    })
    .select('name stamps totalPurchases totalRewards history')
    .lean();

    if (!customer) {
      return res.status(404).json({
        error: 'Customer history not found.'
      });
    }

    const history = (customer.history || [])
      .map(item => ({
        type: item.type,
        amount: Number(item.amount || 0),
        description: item.description || '',
        createdAt: item.createdAt
      }))
      .sort((a, b) =>
        new Date(b.createdAt) - new Date(a.createdAt)
      );

    res.set('Cache-Control', 'no-store');

    return res.json({
      success: true,
      customer: {
        name: customer.name,
        stamps: customer.stamps,
        totalPurchases: customer.totalPurchases,
        totalRewards: customer.totalRewards
      },
      history
    });

  } catch (error) {
    console.error('Customer history:', error);

    return res.status(500).json({
      error: 'Unable to load purchase history.'
    });
  }
});

// Public QR registration / existing customer recognition
router.post('/join', async (req, res, next) => {
  return next();
  try {
    const name = String(req.body.name || '').trim();
    const phone = String(req.body.phone || '').replace(/\D/g, '');

    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({
        error: 'Enter a valid 10-digit mobile number.'
      });
    }

    // Recognise existing customer by mobile number.
    const existing = await Customer.findOne({ phone });

    if (existing) {
      return res.json({
        existing: true,
        message: 'Welcome back to ZENZY COLLECTION!',
        customer: {
          name: existing.name,
          stamps: existing.stamps,
          totalPurchases: existing.totalPurchases,
          totalRewards: existing.totalRewards,
          rewardReady: existing.stamps === 6,
          remaining: Math.max(0, 6 - existing.stamps)
        }
      });
    }

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        error: 'Please enter your name.'
      });
    }

    const customer = await Customer.create({
      name,
      phone
    });

    return res.status(201).json({
      existing: false,
      message: 'Welcome! Your ZENZY Rewards Card is ready.',
      customer: {
        name: customer.name,
        stamps: 0,
        totalPurchases: 0,
        totalRewards: 0,
        rewardReady: false,
        remaining: 6
      }
    });

  } catch (e) {
    if (e.code === 11000) {
      return res.status(409).json({
        error: 'Customer already registered. Please scan again.'
      });
    }

    console.error('Loyalty QR registration:', e);

    res.status(500).json({
      error: 'Registration failed. Please try again.'
    });
  }
});

// All remaining endpoints require admin login.


// Public customer registration and existing customer recognition
router.post('/join', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const phone = String(req.body.phone || '').replace(/\D/g, '');

    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({
        error: 'Enter a valid 10-digit mobile number.'
      });
    }

    let customer = await Customer.findOne({ phone });

    if (customer) {
      return res.json({
        success: true,
        existing: true,
        message: 'Welcome back to ZENZY COLLECTION!',
        cardUrl: '/rewards/' + await Customer.ensureSlug(customer),
        customer: {
          name: customer.name,
          stamps: customer.stamps,
          totalPurchases: customer.totalPurchases,
          totalRewards: customer.totalRewards,
          rewardReady: customer.stamps === 6,
          remaining: Math.max(0, 6 - customer.stamps)
        }
      });
    }

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        error: 'Please enter a valid name.'
      });
    }

    customer = await Customer.create({
      name,
      phone,
      stamps: 0,
      totalPurchases: 0,
      totalRewards: 0
    });

    return res.status(201).json({
      success: true,
      existing: false,
      message: 'Your ZENZY Rewards Card has been created!',
      cardUrl: '/rewards/' + await Customer.ensureSlug(customer),
      customer: {
        name: customer.name,
        stamps: 0,
        totalPurchases: 0,
        totalRewards: 0,
        rewardReady: false,
        remaining: 6
      }
    });

  } catch (e) {
    console.error('Customer loyalty registration:', e);

    if (e.code === 11000) {
      return res.status(409).json({
        error: 'Customer already exists. Please try again.'
      });
    }

    return res.status(500).json({
      error: 'Database saving failed. Please try again.'
    });
  }
});

router.use(protect);

// Admin: list customers
router.get('/admin/customers', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 60)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = q ? {
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { phone: { $regex: q } }
      ]
    } : {};

    const items = await Customer.find(filter)
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

res.json({ items: await Promise.all(items.map(async c => ({
      ...c, slug: await Customer.ensureSlug(c), rewardAmount: rewardOf(c)
    }))) });
  } catch (e) {
    res.status(500).json({ error: 'Unable to load customers.' });
  }
});

// Admin: register customer
router.post('/admin/customers', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const phone = String(req.body.phone || '').replace(/\D/g, '');

    if (name.length < 2 || name.length > 100)
      return res.status(400).json({ error: 'Enter a valid name.' });

    if (!/^[6-9]\d{9}$/.test(phone))
      return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' });

    let customer = await Customer.findOne({ phone });

    if (customer) {
      return res.json({
        message: 'Customer already registered.',
        item: customer
      });
    }

    customer = await Customer.create({ name, phone });

    res.status(201).json({
      message: 'Customer registered successfully.',
      item: customer
    });
  } catch (e) {
    if (e.code === 11000)
      return res.status(409).json({ error: 'Customer already exists.' });

    res.status(500).json({ error: 'Unable to register customer.' });
  }
});

// Admin: add one stamp for one completed purchase
router.post('/admin/:id/stamp', async (req, res) => {
  try {
    const amount = Number(req.body.amount);

    if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000)
      return res.status(400).json({ error: 'Enter a valid purchase amount.' });

    const when = req.body.date ? new Date(req.body.date) : new Date();
    if (isNaN(when.getTime()) || when.getTime() > Date.now() + 5 * 60000)
      return res.status(400).json({ error: 'Sahi date aur time chunein (aage ki date nahi).' });

    const item = await Customer.findOneAndUpdate(
      {
        _id: req.params.id,
        stamps: { $lt: 6 }
      },
      {
        $inc: { stamps: 1, totalPurchases: 1 },
        $push: {
          history: {
            type: 'STAMP',
            createdAt: when,
            amount,
            description: 'Purchase completed',
            createdBy: String(req.admin?.email || 'admin')
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!item) {
      const exists = await Customer.exists({ _id: req.params.id });

      return res.status(exists ? 409 : 404).json({
        error: exists
          ? 'Six stamps already completed. Redeem the reward first.'
          : 'Customer not found.'
      });
    }

    res.json({
      message: item.stamps === 6
        ? 'Congratulations! ₹' + rewardOf(item) + ' reward unlocked.'
        : 'Stamp added successfully.',
      item
    });
  } catch (e) {
    res.status(500).json({ error: 'Unable to add stamp.' });
  }
});

// Admin: redeem ₹100 reward
router.post('/admin/:id/redeem', async (req, res) => {
  try {
    const amount = rewardOf(await Customer.findById(req.params.id).lean());
    const item = await Customer.findOneAndUpdate(
      {
        _id: req.params.id,
        stamps: 6
      },
      {
        $set: { stamps: 0 },
        $inc: { totalRewards: 1 },
        $push: {
          history: {
            type: 'REDEEM',
            amount,
            description: '10% discount redeemed',
            createdBy: String(req.admin?.email || 'admin')
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(409).json({
        error: 'Reward is not available or has already been redeemed.'
      });
    }

    res.json({
      message: '₹' + amount + ' discount redeemed. New stamp cycle started.',
      item
    });
  } catch (e) {
    res.status(500).json({ error: 'Unable to redeem reward.' });
  }
});

// Admin: delete customer
router.delete('/admin/:id', async (req, res) => {
  try {
    const item = await Customer.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ error: 'Customer not found.' });
    res.json({ message: 'Customer deleted.' });
  } catch (e) {
    res.status(500).json({ error: 'Unable to delete customer.' });
  }
});

// Admin: customer purchase history
router.get('/admin/:id/history', async (req, res) => {
  try {
    const item = await Customer.findById(req.params.id)
      .select('name phone stamps totalPurchases totalRewards history')
      .lean();

    if (!item) return res.status(404).json({
      error: 'Customer not found.'
    });

    res.json(item);
  } catch (e) {
    res.status(500).json({ error: 'Unable to load history.' });
  }
});

module.exports = router;
