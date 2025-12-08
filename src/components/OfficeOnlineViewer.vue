<template>
  <div class="w-full">
    <div v-if="loading" class="flex items-center justify-center h-96">
      <div class="text-center">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p class="text-gray-600">正在准备在线预览...</p>
      </div>
    </div>
    <div v-else-if="error" class="p-8 text-center">
      <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-6 max-w-2xl mx-auto">
        <p class="text-yellow-800 font-semibold mb-2 text-lg">⚠️ Office在线预览说明</p>
        <p class="text-yellow-700 text-sm mb-4">
          Office Online Viewer需要文件可以通过公开URL访问。由于浏览器安全限制，本地文件无法直接使用此方式预览。
        </p>
        <div class="text-left bg-white p-4 rounded border border-yellow-200 mb-4">
          <p class="text-sm font-semibold text-gray-700 mb-2">解决方案：</p>
          <ol class="list-decimal list-inside text-sm text-gray-600 space-y-2">
            <li>将文件上传到云存储服务（如OneDrive、Google Drive、Dropbox）</li>
            <li>获取文件的公开分享链接</li>
            <li>在下方输入框中粘贴URL地址</li>
          </ol>
        </div>
        <div class="mt-4 p-4 bg-blue-50 rounded border border-blue-200">
          <p class="text-sm text-blue-800 font-semibold mb-2">手动输入文件URL：</p>
          <div class="flex gap-2">
            <input
              v-model="externalUrl"
              type="text"
              placeholder="请输入PPT文件的公开URL地址"
              class="flex-1 px-3 py-2 border border-gray-300 rounded text-sm"
            />
            <button
              @click="loadExternalUrl"
              class="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
            >
              加载
            </button>
          </div>
          <p class="text-xs text-blue-600 mt-2">
            提示：URL必须是公开可访问的，且文件格式为.pptx或.ppt
          </p>
        </div>
      </div>
    </div>
    <div v-else class="w-full h-[800px]">
      <iframe
        :src="viewerUrl"
        class="w-full h-full border-0"
        frameborder="0"
        allowfullscreen
      ></iframe>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'

const props = defineProps({
  file: {
    type: File,
    required: true
  }
})

const loading = ref(true)
const error = ref(null)
const viewerUrl = ref('')
const externalUrl = ref('')

// 尝试创建对象URL并生成预览链接
const setupViewer = async () => {
  loading.value = true
  error.value = null

  try {
    // 由于浏览器安全限制，本地文件无法直接用于Office Online Viewer
    // 这里演示如何构建URL（实际需要文件在服务器上）
    const fileUrl = URL.createObjectURL(props.file)
    
    // Office Online Viewer需要公开可访问的URL
    // 格式: https://view.officeapps.live.com/op/embed.aspx?src=FILE_URL
    const baseUrl = 'https://view.officeapps.live.com/op/embed.aspx'
    
    // 注意：这不会工作，因为blob URL不是公开可访问的
    // 实际使用时需要将文件上传到服务器或云存储
    viewerUrl.value = `${baseUrl}?src=${encodeURIComponent(fileUrl)}`
    
    // 模拟检测（实际应该检查URL是否可访问）
    setTimeout(() => {
      // 由于blob URL无法被外部服务访问，这里显示错误提示
      error.value = 'local_file'
      loading.value = false
    }, 1000)
  } catch (err) {
    console.error('设置预览错误:', err)
    error.value = err.message
    loading.value = false
  }
}

// 加载外部URL
const loadExternalUrl = () => {
  if (!externalUrl.value.trim()) {
    alert('请输入文件URL')
    return
  }
  
  const baseUrl = 'https://view.officeapps.live.com/op/embed.aspx'
  viewerUrl.value = `${baseUrl}?src=${encodeURIComponent(externalUrl.value)}`
  loading.value = false
  error.value = null
}

// 如果提供了外部URL，可以使用此方法
const useExternalUrl = (url) => {
  externalUrl.value = url
  loadExternalUrl()
}

watch(() => props.file, () => {
  if (props.file) {
    setupViewer()
  }
}, { immediate: true })

// 暴露方法供外部调用
defineExpose({
  useExternalUrl
})
</script>

