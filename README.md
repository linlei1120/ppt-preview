# PPT文件预览工具

一个基于Vue3和TailwindCSS的PPT文件预览工具，支持多种预览方式，完整保留PPT内容和样式。

## 功能特性

- 📄 **PPTX.js解析预览** - 本地解析PPTX文件并渲染，支持翻页、缩放
- 🌐 **Office在线预览** - 使用微软Office Online Viewer（需要公开URL）
- 🖼️ **图片预览** - 将PPT转换为图片序列进行预览（需要后端支持）
- 📑 **PDF预览** - 将PPT转换为PDF进行预览（需要后端支持）
- 🎨 **现代化UI** - 使用TailwindCSS构建的美观界面
- 📊 **对比分析** - 内置预览方式对比表格，帮助选择最佳方案

## 技术栈

- Vue 3 - 渐进式JavaScript框架
- TailwindCSS - 实用优先的CSS框架
- Vite - 下一代前端构建工具
- JSZip - 用于解析PPTX文件（PPTX本质是ZIP格式）

## 安装

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览生产构建
npm run preview
```

## 使用方法

1. 启动项目后，在浏览器中打开应用
2. 点击上传区域选择PPT或PPTX文件
3. 选择不同的预览方式查看效果
4. 使用对比表格了解各方式的优缺点

## 预览方式详解

### 1. PPTX.js解析预览

**优点：**
- 完全本地化处理，无需网络
- 可自定义样式和交互
- 支持程序化控制

**缺点：**
- 复杂样式可能不完整
- 需要处理各种兼容性问题
- 动画效果可能丢失

**实现原理：**
- PPTX文件本质是ZIP压缩包
- 使用JSZip解压并读取XML文件
- 解析幻灯片XML结构
- 转换为HTML并渲染

### 2. Office在线预览

**优点：**
- 样式完整，官方支持
- 支持编辑功能
- 兼容性好

**缺点：**
- 需要文件可通过公开URL访问
- 依赖微软服务，需要网络
- 可能有访问限制

**使用方法：**
```javascript
// 需要将文件上传到云存储或服务器
const fileUrl = 'https://your-domain.com/path/to/file.pptx'
const viewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`
```

### 3. 图片预览

**优点：**
- 样式完整保留
- 加载速度快
- 兼容性极好

**缺点：**
- 需要后端转换服务
- 文件体积较大
- 不支持交互

**后端实现示例（Node.js）：**

```javascript
// 使用LibreOffice命令行工具
const { exec } = require('child_process')
const path = require('path')

function convertPPTXToImages(inputPath, outputDir) {
  return new Promise((resolve, reject) => {
    exec(
      `libreoffice --headless --convert-to png --outdir ${outputDir} ${inputPath}`,
      (error, stdout, stderr) => {
        if (error) reject(error)
        else resolve(stdout)
      }
    )
  })
}
```

**后端实现示例（Python）：**

```python
from pptx import Presentation
from PIL import Image
import io

def convert_pptx_to_images(pptx_path):
    prs = Presentation(pptx_path)
    images = []
    
    for i, slide in enumerate(prs.slides):
        # 使用python-pptx提取内容
        # 转换为图片（需要额外库支持）
        pass
    
    return images
```

### 4. PDF预览

**优点：**
- 跨平台兼容
- 样式稳定
- 适合打印和存档

**缺点：**
- 需要转换过程
- 可能丢失动画效果
- 交互功能受限

**后端实现示例：**

```bash
# 使用LibreOffice
libreoffice --headless --convert-to pdf --outdir /output /input/file.pptx
```

## 项目结构

```
ppe-preview/
├── src/
│   ├── components/
│   │   ├── PPTXJSViewer.vue      # PPTX.js解析预览组件
│   │   ├── OfficeOnlineViewer.vue # Office在线预览组件
│   │   ├── ImagePreviewViewer.vue # 图片预览组件
│   │   └── PDFViewer.vue         # PDF预览组件
│   ├── App.vue                    # 主应用组件
│   ├── main.js                    # 入口文件
│   └── style.css                  # 全局样式
├── index.html                     # HTML模板
├── package.json                   # 项目配置
├── vite.config.js                 # Vite配置
├── tailwind.config.js             # TailwindCSS配置
└── README.md                      # 项目说明
```

## 开发建议

### 改进PPTX解析

当前实现的PPTX解析功能较为基础，可以进一步改进：

1. **使用专业库**：考虑使用 `pptx2html` 或类似的专门库
2. **完善样式解析**：更准确地解析字体、颜色、布局等
3. **支持图片提取**：从PPTX中提取并显示图片
4. **支持动画**：使用CSS动画或JavaScript实现简单的动画效果

### 后端集成

对于图片和PDF预览，需要搭建后端服务：

1. **文件上传接口**：接收PPT文件
2. **转换服务**：使用LibreOffice或其他工具转换
3. **文件存储**：存储转换后的文件
4. **API接口**：返回转换结果

### 性能优化

1. **懒加载**：按需加载幻灯片内容
2. **虚拟滚动**：大量幻灯片时使用虚拟滚动
3. **缓存机制**：缓存已解析的内容
4. **压缩优化**：优化图片和资源大小

## 浏览器支持

- Chrome/Edge (推荐)
- Firefox
- Safari
- 其他现代浏览器

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request！

