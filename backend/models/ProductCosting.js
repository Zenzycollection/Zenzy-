const mongoose = require('mongoose');

const ProductCostingSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BusinessProduct',
    required: true,
    index: true
  },

    productName: String,

  quality: {
    type: String,
    enum: ['Quality 1', 'Quality 2'],
    default: 'Quality 1'
  },
  sku: String,
  category: String,

  purchasePrice: Number,
  quantity: Number,

  transport: Number,
  loading: Number,
  travel: Number,
  otherBatchCost: Number,

  rent: Number,
  salaries: Number,
  electricity: Number,
  marketing: Number,
  team: Number,
  internet: Number,
  maintenance: Number,
  otherMonthly: Number,

  expectedMonthlyUnits: Number,

  packaging: Number,
  otherUnitCost: Number,

  feePercent: Number,
  marginPercent: Number,
  minimumMargin: Number,
  discountPercent: Number,

  gstRate: Number,
  purchaseTaxCost: Number,

  landedCost: Number,
  overheadPerUnit: Number,
  fullCost: Number,

  breakEvenPrice: Number,
  minimumPrice: Number,
  recommendedPrice: Number,
  listPrice: Number,
  profitPerUnit: Number,

  notes: {
    type: String,
    default: '',
    maxlength: 1000
  },

  createdBy: String

}, {
  timestamps: true
});

module.exports =
  mongoose.models.ProductCosting ||
  mongoose.model('ProductCosting', ProductCostingSchema);
