const db = require('../db');


module.exports = db.defineModel('attachments', {
    id: {
        type: db.STRING(50),
        primaryKey: true,
        allowNull: false
    },
    // 图片存储路径
    path: {
        type: db.STRING(512),
        allowNull: false
    },
    // 状态：0-临时, 1-有效
    status: {
        type: db.INTEGER,
        defaultValue: 0
    }
    // createdAt 会由框架自动生成和管理，用于判断是否超过24小时
});

// CREATE TABLE `attachments` (
//   `id` VARCHAR(50) NOT NULL PRIMARY KEY COMMENT '图片唯一ID',
//   `path` VARCHAR(512) NOT NULL COMMENT '图片路径',
//   `status` TINYINT(1) DEFAULT 0 COMMENT '状态：0-临时, 1-有效',
//   `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间(用于24小时清理判断)'
// ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;