# 快速开始指南

## 安装和运行

### 1. 安装依赖

```bash
npm install
```

### 2. 启动开发服务器

```bash
npm run dev
```

应用将在 `http://localhost:3000` 启动

### 3. 使用步骤

1. **上传PPT文件**
   - 点击上传区域
   - 选择 `.pptx` 或 `.ppt` 文件

2. **选择预览方式**
   - **PPTX.js解析**：本地解析，支持翻页
   - **Office在线**：需要文件公开URL（演示用）
   - **图片预览**：需要后端转换服务（演示用）
   - **PDF预览**：需要后端转换服务（演示用）

3. **查看预览**
   - 使用导航按钮切换幻灯片
   - 查看对比表格了解各方式优缺点

## 功能说明

### 已实现功能

✅ PPTX文件解析和渲染
✅ 文本内容提取和样式保留
✅ 图片提取和显示
✅ 幻灯片翻页导航
✅ 响应式布局和缩放
✅ 多种预览方式界面
✅ 详细的对比说明

### 需要后端支持的功能

⚠️ **Office在线预览**
- 需要将文件上传到可公开访问的服务器
- 或使用云存储服务（OneDrive、Google Drive等）

⚠️ **图片预览**
- 需要后端服务将PPT转换为图片
- 推荐使用LibreOffice命令行工具

⚠️ **PDF预览**
- 需要后端服务将PPT转换为PDF
- 推荐使用LibreOffice或专业转换库

## 后端集成示例

### Node.js + LibreOffice

```javascript
const express = require('express')
const multer = require('multer')
const { exec } = require('child_process')
const path = require('path')
const fs = require('fs')

const app = express()
const upload = multer({ dest: 'uploads/' })

// 转换为图片
app.post('/api/convert-to-images', upload.single('file'), (req, res) => {
  const inputPath = req.file.path
  const outputDir = path.join(__dirname, 'output', req.file.filename)
  
  fs.mkdirSync(outputDir, { recursive: true })
  
  exec(
    `libreoffice --headless --convert-to png --outdir "${outputDir}" "${inputPath}"`,
    (error, stdout, stderr) => {
      if (error) {
        return res.status(500).json({ error: error.message })
      }
      
      const images = fs.readdirSync(outputDir)
        .filter(f => f.endsWith('.png'))
        .map(f => `/output/${req.file.filename}/${f}`)
      
      res.json({ images })
    }
  )
})

// 转换为PDF
app.post('/api/convert-to-pdf', upload.single('file'), (req, res) => {
  const inputPath = req.file.path
  const outputDir = path.join(__dirname, 'output')
  
  exec(
    `libreoffice --headless --convert-to pdf --outdir "${outputDir}" "${inputPath}"`,
    (error, stdout, stderr) => {
      if (error) {
        return res.status(500).json({ error: error.message })
      }
      
      const pdfPath = path.join(outputDir, req.file.filename.replace(/\.[^/.]+$/, '.pdf'))
      res.sendFile(pdfPath)
    }
  )
})
```

### Python + Flask

```python
from flask import Flask, request, jsonify, send_file
from pptx import Presentation
import os
import subprocess

app = Flask(__name__)

@app.route('/api/convert-to-images', methods=['POST'])
def convert_to_images():
    file = request.files['file']
    file_path = f'/tmp/{file.filename}'
    file.save(file_path)
    
    # 使用LibreOffice转换
    output_dir = f'/tmp/output/{file.filename}'
    os.makedirs(output_dir, exist_ok=True)
    
    subprocess.run([
        'libreoffice',
        '--headless',
        '--convert-to', 'png',
        '--outdir', output_dir,
        file_path
    ])
    
    images = [f for f in os.listdir(output_dir) if f.endswith('.png')]
    return jsonify({
        'images': [f'/output/{file.filename}/{img}' for img in images]
    })
```

## 常见问题

### Q: PPTX.js解析不完整？
A: 当前实现是基础版本，可以：
- 使用专业的PPTX解析库（如 `pptx2html`）
- 完善样式解析逻辑
- 添加更多元素支持（表格、图表等）

### Q: Office在线预览无法使用？
A: 需要文件可通过公开URL访问，解决方案：
- 使用云存储服务
- 搭建文件服务器
- 使用CDN服务

### Q: 如何改进图片和PDF预览？
A: 需要搭建后端服务：
- 安装LibreOffice
- 实现文件上传接口
- 实现转换接口
- 返回转换结果

## 下一步改进

- [ ] 完善PPTX解析，支持更多元素
- [ ] 添加动画效果支持
- [ ] 实现后端转换服务
- [ ] 添加文件缓存机制
- [ ] 支持PPT编辑功能
- [ ] 添加导出功能

