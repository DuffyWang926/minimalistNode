const axios = require('axios');
const model = require('../model');
const Sequelize = require('sequelize');
// const { computePoints } = require('./public'); // 如果没用到可以先注释
const Op = Sequelize.Op

const Categories = model.categories

// 辅助函数：将扁平数组转回树状结构
function listToTree(list) {
    const map = {};
    const roots = [];

    // 1. 将所有项放入 map，并初始化 children 数组
    list.forEach(item => {
        // 使用 .get({plain:true}) 获取纯 JS 对象，避免 Sequelize 模型实例的干扰
        const node = item.get ? item.get({ plain: true }) : { ...item };
        map[node.id] = { ...node, children: [] };
    });

    // 2. 再次遍历，建立父子关系
    list.forEach(item => {
        const id = item.id;
        const parentId = item.parentId;
        const node = map[id];

        // 判断是否有父节点 (注意：0 可能是字符串也可能是数字，这里判断不为空且 map 里存在父节点)
        if (parentId !== null && parentId !== undefined && parentId !== '' && map[parentId]) {
            map[parentId].children.push(node);
        } else {
            // 没有父节点的就是根节点
            roots.push(node);
        }
    });

    // 3. (可选) 排序：根据 sortOrder 进行同级排序
    const sortFn = (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0);
    const sortTree = (nodes) => {
        nodes.sort(sortFn);
        nodes.forEach(node => {
            if (node.children.length > 0) sortTree(node.children);
        });
    };
    sortTree(roots);

    return roots;
}

// 辅助函数：将树压平（用于同步到数据库）
function flattenCategories(tree, userId, parentId = null, currentPath = "") {
    let flat = [];
    tree.forEach(node => {
        const myPath = currentPath ? `${currentPath}/${node.id}` : `${node.id}`;
        flat.push({
            id: node.id,
            userId: userId,
            title: node.title,
            parentId: parentId,
            path: myPath,
            sortOrder: node.sortOrder || 0
        });
        if (node.children && node.children.length > 0) {
            flat = flat.concat(flattenCategories(node.children, userId, node.id, myPath));
        }
    });
    return flat;
}

const fn_categories = async (ctx, next) => {
    let body = ctx.request.body;
    let { userId, categoriesList = [] } = body;

    if (!userId) {
        ctx.response.body = { code: -1, message: 'ID不能为空' };
        return;
    }

    try {
        // 1. 压平传入的树状数据
        const flatList = flattenCategories(categoriesList, userId);

        // 2. ID 转换工具函数
        // 逻辑：如果是数字且 < 100，或者是 '0', '1' 这种字符串，则加前缀
        const formatId = (id) => {
            if (id === null || id === undefined || id === '') return null;
            // 判断是否是需要转换的初始 ID
            const numId = parseInt(id);
            if (!isNaN(numId) && numId < 100) {
                return `${userId}_${id}`;
            }
            return id;
        };

        // 3. 对压平后的列表进行全面转换 (id, parentId, path)
        const processedList = flatList.map(item => {
            return {
                ...item,
                id: formatId(item.id),
                parentId: formatId(item.parentId),
                // path 也要处理，比如 "0/1" 变成 "user_0/user_1"
                path: item.path.split('/').map(p => formatId(p)).join('/')
            };
        });

        const incomingIds = processedList.map(c => c.id);

        // 4. 查询数据库中现有的该用户的分类
        const existingCategories = await Categories.findAll({ where: { userId } });
        const existingIds = existingCategories.map(c => c.id);

        // 5. 删除多余的
        const idsToDelete = existingIds.filter(id => !incomingIds.includes(id));
        if (idsToDelete.length > 0) {
            await Categories.destroy({ where: { id: idsToDelete, userId } });
        }

        // 6. 执行同步写入
        for (let item of processedList) {
            await Categories.upsert(item);
        }

        ctx.response.body = { code: 0, message: '同步成功' };
    } catch (e) {
        console.error('同步失败:', e);
        ctx.response.body = { code: -1, message: '服务器错误' };
    }
};

const get_categories = async (ctx, next) => {
    let body = ctx.request.body;
    let { userId } = body;

    if (!userId) {
        ctx.response.body = { code: -1, message: 'ID不能为空' };
        return;
    }

    try {
        // 1. 从数据库获取该用户所有分类
        const list = await Categories.findAll({
            where: { userId: userId },
            order: [['sortOrder', 'ASC']] // 初步排序
        });

        // 2. 将扁平列表转换为树状结构
        const treeData = listToTree(list);

        ctx.response.body = {
            code: 0,
            message: '获取成功',
            data: treeData // 返回树状数据
        };
    } catch (e) {
        console.error(e);
        ctx.response.body = { code: -1, message: '服务器错误' };
    }
};

module.exports = {
    'POST /taxiapi/saveCategories': fn_categories,
    'POST /taxiapi/getcategories': get_categories,
};