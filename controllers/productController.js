const Product = require('../models/Product');
const Shop = require('../models/Shop');
const { validationResult } = require('express-validator');

// Create a new product
const createProduct = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { name, description, price, category, stock, shop } = req.body;

    // Verify that the shop belongs to the authenticated user
    const shopExists = await Shop.findOne({ 
      _id: shop, 
      owner: req.user._id 
    });

    if (!shopExists) {
      return res.status(403).json({
        success: false,
        message: 'Shop not found or you do not have permission to add products to it'
      });
    }

    // Check if product with same name already exists in this shop
    const existingProduct = await Product.findOne({
      name: { $regex: new RegExp(`^${name}$`, 'i') },
      shop: shop
    });

    if (existingProduct) {
      return res.status(400).json({
        success: false,
        message: 'A product with this name already exists in this shop'
      });
    }

    const product = new Product({
      name,
      description,
      price,
      category,
      stock,
      shop
    });

    await product.save();
    await product.populate('shop', 'name address');

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Update product
const updateProduct = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    // Find product and verify ownership through shop
    const product = await Product.findById(req.params.id).populate('shop');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check if user owns the shop that contains this product
    if (product.shop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this product'
      });
    }

    const { name, description, price, category, stock } = req.body;

    // Check if another product with the same name exists in this shop (excluding current product)
    if (name && name !== product.name) {
      const existingProduct = await Product.findOne({
        name: { $regex: new RegExp(`^${name}$`, 'i') },
        shop: product.shop._id,
        _id: { $ne: req.params.id }
      });

      if (existingProduct) {
        return res.status(400).json({
          success: false,
          message: 'Another product with this name already exists in this shop'
        });
      }
    }

    // Update fields if provided
    if (name) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = price;
    if (category) product.category = category;
    if (stock !== undefined) product.stock = stock;

    await product.save();
    await product.populate('shop', 'name address');

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: product
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Get all products (user's products from all their shops)
const getAllProducts = async (req, res) => {
  try {
    const { page = 1, limit = 10, category, shop, search } = req.query;
    
    // Build query
    let query = {};
    
    // Get all shops owned by the user
    const userShops = await Shop.find({ owner: req.user._id }).select('_id');
    const userShopIds = userShops.map(shop => shop._id);
    
    query.shop = { $in: userShopIds };

    // Add filters
    if (category) {
      query.category = { $regex: category, $options: 'i' };
    }
    
    if (shop) {
      query.shop = shop;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const products = await Product.find(query)
      .populate('shop', 'name address phone')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Product.countDocuments(query);

    res.status(200).json({
      success: true,
      message: 'Products retrieved successfully',
      data: products,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total,
        limit
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Get products by shop ID
const getProductsByShop = async (req, res) => {
  try {
    const { shopId } = req.params;
    const { page = 1, limit = 10, category, search } = req.query;

    // Verify shop ownership
    const shop = await Shop.findOne({ 
      _id: shopId, 
      owner: req.user._id 
    });

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Shop not found or you do not have permission to view its products'
      });
    }

    // Build query
    let query = { shop: shopId };
    
    if (category) {
      query.category = { $regex: category, $options: 'i' };
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const products = await Product.find(query)
      .populate('shop', 'name address phone')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Product.countDocuments(query);

    res.status(200).json({
      success: true,
      message: 'Products retrieved successfully',
      data: products,
      shop: shop,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total,
        limit
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Get single product by ID
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('shop', 'name address phone owner');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check if user owns the shop that contains this product
    if (product.shop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this product'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Product retrieved successfully',
      data: product
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Delete product
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('shop');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check if user owns the shop that contains this product
    if (product.shop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this product'
      });
    }

    await Product.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

module.exports = {
  createProduct,
  updateProduct,
  getAllProducts,
  getProductsByShop,
  getProductById,
  deleteProduct
};
