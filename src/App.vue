<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
    <div class="container mx-auto px-4 py-8">
      <!-- 标题 -->
      <div class="text-center mb-8">
        <h1 class="text-4xl font-bold text-gray-800 mb-2">PPT文件预览工具</h1>
        <p class="text-gray-600">支持多种预览方式，完整保留PPT内容和样式</p>
      </div>

      <!-- 文件上传区域 -->
      <div class="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div class="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-8 hover:border-blue-400 transition-colors">
          <input
            type="file"
            ref="fileInput"
            @change="handleFileSelect"
            accept=".pptx,.ppt"
            class="hidden"
            id="file-upload"
          />
          <label
            for="file-upload"
            class="cursor-pointer flex flex-col items-center"
          >
            <svg
              class="w-16 h-16 text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <span class="text-lg font-semibold text-gray-700 mb-2">
              点击选择PPT文件
            </span>
            <span class="text-sm text-gray-500">
              支持 .pptx 和 .ppt 格式
            </span>
          </label>
          <div v-if="selectedFile" class="mt-4 text-center">
            <p class="text-sm text-gray-600">
              已选择: <span class="font-semibold">{{ selectedFile.name }}</span>
            </p>
            <button
              @click="clearFile"
              class="mt-2 text-sm text-red-500 hover:text-red-700"
            >
              清除文件
            </button>
          </div>
        </div>
      </div>

      <!-- 预览方式选择 -->
      <div v-if="selectedFile" class="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 class="text-xl font-semibold text-gray-800 mb-4">选择预览方式</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            v-for="mode in previewModes"
            :key="mode.id"
            @click="currentMode = mode.id"
            :class="[
              'p-4 rounded-lg border-2 transition-all',
              currentMode === mode.id
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            ]"
          >
            <div class="text-2xl mb-2">{{ mode.icon }}</div>
            <div class="font-semibold text-gray-800">{{ mode.name }}</div>
            <div class="text-xs text-gray-500 mt-1">{{ mode.description }}</div>
          </button>
        </div>
      </div>

      <!-- 预览区域 -->
      <div v-if="selectedFile" class="bg-white rounded-lg shadow-lg p-6">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-gray-800">
            {{ getCurrentModeName() }}预览
          </h2>
          <div class="flex gap-2">
            <button
              v-if="currentMode === 'pptxjs' && currentSlide > 1"
              @click="previousSlide"
              class="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              上一页
            </button>
            <span
              v-if="currentMode === 'pptxjs'"
              class="px-4 py-2 bg-gray-100 text-gray-700 rounded"
            >
              {{ currentSlide }} / {{ totalSlides }}
            </span>
            <button
              v-if="currentMode === 'pptxjs' && currentSlide < totalSlides"
              @click="nextSlide"
              class="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              下一页
            </button>
          </div>
        </div>

        <div class="border border-gray-200 rounded-lg overflow-hidden">
          <!-- PPTX.js 预览 -->
          <PPTXJSViewer
            v-if="currentMode === 'pptxjs'"
            :file="selectedFile"
            :currentSlide="currentSlide"
            @slide-change="handleSlideChange"
            @slides-loaded="handleSlidesLoaded"
          />

          <!-- Office Online Viewer -->
          <OfficeOnlineViewer
            v-if="currentMode === 'office'"
            :file="selectedFile"
          />

          <!-- 图片预览 -->
          <ImagePreviewViewer
            v-if="currentMode === 'image'"
            :file="selectedFile"
          />

          <!-- PDF预览 -->
          <PDFViewer
            v-if="currentMode === 'pdf'"
            :file="selectedFile"
          />
        </div>
      </div>

      <!-- 对比说明 -->
      <div v-if="selectedFile" class="bg-white rounded-lg shadow-lg p-6 mt-6">
        <h2 class="text-xl font-semibold text-gray-800 mb-4">预览方式对比</h2>
        <div class="overflow-x-auto">
          <table class="w-full text-left">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-sm font-semibold text-gray-700">预览方式</th>
                <th class="px-4 py-3 text-sm font-semibold text-gray-700">优点</th>
                <th class="px-4 py-3 text-sm font-semibold text-gray-700">缺点</th>
                <th class="px-4 py-3 text-sm font-semibold text-gray-700">适用场景</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr>
                <td class="px-4 py-3 font-medium text-gray-800">PPTX.js解析</td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  完全本地化、可自定义样式、支持交互
                </td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  复杂样式可能不完整、需要处理兼容性
                </td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  需要完全控制渲染的场景
                </td>
              </tr>
              <tr>
                <td class="px-4 py-3 font-medium text-gray-800">Office在线预览</td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  样式完整、支持编辑、官方支持
                </td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  需要网络、依赖微软服务
                </td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  有网络环境的在线预览
                </td>
              </tr>
              <tr>
                <td class="px-4 py-3 font-medium text-gray-800">图片预览</td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  样式完整、加载快速、兼容性好
                </td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  需要后端转换、文件体积大
                </td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  需要快速预览、不要求交互
                </td>
              </tr>
              <tr>
                <td class="px-4 py-3 font-medium text-gray-800">PDF预览</td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  跨平台兼容、样式稳定
                </td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  需要转换、可能丢失动画
                </td>
                <td class="px-4 py-3 text-sm text-gray-600">
                  需要打印或长期保存
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import PPTXJSViewer from './components/PPTXJSViewer.vue'
import OfficeOnlineViewer from './components/OfficeOnlineViewer.vue'
import ImagePreviewViewer from './components/ImagePreviewViewer.vue'
import PDFViewer from './components/PDFViewer.vue'

const fileInput = ref(null)
const selectedFile = ref(null)
const currentMode = ref('pptxjs')
const currentSlide = ref(1)
const totalSlides = ref(1)

const previewModes = [
  {
    id: 'pptxjs',
    name: 'PPTX.js解析',
    icon: '📄',
    description: '本地解析渲染'
  },
  {
    id: 'office',
    name: 'Office在线',
    icon: '🌐',
    description: '微软官方预览'
  },
  {
    id: 'image',
    name: '图片预览',
    icon: '🖼️',
    description: '转换为图片'
  },
  {
    id: 'pdf',
    name: 'PDF预览',
    icon: '📑',
    description: '转换为PDF'
  }
]

const handleFileSelect = (event) => {
  const file = event.target.files[0]
  if (file) {
    if (file.name.endsWith('.pptx') || file.name.endsWith('.ppt')) {
      selectedFile.value = file
      currentSlide.value = 1
    } else {
      alert('请选择PPT或PPTX文件')
    }
  }
}

const clearFile = () => {
  selectedFile.value = null
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const getCurrentModeName = () => {
  const mode = previewModes.find(m => m.id === currentMode.value)
  return mode ? mode.name : '未知'
}

const handleSlideChange = (slide) => {
  currentSlide.value = slide
}

const handleSlidesLoaded = (total) => {
  totalSlides.value = total
}

const previousSlide = () => {
  if (currentSlide.value > 1) {
    currentSlide.value--
  }
}

const nextSlide = () => {
  if (currentSlide.value < totalSlides.value) {
    currentSlide.value++
  }
}
</script>

