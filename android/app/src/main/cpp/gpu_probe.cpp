// Que ofrece el driver de Vulkan elegido (el del telefono o uno importado), sin arrancar el juego: GpuProbeService lo
// llama en un proceso aparte, asi que un driver que se cuelga no arrastra al lanzador. Adaptado de nfsmw-android (codepdbh).
#include <dlfcn.h>
#include <jni.h>
#include <vulkan/vulkan.h>

#include <algorithm>
#include <string>
#include <vector>

#include <rex/ui/vulkan/android_gpu_driver.h>

namespace {

std::string Json(const std::string &value) {
  std::string out = "\"";
  for (unsigned char c : value) {
    if (c == '\\' || c == '"')
      out += '\\';
    if (c >= 32)
      out += char(c);
  }
  return out + '"';
}
std::string Error(const std::string &what) { return "{\"loaded\":false,\"error\":" + Json(what) + "}"; }
const char *Bool(bool b) { return b ? "true" : "false"; }

std::string Probe(const char *hooks, const char *temp, const char *directory, const char *library) {
  void *handle = rex_android_open_vulkan(hooks, temp, directory, library);
  if (!handle)
    return Error("no se pudo abrir el driver");
  auto get = reinterpret_cast<PFN_vkGetInstanceProcAddr>(dlsym(handle, "vkGetInstanceProcAddr"));
  if (!get)
    return Error("el driver no tiene vkGetInstanceProcAddr");
  auto create = reinterpret_cast<PFN_vkCreateInstance>(get(nullptr, "vkCreateInstance"));
  auto version = reinterpret_cast<PFN_vkEnumerateInstanceVersion>(get(nullptr, "vkEnumerateInstanceVersion"));
  uint32_t loader = VK_API_VERSION_1_0;
  if (version)
    version(&loader);
  VkApplicationInfo app{VK_STRUCTURE_TYPE_APPLICATION_INFO};
  app.apiVersion = std::min<uint32_t>(loader, VK_API_VERSION_1_4);
  VkInstanceCreateInfo info{VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO};
  info.pApplicationInfo = &app;
  VkInstance instance = VK_NULL_HANDLE;
  VkResult result = create ? create(&info, nullptr, &instance) : VK_ERROR_INITIALIZATION_FAILED;
  if (result != VK_SUCCESS)
    return Error("vkCreateInstance " + std::to_string(int(result)));
#define FN(name) auto name = reinterpret_cast<PFN_##name>(get(instance, #name))
  FN(vkEnumeratePhysicalDevices);
  FN(vkGetPhysicalDeviceProperties);
  FN(vkGetPhysicalDeviceProperties2);
  FN(vkGetPhysicalDeviceFeatures);
  FN(vkGetPhysicalDeviceFeatures2);
  FN(vkGetPhysicalDeviceFormatProperties);
  FN(vkEnumerateDeviceExtensionProperties);
  FN(vkCreateDevice);
  FN(vkDestroyDevice);
  FN(vkDestroyInstance);
#undef FN
  if (!vkEnumeratePhysicalDevices || !vkGetPhysicalDeviceProperties || !vkGetPhysicalDeviceFeatures ||
      !vkGetPhysicalDeviceFormatProperties || !vkEnumerateDeviceExtensionProperties || !vkCreateDevice || !vkDestroyDevice ||
      !vkDestroyInstance)
    return Error("faltan funciones de Vulkan");
  uint32_t count = 0;
  vkEnumeratePhysicalDevices(instance, &count, nullptr);
  if (!count) {
    vkDestroyInstance(instance, nullptr);
    return Error("el driver no encuentra la GPU");
  }
  std::vector<VkPhysicalDevice> devices(count);
  vkEnumeratePhysicalDevices(instance, &count, devices.data());
  const VkPhysicalDevice gpu = devices[0];
  VkPhysicalDeviceProperties props{};
  vkGetPhysicalDeviceProperties(gpu, &props);
  VkPhysicalDeviceFeatures features{};
  vkGetPhysicalDeviceFeatures(gpu, &features);
  std::vector<VkExtensionProperties> list;
  vkEnumerateDeviceExtensionProperties(gpu, nullptr, &count, nullptr);
  list.resize(count);
  vkEnumerateDeviceExtensionProperties(gpu, nullptr, &count, list.data());
  const auto has = [&](const char *name) {
    return std::any_of(list.begin(), list.end(), [&](const auto &e) { return std::string(e.extensionName) == name; });
  };
  VkPhysicalDeviceDescriptorIndexingFeatures indexing{VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_DESCRIPTOR_INDEXING_FEATURES};
  VkPhysicalDeviceBufferDeviceAddressFeatures address{VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_BUFFER_DEVICE_ADDRESS_FEATURES};
  const bool v12 = props.apiVersion >= VK_API_VERSION_1_2;
  const bool v14 = props.apiVersion >= VK_API_VERSION_1_4;
  if (vkGetPhysicalDeviceFeatures2) {
    VkPhysicalDeviceFeatures2 f2{VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_FEATURES_2};
    void **next = &f2.pNext;
    if (v12 || has(VK_EXT_DESCRIPTOR_INDEXING_EXTENSION_NAME)) {
      *next = &indexing;
      next = &indexing.pNext;
    }
    if (v12 || has(VK_KHR_BUFFER_DEVICE_ADDRESS_EXTENSION_NAME))
      *next = &address;
    vkGetPhysicalDeviceFeatures2(gpu, &f2);
  }
  VkPhysicalDeviceDriverProperties driver{VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_DRIVER_PROPERTIES};
  if (vkGetPhysicalDeviceProperties2 && (v12 || has(VK_KHR_DRIVER_PROPERTIES_EXTENSION_NAME))) {
    VkPhysicalDeviceProperties2 p2{VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_PROPERTIES_2};
    p2.pNext = &driver;
    vkGetPhysicalDeviceProperties2(gpu, &p2);
  }
  // Un driver que enumera la GPU puede no saber usarla: se crea un dispositivo de verdad.
  const float priority = 1.0f;
  VkDeviceQueueCreateInfo queue{VK_STRUCTURE_TYPE_DEVICE_QUEUE_CREATE_INFO};
  queue.queueCount = 1;
  queue.pQueuePriorities = &priority;
  const char *swapchain = VK_KHR_SWAPCHAIN_EXTENSION_NAME;
  VkDeviceCreateInfo device_info{VK_STRUCTURE_TYPE_DEVICE_CREATE_INFO};
  device_info.queueCreateInfoCount = 1;
  device_info.pQueueCreateInfos = &queue;
  device_info.enabledExtensionCount = 1;
  device_info.ppEnabledExtensionNames = &swapchain;
  VkDevice device = VK_NULL_HANDLE;
  result = vkCreateDevice(gpu, &device_info, nullptr, &device);
  if (result == VK_SUCCESS)
    vkDestroyDevice(device, nullptr);

  const auto sampled = [&](VkFormat format) {
    VkFormatProperties f{};
    vkGetPhysicalDeviceFormatProperties(gpu, format, &f);
    return (f.optimalTilingFeatures & VK_FORMAT_FEATURE_SAMPLED_IMAGE_BIT) != 0;
  };
  const auto depth = [&](VkFormat format) {
    VkFormatProperties f{};
    vkGetPhysicalDeviceFormatProperties(gpu, format, &f);
    return (f.optimalTilingFeatures & VK_FORMAT_FEATURE_DEPTH_STENCIL_ATTACHMENT_BIT) != 0;
  };
  std::string out = "{\"loaded\":true,\"device\":" + std::to_string(int(result)) + ",\"gpu\":" + Json(props.deviceName) +
                    ",\"vulkan\":\"" + std::to_string(VK_VERSION_MAJOR(props.apiVersion)) + "." +
                    std::to_string(VK_VERSION_MINOR(props.apiVersion)) + "." + std::to_string(VK_VERSION_PATCH(props.apiVersion)) +
                    "\",\"driver\":" + Json(std::string(driver.driverName) + " " + driver.driverInfo) +
                    ",\"vendor\":" + std::to_string(props.vendorID) + ",\"driverVersion\":" + std::to_string(props.driverVersion);
  const std::pair<const char *, bool> flags[] = {
      {"vulkan14", v14},
      {"descriptorIndexing", indexing.runtimeDescriptorArray && indexing.descriptorBindingPartiallyBound},
      {"bufferDeviceAddress", address.bufferDeviceAddress},
      {"shaderInt64", features.shaderInt64},
      {"geometryShader", features.geometryShader},
      {"textureBC", features.textureCompressionBC},
      {"bc1", sampled(VK_FORMAT_BC1_RGBA_UNORM_BLOCK)},
      {"bc3", sampled(VK_FORMAT_BC3_UNORM_BLOCK)},
      {"bc5", sampled(VK_FORMAT_BC5_UNORM_BLOCK)},
      {"d24s8", depth(VK_FORMAT_D24_UNORM_S8_UINT)},
      {"d32s8", depth(VK_FORMAT_D32_SFLOAT_S8_UINT)},
      {"independentBlend", features.independentBlend},
      {"depthClamp", features.depthClamp},
      {"dualSrcBlend", features.dualSrcBlend},
      {"clipDistance", features.shaderClipDistance},
      {"wideLines", features.wideLines},
      {"sampleRateShading", features.sampleRateShading},
      {"scalarBlockLayout", has(VK_EXT_SCALAR_BLOCK_LAYOUT_EXTENSION_NAME) || v12},
  };
  for (const auto &[name, on] : flags)
    out += std::string(",\"") + name + "\":" + Bool(on);
  out += ",\"descriptorSets\":" + std::to_string(props.limits.maxBoundDescriptorSets) +
         ",\"pushConstants\":" + std::to_string(props.limits.maxPushConstantsSize) +
         ",\"vertexAttributes\":" + std::to_string(props.limits.maxVertexInputAttributes) +
         ",\"vertexOutputs\":" + std::to_string(props.limits.maxVertexOutputComponents) +
         ",\"sampledImages\":" + std::to_string(props.limits.maxPerStageDescriptorSampledImages) + "}";
  vkDestroyInstance(instance, nullptr);
  return out;
}

}  // namespace

extern "C" JNIEXPORT jstring JNICALL Java_com_pes18_androidevolved_GpuProbeService_nativeProbe(
    JNIEnv *env, jclass, jstring hooks, jstring temp, jstring directory, jstring library) {
  std::string text[4];
  const jstring in[4] = {hooks, temp, directory, library};
  for (int i = 0; i < 4; ++i)
    if (const char *c = in[i] ? env->GetStringUTFChars(in[i], nullptr) : nullptr) {
      text[i] = c;
      env->ReleaseStringUTFChars(in[i], c);
    }
  return env->NewStringUTF(Probe(text[0].c_str(), text[1].c_str(), text[2].c_str(), text[3].c_str()).c_str());
}
