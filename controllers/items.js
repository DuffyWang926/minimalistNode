const model = require('../model');
const Sequelize = require('sequelize');
const Op = Sequelize.Op;

const Items = model.items;

/**
 * 保存物品 (saveItems)
 */
const saveItems = async (ctx, next) => {
    let body = ctx.request.body;
    let { 
        userId, 
        title, 
        price, 
        date, 
        costMode,     // 确认是 String
        imgUrl, 
        categoryId, 
        categoryPath 
    } = body;

    if (!userId || !title || !categoryId || !categoryPath) {
        ctx.response.body = { code: -1, message: '缺少必要参数' };
        return;
    }

    try {
        const newItem = await Items.create({
            id: `item_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            userId: userId,
            title: title,
            categoryId: categoryId,
            categoryPath: categoryPath, // 必须存，用于后续范围查询
            price: parseFloat(price) || 0,
            itemDate: date,
            costMode: costMode,         // 直接存 String
            imgUrl: imgUrl
        });

        ctx.response.body = { code: 0, message: '保存成功', data: newItem };
    } catch (e) {
        console.error('Save Item Error:', e);
        ctx.response.body = { code: -1, message: '服务器错误' };
    }
};

/**
 * 查询物品 (getItems) - 基于 Path 查询该分类及所有子分类
 */
const getItems = async (ctx, next) => {
    let body = ctx.request.body;
    let { userId, categoryPath } = body; // 查询主要依靠 userId 和 categoryPath

    if (!userId) {
        ctx.response.body = { code: -1, message: 'userId 不能为空' };
        return;
    }

    try {
        let whereCondition = { userId: userId };

        // 核心查询逻辑：
        // 1. 如果 categoryPath 存在且不是 '0' (根节点)
        // 2. 使用 Op.like 匹配当前路径开头的记录 (例如 '0/1' 会匹配 '0/1', '0/1/2' 等)
        if (categoryPath && categoryPath !== '0') {
            whereCondition.categoryPath = {
                [Op.like]: `${categoryPath}%` 
            };
        }
        // 如果 categoryPath 是 '0'，则只过滤 userId，即查询所有

        const list = await Items.findAll({
            where: whereCondition,
            order: [['item_date', 'DESC']] // 按日期倒序
        });

        ctx.response.body = {
            code: 0,
            message: '查询成功',
            data: list
        };
    } catch (e) {
        console.error('Get Items Error:', e);
        ctx.response.body = { code: -1, message: '服务器错误' };
    }
};

module.exports = {
    'POST /taxiapi/saveitems': saveItems,
    'POST /taxiapi/getitems': getItems,
};