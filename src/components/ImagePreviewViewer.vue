<template>
  <div class="w-full">
    <div v-if="loading" class="flex items-center justify-center h-96">
      <div class="text-center">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p class="text-gray-600">正在将PPT转换为图片...</p>
        <p class="text-sm text-gray-500 mt-2">{{ progressText }}</p>
      </div>
    </div>
    <div v-else-if="error" class="p-8 text-center text-red-600">
      <p>{{ error }}</p>
      <button
        @click="convertToImages"
        class="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
      >
        重试
      </button>
    </div>
    <div v-else-if="images.length > 0" class="p-4">
      <div class="flex justify-center items-center mb-4">
        <button
          v-if="currentIndex > 0"
          @click="previousImage"
          class="px-4 py-2 bg-blue-500 text-white rounded-l hover:bg-blue-600"
        >
          上一张
        </button>
        <span class="px-4 py-2 bg-gray-100 text-gray-700">
          {{ currentIndex + 1 }} / {{ images.length }}
        </span>
        <button
          v-if="currentIndex < images.length - 1"
          @click="nextImage"
          class="px-4 py-2 bg-blue-500 text-white rounded-r hover:bg-blue-600"
        >
          下一张
        </button>
        <button
          @click="downloadAll"
          class="ml-4 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          下载全部
        </button>
      </div>
      <div class="flex justify-center items-center bg-gray-100 min-h-[600px] rounded-lg p-4">
        <img
          :src="images[currentIndex]"
          :alt="`幻灯片 ${currentIndex + 1}`"
          class="max-w-full max-h-[600px] object-contain shadow-lg rounded"
        />
      </div>
      <!-- 缩略图导航 -->
      <div class="mt-4 flex gap-2 overflow-x-auto pb-2">
        <img
          v-for="(img, index) in images"
          :key="index"
          :src="img"
          @click="currentIndex = index"
          :class="[
            'w-24 h-16 object-cover rounded cursor-pointer border-2 transition-all flex-shrink-0',
            currentIndex === index ? 'border-blue-500' : 'border-gray-200 hover:border-gray-400'
          ]"
          :alt="`缩略图 ${index + 1}`"
        />
      </div>
    </div>
    <div v-else class="p-8 text-center text-gray-500">
      <p>暂无图片</p>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onUnmounted } from 'vue'
import { parsePPTXFile, slideToHTML } from '../utils/pptxParser.js'
import html2canvas from 'html2canvas'
import { saveAs } from 'file-saver'

const props = defineProps({
  file: {
    type: File,
    required: true
  }
})

const loading = ref(true)
const error = ref(null)
const images = ref([])
const currentIndex = ref(0)
const progressText = ref('')
const imageUrls = ref([]) // 存储blob URL以便清理

// 将PPT转换为图片
const convertToImages = async () => {
  loading.value = true
  error.value = null
  images.value = []
  progressText.value = '正在解析PPT文件...'
  
  // 清理之前的图片URL
  imageUrls.value.forEach(url => URL.revokeObjectURL(url))
  imageUrls.value = []

  try {
    // 解析PPTX文件
    const slides = await parsePPTXFile(props.file)
    
    if (slides.length === 0) {
      throw new Error('未能解析出任何幻灯片内容')
    }
    
    progressText.value = `正在转换 ${slides.length} 张幻灯片...`
    
    // 为每张幻灯片创建临时DOM元素并转换为图片
    const tempContainer = document.createElement('div')
    tempContainer.style.position = 'absolute'
    tempContainer.style.left = '-9999px'
    tempContainer.style.top = '0'
    tempContainer.style.width = '960px'
    tempContainer.style.height = '540px'
    document.body.appendChild(tempContainer)
    
    const convertedImages = []
    
    for (let i = 0; i < slides.length; i++) {
      progressText.value = `正在转换第 ${i + 1} / ${slides.length} 张幻灯片...`
      
      const slide = slides[i]
      const slideElement = document.createElement('div')
      slideElement.innerHTML = slideToHTML(slide, { width: slide.width || 960, height: slide.height || 540 })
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
      
      // 转换为blob URL
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob)
          convertedImages.push(url)
          imageUrls.value.push(url)
        }
      }, 'image/png', 0.95)
      
      // 等待blob创建完成
      await new Promise(resolve => setTimeout(resolve, 100))
      
      tempContainer.removeChild(slideElement)
    }
    
    document.body.removeChild(tempContainer)
    
    images.value = convertedImages
    currentIndex.value = 0
    
    if (images.value.length === 0) {
      throw new Error('图片转换失败')
    }
    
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

// 下载所有图片
const downloadAll = async () => {
  for (let i = 0; i < images.value.length; i++) {
    try {
      const response = await fetch(images.value[i])
      const blob = await response.blob()
      saveAs(blob, `幻灯片_${i + 1}.png`)
      // 延迟以避免浏览器阻止多个下载
      await new Promise(resolve => setTimeout(resolve, 300))
    } catch (err) {
      console.error('下载图片失败:', err)
    }
  }
}

const previousImage = () => {
  if (currentIndex.value > 0) {
    currentIndex.value--
  }
}

const nextImage = () => {
  if (currentIndex.value < images.value.length - 1) {
    currentIndex.value++
  }
}

watch(() => props.file, () => {
  if (props.file) {
    convertToImages()
  }
}, { immediate: true })

onUnmounted(() => {
  // 清理图片URL
  imageUrls.value.forEach(url => URL.revokeObjectURL(url))
  imageUrls.value = []
})
</script>
