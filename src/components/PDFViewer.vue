<template>
  <div class="w-full">
    <div v-if="loading" class="flex items-center justify-center h-96">
      <div class="text-center">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p class="text-gray-600">正在将PPT转换为PDF...</p>
        <p class="text-sm text-gray-500 mt-2">{{ progressText }}</p>
      </div>
    </div>
    <div v-else-if="error" class="p-8 text-center text-red-600">
      <p>{{ error }}</p>
      <button
        @click="convertToPDF"
        class="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
      >
        重试
      </button>
    </div>
    <div v-else-if="pdfUrl" class="w-full">
      <div class="mb-4 flex justify-center gap-2">
        <button
          @click="downloadPDF"
          class="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          下载PDF
        </button>
        <button
          @click="printPDF"
          class="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          打印
        </button>
      </div>
      <div class="w-full h-[800px] border border-gray-300 rounded-lg overflow-hidden">
        <iframe
          :src="pdfUrl"
          class="w-full h-full border-0"
          frameborder="0"
        ></iframe>
      </div>
    </div>
    <div v-else class="p-8 text-center text-gray-500">
      <p>暂无PDF内容</p>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onUnmounted } from 'vue'
import { parsePPTXFile, slideToHTML } from '../utils/pptxParser.js'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { saveAs } from 'file-saver'

const props = defineProps({
  file: {
    type: File,
    required: true
  }
})

const loading = ref(true)
const error = ref(null)
const pdfUrl = ref('')
const progressText = ref('')

// 将PPT转换为PDF
const convertToPDF = async () => {
  loading.value = true
  error.value = null
  pdfUrl.value = ''
  progressText.value = '正在解析PPT文件...'

  try {
    // 解析PPTX文件
    const slides = await parsePPTXFile(props.file)
    
    if (slides.length === 0) {
      throw new Error('未能解析出任何幻灯片内容')
    }
    
    progressText.value = `正在转换 ${slides.length} 张幻灯片为PDF...`
    
    // 创建PDF文档
    const pdf = new jsPDF({
      orientation: 'landscape', // 横向
      unit: 'px',
      format: [slides[0].width || 960, slides[0].height || 540]
    })
    
    // 为每张幻灯片创建临时DOM元素并转换为图片
    const tempContainer = document.createElement('div')
    tempContainer.style.position = 'absolute'
    tempContainer.style.left = '-9999px'
    tempContainer.style.top = '0'
    tempContainer.style.width = '960px'
    tempContainer.style.height = '540px'
    document.body.appendChild(tempContainer)
    
    for (let i = 0; i < slides.length; i++) {
      progressText.value = `正在转换第 ${i + 1} / ${slides.length} 张幻灯片...`
      
      const slide = slides[i]
      const slideElement = document.createElement('div')
      slideElement.innerHTML = slideToHTML(slide, { 
        width: slide.width || 960, 
        height: slide.height || 540 
      })
      slideElement.style.width = (slide.width || 960) + 'px'
      slideElement.style.height = (slide.height || 540) + 'px'
      slideElement.style.background = 'white'
      slideElement.style.position = 'relative'
      
      tempContainer.appendChild(slideElement)
      
      // 等待图片加载
      await waitForImages(slideElement)
      
      // 使用html2canvas转换为图片
      const canvas = await html2canvas(slideElement, {
        width: slide.width || 960,
        height: slide.height || 540,
        scale: 2, // 提高清晰度
        useCORS: true,
        logging: false
      })
      
      // 将canvas转换为图片数据
      const imgData = canvas.toDataURL('image/png', 0.95)
      
      // 如果不是第一页，添加新页
      if (i > 0) {
        pdf.addPage([slide.width || 960, slide.height || 540], 'landscape')
      }
      
      // 添加图片到PDF
      pdf.addImage(
        imgData,
        'PNG',
        0,
        0,
        slide.width || 960,
        slide.height || 540,
        undefined,
        'FAST'
      )
      
      tempContainer.removeChild(slideElement)
    }
    
    document.body.removeChild(tempContainer)
    
    // 生成PDF blob
    const pdfBlob = pdf.output('blob')
    pdfUrl.value = URL.createObjectURL(pdfBlob)
    
    progressText.value = '转换完成！'
  } catch (err) {
    console.error('转换错误:', err)
    error.value = '转换失败: ' + err.message
  } finally {
    loading.value = false
    progressText.value = ''
  }
}

// 等待图片加载完成
const waitForImages = (element) => {
  return new Promise((resolve) => {
    const images = element.querySelectorAll('img')
    if (images.length === 0) {
      resolve()
      return
    }
    
    let loaded = 0
    const total = images.length
    
    const checkComplete = () => {
      loaded++
      if (loaded === total) {
        resolve()
      }
    }
    
    images.forEach(img => {
      if (img.complete) {
        checkComplete()
      } else {
        img.onload = checkComplete
        img.onerror = checkComplete
      }
    })
    
    // 超时保护
    setTimeout(() => {
      resolve()
    }, 5000)
  })
}

// 下载PDF
const downloadPDF = async () => {
  try {
    const response = await fetch(pdfUrl.value)
    const blob = await response.blob()
    saveAs(blob, props.file.name.replace(/\.(pptx?|ppt)$/i, '.pdf'))
  } catch (err) {
    console.error('下载PDF失败:', err)
  }
}

// 打印PDF
const printPDF = () => {
  const iframe = document.createElement('iframe')
  iframe.style.display = 'none'
  iframe.src = pdfUrl.value
  document.body.appendChild(iframe)
  iframe.onload = () => {
    iframe.contentWindow.print()
    setTimeout(() => {
      document.body.removeChild(iframe)
    }, 1000)
  }
}

watch(() => props.file, () => {
  if (props.file) {
    convertToPDF()
  }
}, { immediate: true })

onUnmounted(() => {
  if (pdfUrl.value) {
    URL.revokeObjectURL(pdfUrl.value)
  }
})
</script>
