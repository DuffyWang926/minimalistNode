const sharp = require('sharp');
const path = require('path');
const { baseUrl } = require('../constants/baseUrl');
// 引入 model 模块（根据你项目实际路径修改）
const model = require('../model'); 

var fn_upload = async (ctx, next) => {
    let fileBuffer = ctx.file.buffer;
    // 生成一个唯一 ID，你可以用时间戳，也可以用 UUID
    let now = new Date().getTime() + ''; 
    
    let code = 200;
    const fileExtension = ctx.file.mimetype.split('/').pop();
    
    // 1. 拼接图片访问路径和物理保存路径
    let filePath = baseUrl + '/product/' + now + '.' + fileExtension;
    let writePath = path.join(__dirname, '../../products/', `${now}.${fileExtension}`);
    
    try {
        // 2. 使用 sharp 处理图片 (改为 await 形式)
        await sharp(fileBuffer)
            .resize(200)
            .png({ quality: 80 }) 
            .toFile(writePath);

        console.log(`Image saved successfully at ${writePath}`);

        // 3. 写入数据库 attachments 表
        let Attachment = model.attachments; // 获取模型
        await Attachment.create({
            id: now,            // 对应你模型中的 id
            path: filePath,     // 对应你模型中的 path
            status: 0           // 初始状态为 0 (临时)，等待后续业务逻辑“转正”
        });

        console.log(`Database record created for ${now}`);

        // 4. 返回响应
        ctx.response.body = {
            code,
            id: now,            // 建议把 ID 也返回给前端，方便前端提交表单时关联
            filePath: filePath
        };

    } catch (err) {
        console.error('Error during upload process:', err);
        ctx.response.status = 500;
        ctx.response.body = {
            code: 500,
            message: '上传失败'
        };
    }
};

module.exports = {
    'POST /taxiapi/upload': fn_upload,
};