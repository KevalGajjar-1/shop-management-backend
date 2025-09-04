const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const {
  createProduct,
  updateProduct,
  getProductsByShop,
  getProductById,
  deleteProduct,
  getAllProducts
} = require('../controllers/productController');

const router = express.Router();

// Validation rules
const productValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Product name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('price')
    .isNumeric()
    .custom(value => {
      if (value < 0) {
        throw new Error('Price must be a positive number');
      }
      return true;
    }),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required'),
  body('stock')
    .isInt({ min: 0 })
    .withMessage('Stock must be a non-negative integer'),
  body('shop')
    .isMongoId()
    .withMessage('Valid shop ID is required')
];

const productUpdateValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Product name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('price')
    .optional()
    .isNumeric()
    .custom(value => {
      if (value < 0) {
        throw new Error('Price must be a positive number');
      }
      return true;
    }),
  body('category')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty'),
  body('stock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Stock must be a non-negative integer')
];

// Routes (all protected)
router.post('/', auth, productValidation, createProduct);
router.put('/:id', auth, productUpdateValidation, updateProduct);
router.get('/', auth, getAllProducts);
router.get('/shop/:shopId', auth, getProductsByShop);
router.get('/:id', auth, getProductById);
router.delete('/:id', auth, deleteProduct);

module.exports = router;
