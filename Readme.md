```
shop-management-api/
├── migrations/
│   ├── migrate.js
│   └── migrations-files/
│   └── rollback/
├── controllers/
│   ├── authController.js
│   ├── shopController.js
│   └── productController.js
├── middleware/
│   ├── auth.js
│   └── validation.js
├── models/
│   ├── User.js
│   ├── Shop.js
│   └── Product.js
├── routes/
│   ├── auth.js
│   ├── shop.js
│   └── product.js
├── config/
│   └── database.js
├── .env
├── server.js
└── package.json
```

## First Time Setup
```bash
# 1. Run migrations to set up database
npm run migrate:up

# 2. Check status
npm run migrate:status

# 3. Start your server
npm run dev