const model = require('../model');
const fs = require('fs');
const { Op, Sequelize } = require('sequelize');

const computeItemsStats = (items) => {
    let allPrice = 0;
    let allQuantity = items.length;
    const nowDate = new Date();

    // 辅助函数：根据价格获取回本基数 (breakEvenNum)
    const getBreakEvenNum = (price) => {
        if (price < 100) return 30;
        if (price < 200) return 45;
        if (price < 300) return 60;
        if (price < 500) return 90;
        if (price < 1000) return 120;
        if (price < 3000) return 240;
        if (price < 5000) return 300;
        // 5000以上线性递增：每增加100元，增加3次基数
        return 300 + Math.floor((price - 5000) * 0.03);
    };

    // 遍历处理每个商品
    const processedRows = items.map(itemRow => {
        // 因为 Sequelize 返回的是 model 实例，建议转为普通对象操作
        let item = itemRow.toJSON ? itemRow.toJSON() : itemRow;
        
        let showPrice = null;
        let isBreakEven = false;
        const price = parseFloat(item.price) || 0;
        

        const breakEvenNum = getBreakEvenNum(price);
        let currentCount = 0; 

        if (item.costMode == '1') {
            // 模式 1: 按次数
            currentCount = parseInt(item.times) || 0;
        } 
        else if (item.costMode == '2') {
            // 模式 2: 按天数
            if (item.itemDate) {
                const itemDate = new Date(item.itemDate);
                const diffTime = Math.abs(nowDate - itemDate);
                // 天数计算，哪怕是今天也算1天
                currentCount = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
            } else {
                currentCount = 1;
            }
        }

        // 计算 showPrice (剩余回本价值)
        if (item.costMode == '1' || item.costMode == '2') {
            const amortization = price / breakEvenNum; // 每次/每天摊销多少钱
            showPrice = price - (amortization * currentCount);
            
            if (showPrice < 0) showPrice = 0;
            
            // 判断是否回本：剩余价值小于 1 元
            if (showPrice < 1) {
                isBreakEven = true;
            }
        }
        allPrice += showPrice; // 累计总价


        // 将计算结果附加到对象上
        return {
            ...item,
            showPrice: showPrice !== null ? parseFloat(showPrice.toFixed(2)) : null,
            isBreakEven
        };
    });

    return {
        processedRows,
        allPrice: parseFloat(allPrice.toFixed(2)),
        allQuantity
    };
};

const fn_productList = async (ctx, next) => {
    let body = ctx.request.body;
    const { 
        categoryId, 
        categoryPath, 
        page = 1, 
        pageSize = 10, 
        userId, 
        keyword 
    } = body;
    let goodsQuantity = ''
    let goodsPrice = ''

    

    let itemModel = model.items; // 对应数据库中的 items 表
    let offset = (+page - 1) * (+pageSize);
    let limit = +pageSize;

    // 1. 构建查询条件
    let whereObj = {};

    if (!userId || userId === '0') {
        // 场景 A：没有 userId，查询 id 为 '0' 的展示数据
        whereObj = { id: '0' };
    } else {
        // 场景 B：有 userId
        whereObj.user_id = userId;

        if (categoryId) {
            // 场景 C：有 category，查询该分类及其路径下的所有子类
            // 逻辑：category_id 匹配 OR category_path 以当前路径开头
            whereObj[Op.or] = [
                { category_id: categoryId },
                { category_path: { [Op.like]: `${categoryPath}%` } }
            ];
        }
        // 如果没有 categoryId，则不加分类过滤，即查询该 userId 下的所有数据
    }

    // 2. 模糊搜索关键字
    if (keyword) {
        whereObj.title = {
            [Op.like]: `%${keyword}%`
        };
    }

    try {
        
        if( userId && !categoryId){
            //计算全部价格和数据
            const allUserItems = await itemModel.findAll({ where: { user_id: userId } });
            const globalStats = computeItemsStats(allUserItems);
            const { allPrice, allQuantity, processedRows } = globalStats
             await  model.user.update(
                { 
                    allPrice: parseFloat(allPrice.toFixed(2)) + '', 
                    allQuantity: allQuantity + '' 
                },
                { where: { userId: userId } } // 注意：这里根据你模型里的字段名是 userId 还是 id
            );
            const updateTasks = processedRows.map(item => {
                return model.items.update(
                    {
                        showPrice: item.showPrice,
                        // 将布尔值转为数据库通常使用的 0 或 1
                        isBreakEven: item.isBreakEven ? 1 : 0 
                    },
                    {
                        where: { id: item.id }
                    }
                );
            });

            await Promise.all(updateTasks);
            console.log(`成功更新了 ${processedRows.length} 个商品的计算状态`);
            goodsQuantity = allQuantity
            goodsPrice = allPrice
        }
        // 3. 执行分页查询
        const { count, rows } = await itemModel.findAndCountAll({
            where: whereObj,
            order: [['created_at', 'DESC']], // 默认按创建时间倒序
            offset: offset,
            limit: limit,
            // 如果 items 表里只有单个 img_url 字段，可以直接查
            // 如果有图片关联表，建议使用 include 而非在循环里 await
        });


       

        ctx.response.body = {
            code: 200,
            data: rows,
            total: count, // 返回总数方便前端分页
            message: 'success',
            goodsQuantity,
            goodsPrice,

        };

    } catch (error) {
        console.error('查询列表失败:', error);
        ctx.response.body = {
            code: 500,
            message: '服务器内部错误',
            data: []
        };
    }
};
const deleteProducts = async (ctx, next) => {
    let body = ctx.request.body;
    // 这里的 products 是一个数组，例如：[{id: '1', imgUrl: '...'}, {id: '2', imgUrl: '...'}]
    const { products } = body; 

    if (!products || !Array.isArray(products) || products.length === 0) {
        ctx.response.body = { code: 400, message: '未提供待删除的商品数据' };
        return;
    }

    let itemModel = model.items; // 使用 items 模型
    const ids = products.map(p => p.id); // 提取出所有的 ID 用于数据库删除

    try {
        // 1. 遍历传入的对象，直接从对象中获取 imgUrl 删除物理文件
        for (let product of products) {
            let imageUrl = product.imgUrl;
            let basePath = imageUrl.split('product/');
            if(basePath && basePath.length > 1){
                let imagePath = '../products/' + basePath[1]  // 假设文件是jpg格式
                fs.unlink(imagePath, (err) => {
                    if(err) {
                    console.error('There was an error:', err);
                    } else {
                    console.log('image.jpg was deleted');
                    }
                });

            }
           
        }

        // 2. 执行数据库批量删除
        // Sequelize 会自动将数组处理为: DELETE FROM items WHERE id IN ('id1', 'id2'...)
        await itemModel.destroy({
            where: {
                id: ids
            }
        });

        ctx.response.body = {
            code: 200,
            message: '商品及其图片已成功删除',
            deletedCount: ids.length
        };

    } catch (error) {
        console.error('删除接口逻辑出错:', error);
        ctx.response.body = {
            code: 500,
            message: '服务器内部错误'
        };
    }

    
};
const checkProducts = async (ctx, next) => {
    let body = ctx.request.body
    const { ids } = body; 
    let productModel = model.product;

    await productModel.update(
        { isChecked: 1 },
        { where: { id: ids } }
      );
        
    ctx.response.body = {
        code:200,
    }
};

const productAddTime = async (ctx, next) => {
    let body = ctx.request.body;
    const { productId } = body;

    let itemModel = model.items;

    try {
        const item = await itemModel.findOne({
            where: { id: productId }
        });

        // 2. 检查数据是否存在
        if (!item) {
            console.log('未找到对应的商品，ID:', productId);
            ctx.response.body = { code: 404, message: '未找到该商品' };
            return;
        }

        // 3. 在代码逻辑里处理 NULL
        // 如果 item.times 是 null 或 undefined，则设为 1，否则 +1
        let newTimes = (item.times || 0) + 1;

        // 4. 更新并保存
        await item.update({ times: newTimes });

        ctx.response.body = { code: 200, message: '递增成功' };
    } catch (error) {
        console.error(error);
        ctx.response.body = { code: 500, message: '服务器错误' };
    }
};

module.exports = {
    'POST /taxiapi/productlist': fn_productList,
    'POST /taxiapi/deleteproducts': deleteProducts,
    'POST /taxiapi/productaddtime': productAddTime,
    'POST /taxiapi/checkProducts': checkProducts,

    
};