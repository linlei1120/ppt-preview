import JSZip from 'jszip'

/**
 * 解析PPTX文件并提取所有幻灯片数据
 */
export async function parsePPTXFile(file) {
  try {
    const arrayBuffer = await file.arrayBuffer()
    const zip = await JSZip.loadAsync(arrayBuffer)
    
    // 读取幻灯片列表
    const slidePaths = await getSlidePaths(zip)
    
    // 解析每个幻灯片
    const slides = []
    for (let i = 0; i < slidePaths.length; i++) {
      const slideData = await parseSlide(zip, slidePaths[i], i)
      if (slideData) {
        slides.push(slideData)
      }
    }
    
    return slides
  } catch (error) {
    console.error('解析PPTX错误:', error)
    throw error
  }
}

/**
 * 获取所有幻灯片路径
 */
async function getSlidePaths(zip) {
  try {
    const presentation = await zip.file('ppt/presentation.xml')?.async('string')
    if (!presentation) {
      // 降级方案：直接查找幻灯片文件
      return findSlideFiles(zip)
    }
    
    const parser = new DOMParser()
    const xmlDoc = parser.parseFromString(presentation, 'text/xml')
    const slideIds = xmlDoc.getElementsByTagName('p:sldId')
    const slideList = []
    
    // 读取关系文件
    const relsPath = 'ppt/_rels/presentation.xml.rels'
    const relsContent = await zip.file(relsPath)?.async('string')
    if (relsContent) {
      const relsDoc = parser.parseFromString(relsContent, 'text/xml')
      const relationships = relsDoc.getElementsByTagName('Relationship')
      
      for (let i = 0; i < slideIds.length; i++) {
        const id = slideIds[i].getAttribute('r:id')
        if (id) {
          for (let rel of relationships) {
            if (rel.getAttribute('Id') === id) {
              const target = rel.getAttribute('Target')
              if (target) {
                slideList.push('ppt/' + target)
                break
              }
            }
          }
        }
      }
    }
    
    return slideList.length > 0 ? slideList : findSlideFiles(zip)
  } catch (err) {
    console.error('读取幻灯片路径错误:', err)
    return findSlideFiles(zip)
  }
}

/**
 * 直接查找幻灯片文件
 */
function findSlideFiles(zip) {
  const slideFiles = []
  zip.forEach((relativePath) => {
    if (relativePath.startsWith('ppt/slides/slide') && relativePath.endsWith('.xml')) {
      slideFiles.push(relativePath)
    }
  })
  return slideFiles.sort()
}

/**
 * 解析单个幻灯片
 */
async function parseSlide(zip, slidePath, index) {
  try {
    const slideXml = await zip.file(slidePath)?.async('string')
    if (!slideXml) return null

    const parser = new DOMParser()
    const xmlDoc = parser.parseFromString(slideXml, 'text/xml')
    
    // 读取关系文件以获取图片
    const slideRelPath = slidePath.replace('.xml', '.xml.rels')
    const slideRelXml = await zip.file(slideRelPath)?.async('string')
    const imageMap = new Map()
    
    if (slideRelXml) {
      const relDoc = parser.parseFromString(slideRelXml, 'text/xml')
      const relationships = relDoc.getElementsByTagName('Relationship')
      for (let rel of relationships) {
        const relId = rel.getAttribute('Id')
        const target = rel.getAttribute('Target')
        const type = rel.getAttribute('Type')
        if (type && type.includes('image') && target) {
          imageMap.set(relId, 'ppt/' + target)
        }
      }
    }
    
    // 解析幻灯片尺寸
    const sldSz = xmlDoc.getElementsByTagName('p:sldSz')[0]
    let width = 960
    let height = 540
    if (sldSz) {
      const w = sldSz.getAttribute('cx')
      const h = sldSz.getAttribute('cy')
      if (w && h) {
        // EMU单位转换为像素 (1 EMU = 1/914400 inch, 假设96 DPI)
        width = Math.round(parseInt(w) / 914400 * 96)
        height = Math.round(parseInt(h) / 914400 * 96)
      }
    }
    
    const elements = []
    
    // 提取所有形状
    const shapes = xmlDoc.getElementsByTagName('p:sp')
    for (let shape of shapes) {
      const element = await parseShape(zip, shape, imageMap, parser)
      if (element) {
        elements.push(element)
      }
    }
    
    // 提取图片形状
    const picShapes = xmlDoc.getElementsByTagName('p:pic')
    for (let pic of picShapes) {
      const element = await parsePicture(zip, pic, imageMap, parser)
      if (element) {
        elements.push(element)
      }
    }
    
    return {
      index,
      width,
      height,
      elements,
      xmlDoc
    }
  } catch (err) {
    console.error('解析幻灯片错误:', err)
    return null
  }
}

/**
 * 解析形状元素
 */
async function parseShape(zip, shape, imageMap, parser) {
  try {
    // 检查是否是图片
    const blip = shape.getElementsByTagName('a:blip')[0]
    if (blip) {
      const embed = blip.getAttribute('r:embed')
      if (embed && imageMap.has(embed)) {
        return await parseImageElement(zip, imageMap.get(embed))
      }
    }
    
    // 解析文本
    const textBox = shape.getElementsByTagName('a:t')
    if (textBox.length > 0) {
      return parseTextElement(shape, parser)
    }
    
    return null
  } catch (err) {
    console.error('解析形状错误:', err)
    return null
  }
}

/**
 * 解析图片元素
 */
async function parsePicture(zip, pic, imageMap, parser) {
  try {
    const blip = pic.getElementsByTagName('a:blip')[0]
    if (blip) {
      const embed = blip.getAttribute('r:embed')
      if (embed && imageMap.has(embed)) {
        return await parseImageElement(zip, imageMap.get(embed))
      }
    }
    return null
  } catch (err) {
    console.error('解析图片错误:', err)
    return null
  }
}

/**
 * 解析图片元素
 */
async function parseImageElement(zip, imagePath) {
  try {
    const imageFile = await zip.file(imagePath)?.async('blob')
    if (imageFile) {
      const imageUrl = URL.createObjectURL(imageFile)
      return {
        type: 'image',
        url: imageUrl,
        blob: imageFile
      }
    }
    return null
  } catch (err) {
    console.error('提取图片错误:', err)
    return null
  }
}

/**
 * 解析文本元素
 */
function parseTextElement(shape, parser) {
  try {
    const textRuns = shape.getElementsByTagName('a:r')
    if (textRuns.length === 0) return null
    
    const paragraphs = []
    
    // 获取段落
    const paragraphsXml = shape.getElementsByTagName('a:p')
    for (let p of paragraphsXml) {
      const runs = p.getElementsByTagName('a:r')
      const paragraph = {
        text: '',
        style: {}
      }
      
      // 解析段落属性
      const pPr = p.getElementsByTagName('a:pPr')[0]
      if (pPr) {
        const align = pPr.getAttribute('algn')
        if (align) {
          paragraph.style.textAlign = align === 'ctr' ? 'center' : 
                                      align === 'r' ? 'right' : 'left'
        }
      }
      
      for (let run of runs) {
        const textElements = run.getElementsByTagName('a:t')
        const runProps = run.getElementsByTagName('a:rPr')[0]
        
        let style = {}
        if (runProps) {
          const size = runProps.getAttribute('sz')
          if (size) {
            style.fontSize = parseInt(size) / 100 + 'pt'
          }
          
          if (runProps.getAttribute('b') === '1') {
            style.fontWeight = 'bold'
          }
          
          if (runProps.getAttribute('i') === '1') {
            style.fontStyle = 'italic'
          }
          
          if (runProps.getAttribute('u')) {
            style.textDecoration = 'underline'
          }
          
          const color = runProps.getElementsByTagName('a:solidFill')[0]
          if (color) {
            const rgb = color.getElementsByTagName('a:srgbClr')[0]
            if (rgb) {
              const val = rgb.getAttribute('val')
              if (val) {
                style.color = '#' + val
              }
            }
          }
        }
        
        for (let text of textElements) {
          const textContent = text.textContent || ''
          paragraph.text += textContent
          if (Object.keys(style).length > 0) {
            paragraph.runs = paragraph.runs || []
            paragraph.runs.push({
              text: textContent,
              style
            })
          }
        }
      }
      
      if (paragraph.text.trim()) {
        paragraphs.push(paragraph)
      }
    }
    
    if (paragraphs.length === 0) return null
    
    return {
      type: 'text',
      paragraphs
    }
  } catch (err) {
    console.error('解析文本错误:', err)
    return null
  }
}

/**
 * 将幻灯片数据转换为HTML
 */
export function slideToHTML(slide, options = {}) {
  const { width = slide.width, height = slide.height } = options
  let html = `<div class="slide-content" style="width: ${width}px; height: ${height}px; position: relative; background: white; padding: 40px; box-sizing: border-box;">`
  
  for (let element of slide.elements) {
    if (element.type === 'text') {
      for (let para of element.paragraphs) {
        let paraStyle = ''
        if (para.style.textAlign) {
          paraStyle += `text-align: ${para.style.textAlign};`
        }
        
        if (para.runs && para.runs.length > 0) {
          // 有样式运行
          for (let run of para.runs) {
            let style = ''
            for (let key in run.style) {
              style += `${key}: ${run.style[key]};`
            }
            html += `<p style="${paraStyle}"><span style="${style}">${escapeHtml(run.text)}</span></p>`
          }
        } else {
          html += `<p style="${paraStyle}">${escapeHtml(para.text)}</p>`
        }
      }
    } else if (element.type === 'image') {
      html += `<div class="slide-image" style="text-align: center; margin: 20px 0;"><img src="${element.url}" alt="幻灯片图片" style="max-width: 100%; max-height: 400px; object-fit: contain;" /></div>`
    }
  }
  
  html += '</div>'
  return html
}

/**
 * HTML转义
 */
function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

