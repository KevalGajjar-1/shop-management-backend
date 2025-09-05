const Shop = require('../models/Shop');
const Product = require('../models/Product');
const { validationResult } = require('express-validator');

// Create a new shop
const createShop = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { name, description, address, phone } = req.body;

    // Check if shop with same name already exists for this user
    const existingShop = await Shop.findOne({
      name: { $regex: new RegExp(`^${name}$`, 'i') },
      owner: req.user._id
    });

    if (existingShop) {
      return res.status(400).json({
        success: false,
        message: 'You already have a shop with this name'
      });
    }

    const shop = new Shop({
      name,
      description,
      address,
      phone,
      owner: req.user._id
    });

    await shop.save();

    res.status(201).json({
      success: true,
      message: 'Shop created successfully',
      data: shop
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Update shop
const updateShop = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const shop = await Shop.findOne({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Shop not found or you do not have permission to update it'
      });
    }

    const { name, description, address, phone } = req.body;

    // Check if another shop with the same name exists (excluding current shop)
    if (name && name !== shop.name) {
      const existingShop = await Shop.findOne({
        name: { $regex: new RegExp(`^${name}$`, 'i') },
        owner: req.user._id,
        _id: { $ne: req.params.id }
      });

      if (existingShop) {
        return res.status(400).json({
          success: false,
          message: 'You already have another shop with this name'
        });
      }
    }

    // Update fields if provided
    if (name) shop.name = name;
    if (description !== undefined) shop.description = description;
    if (address) shop.address = address;
    if (phone) shop.phone = phone;

    await shop.save();

    res.status(200).json({
      success: true,
      message: 'Shop updated successfully',
      data: shop
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// ✅ Get all shops with pagination and search
const getAllShops = async (req, res) => {
  try {
    const { search = '', page = 1, limit = 10 } = req.query;
    
    // Build query
    let query = { owner: req.user._id };
    
    // Add search filter if provided
    if (search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.name = searchRegex;
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const limitNum = parseInt(limit);

    // Get total count for pagination info
    const total = await Shop.countDocuments(query);
    
    // Fetch shops with pagination
    const shops = await Shop.find(query)
      .populate('owner', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      message: 'Shops retrieved successfully',
      data: shops,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
        itemsPerPage: limitNum,
        hasNextPage: skip + shops.length < total,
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

// ✅ Get all shops with their products (with pagination)
const getAllShopsWithProducts = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const limitNum = parseInt(limit);

    // Get total count
    const totalShops = await Shop.countDocuments({ owner: req.user._id });

    const shopsWithProducts = await Shop.aggregate([
      {
        $match: { owner: req.user._id }
      },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: 'shop',
          as: 'products'
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'owner',
          foreignField: '_id',
          as: 'owner',
          pipeline: [
            { $project: { name: 1, email: 1 } }
          ]
        }
      },
      {
        $unwind: '$owner'
      },
      {
        $addFields: {
          productCount: { $size: '$products' },
          totalValue: {
            $sum: {
              $map: {
                input: '$products',
                as: 'product',
                in: { $multiply: ['$$product.price', '$$product.stock'] }
              }
            }
          }
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $skip: skip
      },
      {
        $limit: limitNum
      }
    ]);

    res.status(200).json({
      success: true,
      message: 'Shops with products retrieved successfully',
      data: shopsWithProducts,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalShops / limitNum),
        totalItems: totalShops,
        itemsPerPage: limitNum,
        hasNextPage: skip + shopsWithProducts.length < totalShops,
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

// Get single shop by ID
const getShopById = async (req, res) => {
  try {
    const shop = await Shop.findOne({
      _id: req.params.id,
      owner: req.user._id
    }).populate('owner', 'name email');

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Shop not found or you do not have permission to view it'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Shop retrieved successfully',
      data: shop
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// ✅ Delete shop and all its products
const deleteShop = async (req, res) => {
  try {
    const shop = await Shop.findOne({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Shop not found or you do not have permission to delete it'
      });
    }

    // Delete all products associated with this shop
    const deletedProducts = await Product.deleteMany({ shop: req.params.id });

    // Delete the shop
    await Shop.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: `Shop deleted successfully along with ${deletedProducts.deletedCount} products`,
      data: {
        deletedProductsCount: deletedProducts.deletedCount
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

module.exports = {
  createShop,
  updateShop,
  getAllShops,
  getAllShopsWithProducts,
  getShopById,
  deleteShop
};
