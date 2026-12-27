const express = require('express');
const mongoose = require('mongoose');

const protect = require('../middleware/adminAuth');
const Costing = require('../models/ProductCosting');
const { Product, Expense } = require('../models/Business');

const router = express.Router();

router.use(protect);

const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
const ceil = n => Math.ceil(n * 100) / 100;

function number(value, fallback = 0) {
  if (value === '' || value === undefined || value === null)
    return fallback;

  const n = Number(value);

  if (!Number.isFinite(n) || n < 0 || n > 100000000)
    throw new Error('Invalid numeric input.');

  return n;
}

function calculate(b, product) {
  const fields = [
    'purchasePrice', 'quantity',
    'transport', 'loading', 'travel', 'otherBatchCost',
    'rent', 'salaries', 'electricity', 'marketing',
    'team', 'internet', 'maintenance', 'otherMonthly',
    'expectedMonthlyUnits', 'packaging', 'otherUnitCost',
    'feePercent', 'marginPercent', 'minimumMargin',
    'discountPercent', 'gstRate', 'purchaseTaxCost'
  ];

  const d = {};

  fields.forEach(k => {
    d[k] = number(b[k]);
  });

  if (!Number.isInteger(d.quantity) || d.quantity <= 0)
    throw new Error('Enter valid purchase quantity.');

  if (!Number.isInteger(d.expectedMonthlyUnits) ||
      d.expectedMonthlyUnits <= 0)
    throw new Error('Enter expected monthly sales quantity.');

  if (d.purchasePrice <= 0)
    throw new Error('Purchase price must be greater than zero.');

  if (d.marginPercent + d.feePercent >= 100 ||
      d.minimumMargin + d.feePercent >= 100 ||
      d.discountPercent >= 100 ||
      d.gstRate > 100)
    throw new Error('Invalid margin, fee, GST or discount.');

  if (d.minimumMargin > d.marginPercent)
    throw new Error('Minimum margin cannot exceed target margin.');

  const batchExpenses =
    d.transport + d.loading + d.travel + d.otherBatchCost;

  const monthlyExpenses =
    d.rent + d.salaries + d.electricity + d.marketing +
    d.team + d.internet + d.maintenance + d.otherMonthly;

  const landedCost =
    d.purchasePrice + d.purchaseTaxCost +
    batchExpenses / d.quantity;

  const overheadPerUnit =
    monthlyExpenses / d.expectedMonthlyUnits;

  const fullCost =
    landedCost + overheadPerUnit +
    d.packaging + d.otherUnitCost;

  const priceFor = margin =>
    ceil(fullCost / (1 - (margin + d.feePercent) / 100));

  const breakEvenPrice = priceFor(0);
  const minimumPrice = priceFor(d.minimumMargin);
  const recommendedPrice = priceFor(d.marginPercent);

  const listPrice = ceil(
    recommendedPrice / (1 - d.discountPercent / 100)
  );

  const profitPerUnit = round(
    recommendedPrice * (1 - d.feePercent / 100) - fullCost
  );

  return {
    ...d,
    product: product._id,
        productName: product.name,
    quality: b.quality,
    sku: product.sku,
    category: product.category,
    landedCost: round(landedCost),
    overheadPerUnit: round(overheadPerUnit),
    fullCost: round(fullCost),
    breakEvenPrice,
    minimumPrice,
    recommendedPrice,
    listPrice,
    profitPerUnit,
    notes: String(b.notes || '').slice(0, 1000)
  };
}

router.get('/', async (req, res) => {
  try {
    const items = await Costing.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.json({ items });
  } catch (e) {
    res.status(500).json({ error: 'Unable to load costing history.' });
  }
});

router.post('/', async (req, res) => {
  try {
        const b = req.body || {};

    if (!['Quality 1', 'Quality 2'].includes(b.quality)) {
      return res.status(400).json({
        error: 'Select a valid product quality.'
      });
    }

    if (!mongoose.isValidObjectId(b.product))
      return res.status(400).json({ error: 'Select a valid product.' });

    const product = await Product.findOne({
      _id: b.product,
      active: true
    });

    if (!product)
      return res.status(404).json({ error: 'Product not found.' });

    const result = calculate(b, product);

    const item = await Costing.create({
      ...result,
      createdBy: String(req.admin?.email || req.admin?.role || 'admin')
    });

    res.status(201).json({ item });

  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

module.exports = router;
