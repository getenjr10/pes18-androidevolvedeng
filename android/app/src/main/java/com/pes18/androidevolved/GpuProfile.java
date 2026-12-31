package com.pes18.androidevolved;

import android.app.ActivityManager;
import android.content.Context;
import android.os.Build;
import java.io.File;
import java.nio.file.Files;
import java.util.Locale;
import org.json.JSONObject;

/** Que GPU tiene el telefono y que ajustes le van: Adreno (Snapdragon), Mali / Immortalis (Dimensity, Helio, Exynos,
 *  Tensor), Xclipse (Exynos 2200 en adelante) y PowerVR (algunos Helio y Tensor G5). */
final class GpuProfile {
    enum Family { ADRENO, MALI, XCLIPSE, POWERVR, OTHER }
    final Family family; final int model; final String name, resolution; final int ramMb;
    private static GpuProfile cached;

    private GpuProfile(Context c) {
        String gpu = "";
        try { gpu = new JSONObject(GameOptions.prefs(c).getString("gpu_report", "{}")).optString("gpu", ""); } catch (Exception ignored) { }
        if (gpu.isEmpty()) gpu = kgslModel();
        name = gpu.replace("Turnip ", "").replace("(TM) ", "").replaceAll("(Adreno \\d+)v\\d+", "$1");
        String g = gpu.toLowerCase(Locale.ROOT);
        family = g.contains("adreno") ? Family.ADRENO : g.contains("mali") || g.contains("immortalis") ? Family.MALI
                : g.contains("xclipse") ? Family.XCLIPSE : g.contains("powervr") || g.contains("img") ? Family.POWERVR : Family.OTHER;
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("(\\d{2,4})").matcher(g);
        model = m.find() ? Integer.parseInt(m.group(1)) : 0;
        ActivityManager.MemoryInfo mem = new ActivityManager.MemoryInfo();
        ((ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(mem);
        ramMb = (int) (mem.totalMem >> 20);
        resolution = pick();
    }
    static synchronized GpuProfile of(Context c) { return cached != null ? cached : (cached = new GpuProfile(c)); }
    static synchronized void forget() { cached = null; }

    // El juego dibuja en 1280x720 en la Xbox 360. Las GPU de gama de entrada van a 480p; el resto, a la original, y las de gama alta, a 1080p.
    private String pick() {
        boolean slow, fast = false;
        switch (family) {
            case ADRENO: slow = model > 0 && (model < 630 || model == 642 && ramMb < 5000 || model == 702 || model == 710); fast = model >= 730 && model != 810; break;
            case MALI: slow = model >= 31 && model <= 57 || model == 68 || model == 71 && ramMb < 5000 || model == 72 && ramMb < 6000; fast = model >= 715 && model < 1000; break;
            case POWERVR: slow = true; break;
            case XCLIPSE: slow = false; fast = model >= 940; break;
            default: slow = ramMb < 5000;
        }
        return slow ? "480p" : fast ? "1080p" : "720p";
    }
    private static String kgslModel() {
        try { return new String(Files.readAllBytes(new File("/sys/class/kgsl/kgsl-3d0/gpu_model").toPath())).trim().replace("Adreno", "Adreno "); }
        catch (Exception e) { return ""; }
    }
    /** Adreno 8xx (Snapdragon 8 Elite y hermanos): con el Turnip incluido la imagen llega rota a la pantalla. */
    static boolean adreno8(Context c) {
        if (of(c).family == Family.ADRENO && of(c).model > 0) return of(c).model >= 800;
        return Build.VERSION.SDK_INT >= 31 && Build.SOC_MODEL.matches("SM8(735|750|845|850).*");
    }
    /** Adreno 630 (Snapdragon 845): 720p nativo (1x) con FXAA off y replay auto para evitar black screen y lag. */
    static boolean adreno630(Context c) {
        if (of(c).family == Family.ADRENO && of(c).model == 630) return true;
        return Build.VERSION.SDK_INT >= 31 && Build.SOC_MODEL.matches("SDM845.*");
    }
    static String soc() {
        if (Build.VERSION.SDK_INT >= 31 && !Build.SOC_MODEL.equals(Build.UNKNOWN)) return Build.SOC_MANUFACTURER + " " + Build.SOC_MODEL;
        return Build.HARDWARE;
    }
    String describe() { return (name.isEmpty() ? "GPU sin comprobar" : name) + " · " + soc() + " · " + Math.round(ramMb / 1024f) + " GB de RAM"; }
}
