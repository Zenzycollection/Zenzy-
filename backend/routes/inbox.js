const router = require('express').Router();
const adminAuth = require('../middleware/adminAuth');
const { Order, Message } = require('../models/Inbox');

router.use(adminAuth);

router.get('/', async (req, res, next) => {
  try {
    const [orders, messages] = await Promise.all([
      Order.find().sort({ createdAt: -1 }).limit(300).lean(),
      Message.find().sort({ createdAt: -1 }).limit(300).lean()
    ]);
    res.json({ orders, messages });
  } catch (e) { next(e); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const item = await Order.findByIdAndUpdate(req.params.id, { $set: { status: req.body.status } }, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ error: 'Order not found.' });
    res.json(item);
  } catch (e) { next(e); }
});

module.exports = router;
