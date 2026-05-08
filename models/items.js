const db = require('../db');


module.exports = db.defineModel('items', {
    id: {
        type: db.STRING(50),
        primaryKey: true,
        allowNull: false
    },
    userId: {
        type: db.STRING(100),
        allowNull: false,
        field: 'user_id'
    },
    title: {
        type: db.STRING(255),
        allowNull: false
    },
    categoryId: {
        type: db.STRING(50),
        allowNull: false,
        field: 'category_id'
    },
    categoryPath: {
        type: db.TEXT,
        allowNull: true,
        field: 'category_path'
    },
    price: {
        type: db.DECIMAL(10, 2),
        defaultValue: 0.00
    },
    itemDate: {
        type: db.DATEONLY, // 对应 MySQL 的 DATE 类型 (YYYY-MM-DD)
        allowNull: false,
        field: 'item_date'
    },
    costMode: {
        type: db.STRING(20),
        field: 'cost_mode'
    },
    times: {
        type: db.STRING(10), // 对应 CHAR(10)
        allowNull: true,
    },
    imgUrl: {
        type: db.STRING(500),
        field: 'img_url'
    },
    showPrice: {
        type: db.STRING(10),
        allowNull: true,
    },
    isBreakEven: {
        type: db.INTEGER, // 在 Sequelize 中 TINYINT 通常映射为 INTEGER 或 BOOLEAN
        allowNull: false,
        defaultValue: 0   // 0 表示未回本，1 表示已回本
    },
});

// CREATE TABLE items (
//     id VARCHAR(50) NOT NULL,           -- 物品主键
//     user_id VARCHAR(100) NOT NULL,     -- 用户ID
//     title VARCHAR(255) NOT NULL,       -- 物品名称
//     category_id VARCHAR(50) NOT NULL,  -- 所属末端分类ID
//     category_path TEXT,                -- 分类的完整路径（冗余存储，方便查询）
//     price DECIMAL(10, 2) DEFAULT 0.00, -- 价格（元）
//     item_date DATE NOT NULL,           -- 日期
//     cost_mode VARCHAR(20),             -- 成本计算模式
//     times VARCHAR(10),             
//     showPrice VARCHAR(10), 
//     isBreakEven INT NOT NULL DEFAULT 0,             
//     img_url VARCHAR(500),              -- 图片地址
//     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
//     PRIMARY KEY (id),
//     INDEX idx_user_id (user_id),       -- 基础过滤索引
//     INDEX idx_category (category_id),  -- 分类过滤
//     INDEX idx_path (category_path(255)) -- 树状范围查询索引
// ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;