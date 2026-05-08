const model = require('../model');
const { computePoints } = require('./public');

var publishFn = async (ctx, next) => {
    let body = ctx.request.body;
    let code = 200;
    
    // 1. 解构前端传参
    const {
        title,
        price,
        date,
        costMode,
        imgUrlList = [],
        imgIdList = [], // 前端传来的附件ID数组
        publisher,      // 用户ID
        categories = [] // 树形分类数组
    } = body;

    // 2. 处理分类信息
    // 假设 categories 是数组 [{id: '1', title: '电子'}, {id: '2', title: '手机'}]
    const lastCategory = categories[categories.length - 1] || {};
    const categoryId = lastCategory.id || ''; 
    const categoryPath = lastCategory.path;

    // 生成当前业务ID (按你之前的风格使用时间戳)
    let itemId = new Date().getTime() + '';

    try {
        // 3. 写入 items 表 (原 product 表)
        let ItemsModel = model.items; 
        await ItemsModel.create({
            id: itemId,
            userId: publisher,
            title: title,
            categoryId: categoryId,
            categoryPath: categoryPath,
            price: price || 0,
            itemDate: date,
            costMode: costMode,
            imgUrl: imgUrlList[0] || '' // 取第一张图作为主图
        });

        // 4. 更新 attachments 表状态 (让图片“转正”)
        if (imgIdList && imgIdList.length > 0) {
            let AttachmentModel = model.attachments;
            await AttachmentModel.update(
                { status: 1 }, // 将状态改为 1
                {
                    where: {
                        id: imgIdList // 批量匹配所有上传的图片ID
                    }
                }
            );
            console.log(`已激活图片状态: ${imgIdList.join(',')}`);
        }

        

        ctx.response.body = {
            code,
            message: '发布成功',
            data: { id: itemId }
        };

    } catch (err) {
        console.error('发布失败:', err);
        ctx.response.status = 500;
        ctx.response.body = {
            code: 500,
            message: '服务器内部错误'
        };
    }
};

module.exports = {
    'POST /taxiapi/publish': publishFn,
};