package com.pes18.androidevolved;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.List;

/** Lo que se elige en el lanzador, y como llega al juego: --clave=valor en la linea de ordenes de libmain. */
final class GameOptions {
    static final String LANGUAGE = "language", RESOLUTION = "resolution", FPS = "fps", REPLAY_FPS = "replay_fps",
            MENU_AHEAD = "menu_ahead", PIPELINE_WAIT = "pipeline_wait", ASPECT = "aspect", MSAA = "msaa", FXAA = "fxaa",
            SHOW_FPS = "show_fps", THERMAL_LIMIT = "thermal_limit", SHADOWS = "shadows", STADIUM = "stadium", CAMERA = "camera",
            COLOR_PROFILE = "color_profile", CORES = "cores", LOG = "log";

    static final class Option {
        final String key, title, def; final String[] values, labels;
        Option(String key, String title, String def, String[] values, String[] labels) { this.key = key; this.title = title; this.def = def; this.values = values; this.labels = labels; }
        String label(String v) { for (int i = 0; i < values.length; i++) if (values[i].equals(v)) return labels[i]; return labels[0]; }
    }
    static final Option[] ALL = {
        new Option(LANGUAGE, "Idioma", "auto", new String[] {"auto", "mex", "eng", "ger", "fra", "ita"},
                new String[] {"Automático", "Español latino · con el mod", "Inglés", "Alemán", "Francés", "Italiano"}),
        new Option(RESOLUTION, "Resolución", "auto", new String[] {"auto", "360p", "480p", "540p", "720p", "1080p"},
                new String[] {"Automática", "360p · la más rápida", "480p · rápida y estable", "540p · beta (sin probar)", "720p · la original", "1080p · beta (pesada)"}),
        new Option(FPS, "Imágenes por segundo", "60", new String[] {"60", "30", "120"}, new String[] {"Hasta 60", "30 · menos calor y batería", "Hasta 120"}),
        new Option(REPLAY_FPS, "FPS en repetición de gol", "auto", new String[] {"60", "auto", "30"},
                new String[] {"60 · sin bajón en replay", "Automático 60/30", "30 · más estable en GPU lenta"}),
        new Option(MENU_AHEAD, "Fluidez del menú (club)", "true", new String[] {"true", "false"},
                new String[] {"Fluido · sin pausa de menú", "Estricto · original (0 frames)"}),
        new Option(PIPELINE_WAIT, "Espera de shaders (ms)", "50", new String[] {"0", "33", "50", "100"},
                new String[] {"0 ms · más fluido (pop-in)", "33 ms · rápido", "50 ms · equilibrado", "100 ms · evita campo vacío"}),
        new Option(SHADOWS, "Bayangan", "full", new String[] {"full", "reduced", "off"},
                new String[] {"Penuh", "Dikurangi", "Mati"}),
        new Option(STADIUM, "Penonton stadion", "full", new String[] {"full", "reduced", "off"},
                new String[] {"Penuh", "Dikurangi", "Mati"}),
        new Option(CAMERA, "Gaya kamera", "Original", new String[] {"Original", "Broadcast", "FC26-style"},
                new String[] {"PES 2018 asli", "Broadcast lebar", "FC26-style lebar"}),
        new Option(COLOR_PROFILE, "Profil warna", "Original", new String[] {"Original", "Modern", "Vibrant"},
                new String[] {"PES 2018 asli", "Kontras dan cahaya modern", "Lebih cerah dan lebih hidup"}),
        new Option(ASPECT, "Imagen", "fit", new String[] {"fit", "stretch"}, new String[] {"16:9 original", "Toda la pantalla"}),
        new Option(MSAA, "Suavizado extra", "1", new String[] {"1", "2", "4"}, new String[] {"Desactivado", "MSAA 2x", "MSAA 4x"}),
        new Option(FXAA, "Suavizado del juego", "false", new String[] {"true", "false"}, new String[] {"FXAA, como en la consola", "Desactivado · más rápido"}),
        new Option(CORES, "Núcleos rápidos", "true", new String[] {"true", "false"}, new String[] {"Solo los rápidos", "Los que decida Android"}),
        new Option(SHOW_FPS, "Contador de FPS", "false", new String[] {"false", "true"}, new String[] {"Oculto", "Visible"}),
        new Option(LOG, "Registro", "info", new String[] {"info", "debug", "off"}, new String[] {"Normal", "Detallado", "Desactivado"}),
    };

    private GameOptions() {}
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("pes18", Context.MODE_MULTI_PROCESS); }
    static String get(Context c, String key) {
        for (Option o : ALL) if (o.key.equals(key)) {
            String v = prefs(c).getString(key, o.def);
            for (String x : o.values) if (x.equals(v)) return v;
            return o.def;
        }
        return "";
    }
    static void set(Context c, String key, String value) { prefs(c).edit().putString(key, value).commit(); }

    static String resolution(Context c) {
        String r = get(c, RESOLUTION);
        return r.equals("auto") ? GpuProfile.of(c).resolution : r;
    }
    /** El codigo de tres letras del idioma. El español latino solo existe si el mod que lo trae esta puesto. */
    static String language(Context c) {
        String l = get(c, LANGUAGE);
        if (l.equals("auto") || l.equals("mex")) return GameFiles.hasArchive(c, "dt20_mex_x36.cpk") ? "mex" : "eng";
        return l;
    }
    static void arguments(Context c, List<String> args) {
        // El juego decide su idioma con el de la consola y, para el español, con el pais (71: Mexico).
        String l = language(c);
        args.add("--language=" + (l.equals("mex") ? "Spanish" : l.equals("ger") ? "German" : l.equals("fra") ? "French" : l.equals("ita") ? "Italian" : "English"));
        if (l.equals("mex")) args.add("--user_country=71");
        args.add("--renut_resolution=" + resolution(c));
        args.add("--pes18_draw_fps=" + get(c, FPS));
        String replayFps = get(c, REPLAY_FPS);
        args.add("--pes18_frame_target_auto=" + (!replayFps.equals("60")));
        args.add("--pes18_cinematic_fps=" + (replayFps.equals("60") ? "60" : "30"));
        args.add("--pes18_cinematic_hold_ms=" + (replayFps.equals("60") ? "250" : replayFps.equals("auto") ? "500" : "1000"));
        args.add("--renut_limiter_spin_hint=false");
        args.add("--pes18_menu_frames_ahead0=" + get(c, MENU_AHEAD).equals("false"));
        args.add("--pes18_pipeline_wait_ms=" + get(c, PIPELINE_WAIT));
        String shadows = get(c, SHADOWS);
        args.add("--disable_shadows=" + shadows.equals("off"));
        args.add("--disable_cao=" + !shadows.equals("full"));
        String stadium = get(c, STADIUM);
        args.add("--pes18_crowd_merge=" + stadium.equals("full"));
        args.add("--pes18_crowd_keep_depth=" + !stadium.equals("off"));
        args.add("--pes18_host_mips_skip=" + (stadium.equals("full") ? "0" : stadium.equals("reduced") ? "1" : "31"));
        args.add("--pes18_camera_preset=" + get(c, CAMERA));
        String color = get(c, COLOR_PROFILE);
        args.add("--banjo_renut_game_gamma=" + !color.equals("Original"));
        args.add("--ssasr_brightness=" + (color.equals("Original") ? "0" : color.equals("Modern") ? "1" : "2"));
        args.add("--pes18_fxaa=" + get(c, FXAA));
        args.add("--msaa_level=" + get(c, MSAA));
        args.add("--pes18_present_stretch=" + get(c, ASPECT).equals("stretch"));
        args.add("--pes18_android_big_cores=" + get(c, CORES));
        String log = get(c, LOG);
        args.add("--log_level=" + log);
    }
}
