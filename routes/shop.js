const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const { validateObjectId, validatePagination } = require('../middleware/validation');
const {
  createShop,
  updateShop,
  getAllShops,
  getAllShopsWithProducts,
  getShopById,
  deleteShop
} = require('../controllers/shopController');

const router = express.Router();

// Validation rules
const shopValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Shop name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('address')
    .trim()
    .notEmpty()
    .withMessage('Address is required'),
  body('phone')
    .matches(/^[0-9]{10}$/)
    .withMessage('Phone number must be 10 digits')
];

const shopUpdateValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Shop name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('address')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Address cannot be empty'),
  body('phone')
    .optional()
    .matches(/^[0-9]{10}$/)
    .withMessage('Phone number must be 10 digits')
];

// Routes (all protected)
router.post('/', auth, shopValidation, createShop);
router.put('/:id', auth, validateObjectId, shopUpdateValidation, updateShop);
router.get('/', auth, validatePagination, getAllShops);
router.get('/with-products', auth, getAllShopsWithProducts);
router.get('/:id', auth, validateObjectId, getShopById);
router.delete('/:id', auth, validateObjectId, deleteShop);

module.exports = router;
