const fs = require('fs')
const path = require('path');
const model = require('../model');
const {baseUrl} = require('../constants/baseUrl');
const ytdl = require('ytdl-core');

const videoUrl = 'https://www.youtube.com/watch?v=5gr4fpKOD1Y&t=368s'; // 替换为实际的 YouTube 视频 URL


var youTubeFn = async (ctx, next) => {
    let body = ctx.request.body
    let code = 200
    let url = ''
    console.log('body', body)
    try {
        // 获取视频信息
        let info = await ytdl.getInfo(videoUrl);
    
        // 选择最高质量的视频格式
        const format = ytdl.chooseFormat(info.formats, { quality: 'highest' });
        url = format.url
    
        // 打印下载 URL
        console.log('Download URL:', format.url);
      } catch (err) {
        // 捕获并打印错误
        console.error('Error:', err);
      }
     
   
    ctx.response.body = {
        code,
        url,
    }

};



module.exports = {
    'GET /taxiapi/youtube': youTubeFn,
};