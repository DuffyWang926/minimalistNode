const db = require('../db');


module.exports = db.defineModel('categories', {
    id: {
        type: db.STRING(50),
        primaryKey: true,
        allowNull: false
    },
    // 关联的用户 ID
    userId: {
        type: db.STRING(100), // 注意：下面有补充说明，关于 UUID 和 INTEGER 的映射
        allowNull: false,
        field: 'user_id'      // <--- 映射到数据库中的真实列名
    },
    title: {
        type: db.STRING(100),
        allowNull: false
    },
    // 父级 ID
    parentId: {
        type: db.STRING(50),
        allowNull: true,
        defaultValue: null,
        field: 'parent_id'    // <--- 映射到数据库中的真实列名
    },
    path: {
        type: db.TEXT,
        allowNull: true
    },
    // 排序
    sortOrder: {
        type: db.INTEGER,
        defaultValue: 0,
        field: 'sort_order'    // <--- 映射到数据库中的真实列名
    }
});

// CREATE TABLE categories (
//     id VARCHAR(50) NOT NULL,
//     user_id INT NOT NULL,              -- 关联用户的 ID (假设用户表 ID 是 INT)
//     title VARCHAR(100) NOT NULL,
//     parent_id VARCHAR(50) DEFAULT NULL,
//     path TEXT,                         -- 存储路径，如 "100/101/105"
//     sort_order INT DEFAULT 0,          -- 同级排序
    
//     PRIMARY KEY (id),
//     -- 为 userId 建立索引，因为所有查询都会用到它
//     INDEX idx_user_id (user_id),
//     -- 为 parent_id 建立索引，方便查找子节点
//     INDEX idx_parent (parent_id),
//     -- 为路径建立前缀索引
//     INDEX idx_path (path(255))
// ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;