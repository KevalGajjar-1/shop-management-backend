const Product = require('../models/Product');
const Shop = require('../models/Shop');
const { validationResult } = require('express-validator');

// Create a new product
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
      shop: shop,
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
      shop,
    });

    // ✅ Save the product first
    await product.save();

    // ✅ FIXED: Populate after save using the correct method
    await product.populate('shop', 'name address phone');

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product
    });

  } catch (error) {
    console.error('Create product error:', error);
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

// ✅ Get all products with pagination and search
const getAllProducts = async (req, res) => {
  try {
    const { page = 1, limit = 10, category, shop, search } = req.query;

    // Get all shops owned by the user
    const userShops = await Shop.find({ owner: req.user._id }).select('_id');
    const userShopIds = userShops.map(shop => shop._id);

    // Build query
    let query = { shop: { $in: userShopIds } };

    if (userShopIds.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No shops found for this user',
        data: [],
        pagination: {
          currentPage: parseInt(page),
          totalPages: 0,
          totalItems: 0,
          itemsPerPage: parseInt(limit),
          hasNextPage: false,
          hasPrevPage: false
        }
      });
    }

    // Add filters
    if (shop) {
      query.shop = shop;
    }

    if (category && category.trim() && category.toLowerCase() !== 'all') {
      query.category = { $regex: category.trim(), $options: 'i' };
    }
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: searchRegex },
        { description: searchRegex }
      ];
    }
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const limitNum = parseInt(limit);

    // Get total count for pagination info
    const total = await Product.countDocuments(query);

    // Fetch products with pagination
    const products = await Product.find(query)
      .populate('shop', 'name address phone owner') // ✅ Specify fields to populate
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

      res.status(200).json({
      success: true,
      message: 'Products retrieved successfully',
      data: products,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
        itemsPerPage: limitNum,
        hasNextPage: skip + products.length < total,
        hasPrevPage: parseInt(page) > 1
      }
    });

  } catch (error) {
    console.error('❌ Error in getAllProducts:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// ✅ Get products by shop ID with pagination and search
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

    if (category && category.trim() && category.toLowerCase() !== 'all') {
      query.category = { $regex: category.trim(), $options: 'i' };
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: searchRegex },
        { description: searchRegex }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const limitNum = parseInt(limit);

    // Get total count for pagination info
    const total = await Product.countDocuments(query);

    // Fetch products with pagination
    const products = await Product.find(query)
      .populate('shop')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      message: 'Products retrieved successfully',
      data: products,
      shop: shop,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
        itemsPerPage: limitNum,
        hasNextPage: skip + products.length < total,
        hasPrevPage: parseInt(page) > 1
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
