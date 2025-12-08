<template>
  <div class="w-full">
    <div v-if="loading" class="flex items-center justify-center h-96">
      <div class="text-center">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p class="text-gray-600">正在解析PPT文件...</p>
      </div>
    </div>
    <div v-else-if="error" class="p-8 text-center text-red-600">
      <p>{{ error }}</p>
    </div>
    <div v-else-if="slides.length > 0" class="bg-gray-100 p-8 min-h-[600px] flex items-center justify-center">
      <div
        class="bg-white shadow-2xl rounded-lg overflow-hidden"
        :style="{
          width: slideWidth + 'px',
          height: slideHeight + 'px',
          transform: `scale(${scale})`,
          transformOrigin: 'center'
        }"
      >
        <div
          v-html="slides[currentSlide - 1]?.html"
          class="w-full h-full p-8"
        ></div>
      </div>
    </div>
    <div v-else class="p-8 text-center text-gray-500">
      <p>暂无内容</p>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { parsePPTXFile, slideToHTML } from '../utils/pptxParser.js'

const props = defineProps({
  file: {
    type: File,
    required: true
  },
  currentSlide: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits(['slide-change', 'slides-loaded'])

const loading = ref(true)
const error = ref(null)
const slides = ref([])
const slideWidth = ref(960)
const slideHeight = ref(540)
const scale = ref(1)
const imageUrls = ref([]) // 存储图片URL以便清理

// 解析PPTX文件
const parsePPTX = async () => {
  loading.value = true
  error.value = null
  slides.value = []
  
  // 清理之前的图片URL
  imageUrls.value.forEach(url => URL.revokeObjectURL(url))
  imageUrls.value = []

  try {
    const parsedSlides = await parsePPTXFile(props.file)
    
    if (parsedSlides.length > 0) {
      // 提取所有图片URL以便后续清理
      parsedSlides.forEach(slide => {
        slide.elements.forEach(el => {
          if (el.type === 'image' && el.url) {
            imageUrls.value.push(el.url)
          }
        })
      })
      
      // 设置幻灯片尺寸（使用第一张幻灯片的尺寸）
      if (parsedSlides[0]) {
        slideWidth.value = parsedSlides[0].width || 960
        slideHeight.value = parsedSlides[0].height || 540
      }
      
      // 转换为HTML格式（使用实际尺寸）
      slides.value = parsedSlides.map(slide => ({
        ...slide,
        html: slideToHTML(slide, { width: slide.width || slideWidth.value, height: slide.height || slideHeight.value })
      }))
      
      emit('slides-loaded', slides.value.length)
    } else {
      error.value = '未能解析出任何幻灯片内容'
    }
  } catch (err) {
    console.error('解析PPTX错误:', err)
    error.value = '解析PPT文件失败: ' + err.message
  } finally {
    loading.value = false
  }
}


// 计算缩放比例
const calculateScale = () => {
  const container = document.querySelector('.bg-gray-100')
  if (!container) return 1
  
  const containerWidth = container.clientWidth - 64 // 减去padding
  const containerHeight = container.clientHeight - 64
  
  const scaleX = containerWidth / slideWidth.value
  const scaleY = containerHeight / slideHeight.value
  
  return Math.min(scaleX, scaleY, 1) // 不放大，只缩小
}

watch(() => props.file, () => {
  if (props.file) {
    parsePPTX()
  }
}, { immediate: true })

watch(() => props.currentSlide, () => {
  emit('slide-change', props.currentSlide)
})

onMounted(() => {
  setTimeout(() => {
    scale.value = calculateScale()
  }, 100)
  
  window.addEventListener('resize', () => {
    scale.value = calculateScale()
  })
})

onUnmounted(() => {
  // 清理图片URL
  imageUrls.value.forEach(url => URL.revokeObjectURL(url))
  imageUrls.value = []
})
</script>

<style scoped>
.slide-content {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.text-box {
  margin: 10px 0;
  padding: 10px;
  line-height: 1.6;
}

.image-placeholder {
  margin: 20px 0;
  padding: 20px;
  background: #f0f0f0;
  border: 2px dashed #ccc;
  text-align: center;
  color: #999;
}

.slide-image {
  margin: 20px 0;
  text-align: center;
}

.empty-slide {
  text-align: center;
  color: #999;
  padding: 40px;
  font-style: italic;
}
</style>

