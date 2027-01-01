// Puente entre la Activity (android/app/src/main/java) y el juego: tactil, ajustes en vivo, errores nativos.
// Adaptado de nfsmw-android (codepdbh).
#include <jni.h>

#include <algorithm>
#include <atomic>
#include <cstdio>
#include <cstdlib>
#include <filesystem>
#include <string>
#include <system_error>
#include <unistd.h>

#include <rex/cvar.h>
#include <rex/input/sdl/sdl_input_driver.h>

#include "renut_engine/perf/frame_stats.h"

extern std::atomic<uint32_t> g_pes18_game_interval;  // d3d/hooks/state.cpp
namespace renut::gpu {
extern std::atomic<bool> g_android_paused;  // gpu/backend/present.cpp
uint64_t FramesDrawn();
}

namespace {

// Los mensajes de plume y del driver salen por stderr, que en Android se pierde: van a logs/stderr.log, que el
// lanzador incluye en el informe.
[[maybe_unused]] const bool g_stderr_to_file = [] {
  const char *folder = std::getenv("REX_APP_FOLDER");
  if (!folder || !*folder)
    return false;
  std::error_code ec;
  const std::filesystem::path logs = std::filesystem::path(folder) / "logs";
  std::filesystem::create_directories(logs, ec);
  if (FILE *f = std::fopen((logs / "stderr.log").c_str(), "w")) {
    dup2(fileno(f), STDERR_FILENO);
    std::fclose(f);
    setvbuf(stderr, nullptr, _IOLBF, 1024);
    return true;
  }
  return false;
}();

std::string Text(JNIEnv *env, jstring value) {
  if (!value)
    return {};
  const char *chars = env->GetStringUTFChars(value, nullptr);
  std::string text(chars ? chars : "");
  if (chars)
    env->ReleaseStringUTFChars(value, chars);
  return text;
}

}  // namespace

extern "C" JNIEXPORT void JNICALL Java_com_pes18_androidevolved_NativeBridge_setTouchState(
    JNIEnv *, jclass, jint buttons, jint left_x, jint left_y, jint right_x, jint right_y, jint left_trigger,
    jint right_trigger) {
  rex_sdl_set_touch_gamepad_state(uint16_t(buttons), int16_t(left_x), int16_t(left_y), int16_t(right_x),
                                  int16_t(right_y), uint8_t(left_trigger), uint8_t(right_trigger));
}

// Un ajuste con el juego en marcha (los que se leen a cada fotograma). false: no existe o no admite el valor.
extern "C" JNIEXPORT jboolean JNICALL Java_com_pes18_androidevolved_NativeBridge_setOption(JNIEnv *env, jclass, jstring name,
                                                                                 jstring value) {
  return rex::cvar::SetFlagByName(Text(env, name), Text(env, value)) ? JNI_TRUE : JNI_FALSE;
}

void BlurSetFrameCapLive(int fps);
extern "C" JNIEXPORT void JNICALL Java_com_pes18_androidevolved_NativeBridge_setFrameCap(JNIEnv *, jclass, jint fps) {
  BlurSetFrameCapLive(fps);
}

// En segundo plano el juego se detiene (WaitForAndroidWindow, present.cpp).
extern "C" JNIEXPORT void JNICALL Java_com_pes18_androidevolved_NativeBridge_setPaused(JNIEnv *, jclass, jboolean paused) {
  renut::gpu::g_android_paused.store(paused == JNI_TRUE, std::memory_order_release);
}

// Los FPS del juego (un fotograma por D3DDevice_Swap), para el contador de la Activity.
extern "C" JNIEXPORT jfloat JNICALL Java_com_pes18_androidevolved_NativeBridge_speed(JNIEnv *, jclass) {
  const double target = g_pes18_game_interval.load(std::memory_order_relaxed) == 2 ? 30.0 : 60.0;
  return jfloat(std::min(100.0, renut::frame_stats::Get().fps * 100.0 / target));
}
extern "C" JNIEXPORT jlong JNICALL Java_com_pes18_androidevolved_NativeBridge_framesDrawn(JNIEnv *, jclass) {
  return jlong(renut::gpu::FramesDrawn());
}
