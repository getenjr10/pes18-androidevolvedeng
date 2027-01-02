package com.pes18.androidevolved;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.text.SimpleDateFormat;
import java.util.*;

/** Peluncur PES 2018 Android Evolved bergaya miring (Blaugrana / Barcelona merah-biru). */
public final class LauncherActivity extends Activity {
    private static final int PICK_DRIVER = 1, ASK_ACCESS = 2, PICK_PATCH = 3, PICK_PATCH_FOLDER = 4;
    private static final int FCB_NAVY = 0xFF070B18;
    private static final int FCB_NAVY_CARD = 0xDA080E20;
    private static final int FCB_BLUE = 0xFF004D98;
    private static final int FCB_BLUE_BRIGHT = 0xFF3A8DDE;
    private static final int FCB_BLUE_LIGHT = 0xFF7DC0FF;
    private static final int FCB_GARNET = 0xFFA50044;
    private static final int FCB_GARNET_BRIGHT = 0xFFDC1450;
    private static final int FCB_GOLD = 0xFFEDBB00;

    static final String CHANNEL = "https://www.youtube.com/@daniel54bhp";

    private static final String TAB_HOME = "home";
    private static final String TAB_SETTINGS = "settings";
    private static final String TAB_CONTROLS = "controls";
    private static final String TAB_PATCH = "patch";
    private static final String TAB_FILES = "files";
    private static final String TAB_GPU = "gpu";
    private static final String TAB_REPORT = "report";

    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable clockTick = new Runnable() {
        @Override public void run() {
            updateClockAndBattery();
            main.postDelayed(this, 30000);
        }
    };

    private TextView brandStatusView, phoneView, clockBatteryView;
    private Button langEsBtn, langEnBtn, langIdBtn;
    private LinearLayout navList, contentHost;
    private final Map<String, TextView> navButtons = new LinkedHashMap<>();

    private String uiLang;
    private String activeTab = TAB_HOME;
    private boolean probing;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        uiLang = loadUiLang();
        setContentView(build());
        immersive();
    }

    @Override protected void onPause() {
        super.onPause();
        main.removeCallbacks(clockTick);
    }

    @Override protected void onResume() {
        super.onResume();
        main.removeCallbacks(clockTick);
        main.post(clockTick);
        refresh();
        String crash = Diagnostics.unreportedCrash(this);
        if (crash == null) return;
        Diagnostics.acknowledge(this);
        if (GpuDrivers.diedStarting(this) && GpuDrivers.tryOther(this)) {
            refresh();
            new AlertDialog.Builder(this)
                    .setTitle(tr("El juego se cerró al arrancar", "Game closed on startup", "Game keluar saat mulai"))
                    .setMessage(tr("La próxima vez se usará otro driver de la GPU: ", "Next launch will try another GPU driver: ", "Peluncuran berikutnya akan mencoba driver GPU lain: ")
                            + GpuDrivers.describe(this) + tr(". Vuelve a tocar JUGAR.", ". Tap PLAY again.", ". Ketuk MAIN lagi."))
                    .setPositiveButton(tr("Entendido", "Got it", "Mengerti"), null)
                    .setNeutralButton(tr("Reportar", "Report", "Laporkan"), (d, w) -> report(crash)).show();
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle(tr("El juego se cerró", "Game closed", "Game berhenti"))
                .setMessage(crash + tr(".\n\n¿Quieres enviar las líneas de error a GitHub para que se pueda corregir?",
                        ".\n\nSend the error lines to GitHub so it can be fixed?",
                        ".\n\nKirim log error ke GitHub agar bisa diperbaiki?"))
                .setPositiveButton(tr("Reportar", "Report", "Laporkan"), (d, w) -> report(crash))
                .setNegativeButton(tr("Ahora no", "Not now", "Nanti"), null).show();
    }

    private String loadUiLang() {
        String saved = GameOptions.prefs(this).getString("ui_lang", "");
        if ("es".equals(saved) || "en".equals(saved) || "id".equals(saved)) return saved;
        String sys = Locale.getDefault().getLanguage();
        if ("id".equals(sys) || "in".equals(sys)) return "id";
        if ("en".equals(sys)) return "en";
        return "es";
    }

    private void setUiLang(String lang) {
        if (lang.equals(uiLang)) return;
        uiLang = lang;
        GameOptions.prefs(this).edit().putString("ui_lang", lang).apply();
        updateLangButtons();
        refresh();
    }

    private void setTab(String tab) {
        if (tab.equals(activeTab)) return;
        activeTab = tab;
        refresh();
    }

    private String tr(String es, String en, String id) {
        return "id".equals(uiLang) ? id : "en".equals(uiLang) ? en : es;
    }

    private void updateClockAndBattery() {
        if (clockBatteryView == null) return;
        String time = new SimpleDateFormat("HH:mm", Locale.getDefault()).format(new Date());
        int pct = -1;
        try {
            Intent bat = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (bat != null) {
                int level = bat.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                int scale = bat.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
                if (level >= 0 && scale > 0) pct = Math.round(level * 100f / scale);
            }
        } catch (RuntimeException ignored) { }
        clockBatteryView.setText(pct >= 0 ? pct + "%  |  " + time : time);
    }

    private void styleLangButton(Button b, boolean active) {
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(active ? FCB_GARNET : 0x00000000);
        bg.setCornerRadius(dp(12));
        b.setBackground(bg);
        b.setTextColor(active ? Color.WHITE : 0xB8FFFFFF);
    }

    private void updateLangButtons() {
        if (langEsBtn == null) return;
        styleLangButton(langEsBtn, "es".equals(uiLang));
        styleLangButton(langEnBtn, "en".equals(uiLang));
        styleLangButton(langIdBtn, "id".equals(uiLang));
    }

    private Button langChip(String label, String code) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(11);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setMinWidth(0);
        b.setMinimumWidth(0);
        b.setMinHeight(0);
        b.setMinimumHeight(0);
        b.setPadding(dp(9), dp(4), dp(9), dp(4));
        b.setStateListAnimator(null);
        b.setOnClickListener(v -> setUiLang(code));
        return b;
    }

    private String optionTitle(GameOptions.Option o) {
        switch (o.key) {
            case GameOptions.LANGUAGE: return tr("Idioma", "Language", "Bahasa game");
            case GameOptions.RESOLUTION: return tr("Resolución", "Resolution", "Resolusi");
            case GameOptions.FPS: return tr("Imágenes por segundo", "Frame rate", "Target FPS");
            case GameOptions.REPLAY_FPS: return tr("FPS en repetición de gol", "Goal replay FPS", "FPS replay gol");
            case GameOptions.MENU_AHEAD: return tr("Fluidez del menú (club)", "Menu smoothness (club select)", "Kelancaran menu (pilih klub)");
            case GameOptions.PIPELINE_WAIT: return tr("Espera de shaders (ms)", "Shader wait limit (ms)", "Batas tunggu shader (ms)");
            case GameOptions.ASPECT: return tr("Imagen", "Aspect ratio", "Rasio layar");
            case GameOptions.MSAA: return tr("Suavizado extra", "Extra anti-aliasing", "Anti-aliasing ekstra");
            case GameOptions.FXAA: return tr("Suavizado del juego", "In-game anti-aliasing", "FXAA bawaan");
            case GameOptions.UPSCALE: return tr("Shader de escalado", "Upscaling shader", "Shader upscaling");
            case GameOptions.RCAS: return tr("Nitidez extra (RCAS)", "Extra sharpening (RCAS)", "Penajaman ekstra (RCAS)");
            case GameOptions.ANISO: return tr("Filtro de césped (anisotrópico)", "Grass filtering (anisotropic)", "Filter rumput (anisotropik)");
            case GameOptions.AA_SHADER: return tr("Anti-aliasing de shader", "Shader anti-aliasing", "Anti-aliasing shader");
            case GameOptions.CORES: return tr("Núcleos rápidos", "Performance cores", "Inti performa");
            case GameOptions.SHOW_FPS: return tr("Contador de FPS", "FPS counter", "Penghitung FPS");
            case GameOptions.LOG: return tr("Registro", "Logging", "Logging");
            default: return o.title;
        }
    }

    private String[] optionLabels(GameOptions.Option o) {
        if ("es".equals(uiLang)) return o.labels;
        boolean id = "id".equals(uiLang);
        switch (o.key) {
            case GameOptions.LANGUAGE:
                return id ? new String[] {"Otomatis", "Spanyol LATAM · dengan mod", "Inggris", "Jerman", "Prancis", "Italia"}
                          : new String[] {"Automatic", "Latin American Spanish · with mod", "English", "German", "French", "Italian"};
            case GameOptions.RESOLUTION:
                return id ? new String[] {"Otomatis", "360p · paling ringan", "480p · ringan & stabil", "540p · beta (belum diuji)", "720p · asli (stabil)", "1080p · beta (berat)"}
                          : new String[] {"Automatic", "360p · fastest", "480p · fast & stable", "540p · beta (untested)", "720p · original", "1080p · beta (heavy)"};
            case GameOptions.FPS:
                return id ? new String[] {"Hingga 60", "30 · hemat baterai & adem"}
                          : new String[] {"Up to 60", "30 · less heat and battery"};
            case GameOptions.REPLAY_FPS:
                return id ? new String[] {"60 · tanpa drop replay", "Otomatis 60/30", "30 · GPU ringan"}
                          : new String[] {"60 · no replay drop", "Auto 60/30", "30 · slower GPU"};
            case GameOptions.MENU_AHEAD:
                return id ? new String[] {"Lancar · tanpa jeda menu", "Ketat · asli (0 frame)"}
                          : new String[] {"Smooth · keep frame queue", "Strict · original (0 frames)"};
            case GameOptions.PIPELINE_WAIT:
                return id ? new String[] {"0 ms · paling lancar (muncul bertahap)", "33 ms · cepat", "50 ms · seimbang", "100 ms · cegah lapangan kosong"}
                          : new String[] {"0 ms · smoothest (pop-in)", "33 ms · fast", "50 ms · balanced", "100 ms · avoids blank pitch"};
            case GameOptions.ASPECT:
                return id ? new String[] {"16:9 asli", "Layar penuh"}
                          : new String[] {"Original 16:9", "Full screen"};
            case GameOptions.MSAA:
                return id ? new String[] {"Mati", "MSAA 2x", "MSAA 4x"}
                          : new String[] {"Off", "MSAA 2x", "MSAA 4x"};
            case GameOptions.FXAA:
                return id ? new String[] {"FXAA seperti konsol", "Mati · lebih cepat"}
                          : new String[] {"FXAA, like console", "Off · faster"};
            case GameOptions.UPSCALE:
                return id ? new String[] {"Bilinear · paling ringan", "Bicubic · tajam", "FSR 1 Lite · ringan", "FSR 1 Full · EASU + RCAS", "MAKO Scaler · tajam"}
                          : new String[] {"Bilinear · fastest", "Bicubic · sharp", "FSR 1 Lite · light", "FSR 1 Full · EASU + RCAS", "MAKO Scaler · sharp"};
            case GameOptions.RCAS:
                return id ? new String[] {"Mati", "Halus (1.0)", "Sedang (0.5)", "Tajam (0.0)"}
                          : new String[] {"Off", "Soft (1.0)", "Medium (0.5)", "Strong (0.0)"};
            case GameOptions.ANISO:
                return id ? new String[] {"Bawaan game", "2x · ringan", "4x · seimbang", "8x · rumput HD", "16x · maksimal (berat)"}
                          : new String[] {"Game default", "2x · light", "4x · balanced", "8x · HD grass", "16x · max (heavy)"};
            case GameOptions.AA_SHADER:
                return id ? new String[] {"Mati · paling cepat", "FXAA · ringan", "SMAA · kualitas tinggi (berat)"}
                          : new String[] {"Off · fastest", "FXAA · light", "SMAA · high quality (heavy)"};
            case GameOptions.CORES:
                return id ? new String[] {"Hanya core cepat", "Biar Android atur"}
                          : new String[] {"Fast cores only", "Let Android decide"};
            case GameOptions.SHOW_FPS:
                return id ? new String[] {"Sembunyi", "Tampil"}
                          : new String[] {"Hidden", "Visible"};
            case GameOptions.LOG:
                return id ? new String[] {"Normal", "Detail", "Mati"}
                          : new String[] {"Normal", "Verbose", "Off"};
            default:
                return o.labels;
        }
    }

    private String optionValueLabel(GameOptions.Option o, String v) {
        String[] labels = optionLabels(o);
        for (int i = 0; i < o.values.length; i++) if (o.values[i].equals(v) && i < labels.length) return labels[i];
        return labels[0];
    }

    private void report(String what) {
        Toast.makeText(this, tr("Preparando el registro…", "Preparing log…", "Menyiapkan laporan…"), Toast.LENGTH_SHORT).show();
        android.content.Context app = getApplicationContext();
        new Thread(() -> {
            Diagnostics.Issue issue;
            try { issue = Diagnostics.issue(app, what); }
            catch (RuntimeException e) {
                android.util.Log.e("PES18", "report", e);
                main.post(() -> Toast.makeText(app, "Error: " + e, Toast.LENGTH_LONG).show());
                return;
            }
            main.post(() -> {
                if (isFinishing() || isDestroyed()) return;
                new AlertDialog.Builder(this)
                        .setTitle(tr("Reportar un problema en GitHub", "Report an issue on GitHub", "Laporkan masalah di GitHub"))
                        .setMessage(tr("Se abrirá GitHub con los datos del teléfono y las líneas de error ya escritas.\n\nEl reporte es público. No incluye archivos del juego ni partidas.",
                                "GitHub will open with your device info and error lines pre-filled.\n\nThe report is public and does not include game files or saves.",
                                "GitHub akan terbuka dengan data perangkat dan log error terisi otomatis.\n\nLaporan bersifat publik dan tidak menyertakan file game."))
                        .setPositiveButton(tr("Abrir GitHub", "Open GitHub", "Buka GitHub"), (d, w) -> { copy(issue.full); open(issue.uri.toString()); })
                        .setNeutralButton(tr("Compartir archivo", "Share file", "Bagikan file"), (d, w) -> share(issue.full))
                        .setNegativeButton(tr("Cancelar", "Cancel", "Batal"), null).show();
            });
        }, "report").start();
    }

    private void share(String text) {
        try (java.io.FileOutputStream out = new java.io.FileOutputStream(ReportProvider.file(this))) {
            out.write(text.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        } catch (java.io.IOException e) {
            copy(text);
            Toast.makeText(this, tr("Registro copiado", "Log copied", "Log disalin"), Toast.LENGTH_SHORT).show();
            return;
        }
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain")
                .putExtra(Intent.EXTRA_STREAM, ReportProvider.uri(this))
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(android.content.ClipData.newRawUri("", ReportProvider.uri(this)));
        startActivity(Intent.createChooser(send, tr("Enviar el registro", "Share log", "Kirim laporan")));
    }

    private void copy(String text) {
        try {
            ((android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE))
                    .setPrimaryClip(android.content.ClipData.newPlainText("PES18", text));
        } catch (RuntimeException e) {
            Toast.makeText(this, tr("No se pudo copiar", "Copy failed", "Gagal menyalin"), Toast.LENGTH_LONG).show();
        }
    }

    private void open(String url) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
        catch (android.content.ActivityNotFoundException e) {
            Toast.makeText(this, "Cannot open " + url, Toast.LENGTH_LONG).show();
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) immersive(); }

    private void immersive() {
        getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    private View build() {
        FrameLayout screen = new FrameLayout(this);
        screen.setBackgroundColor(FCB_NAVY);

        ImageView back = new ImageView(this);
        back.setImageResource(R.drawable.background);
        back.setScaleType(ImageView.ScaleType.CENTER_CROP);
        screen.addView(back, new FrameLayout.LayoutParams(-1, -1));

        // Blaugrana navy scrim, diagonal red/blue stripes, and slanted sidebar backdrop
        screen.addView(new BlaugranaBackdropView(this), new FrameLayout.LayoutParams(-1, -1));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.HORIZONTAL);
        screen.addView(root, new FrameLayout.LayoutParams(-1, -1));

        // Left slanted sidebar
        LinearLayout sidebar = column();
        sidebar.setPadding(dp(12), dp(14), dp(22), dp(10));
        root.addView(sidebar, new LinearLayout.LayoutParams(dp(224), -1));

        LinearLayout brand = new LinearLayout(this);
        brand.setGravity(Gravity.CENTER_VERTICAL);
        brand.setPadding(dp(4), 0, 0, dp(8));
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.logo);
        brand.addView(logo, new LinearLayout.LayoutParams(dp(40), dp(40)));
        LinearLayout brandText = column();
        brandText.setPadding(dp(9), 0, 0, 0);
        TextView title = new TextView(this);
        title.setText(android.text.Html.fromHtml("PES <font color='#E0245E'>2018</font> <font color='#3A8DDE'>GT</font>"));
        title.setTextSize(18);
        title.setTextColor(Color.WHITE);
        title.setTypeface(Typeface.create("sans-serif-condensed", Typeface.BOLD_ITALIC));
        title.setSingleLine(true);
        brandStatusView = label("", 11, 0xB3FFFFFF, false);
        brandStatusView.setSingleLine(true);
        brandText.addView(title);
        brandText.addView(brandStatusView);
        brand.addView(brandText, new LinearLayout.LayoutParams(0, -2, 1f));
        sidebar.addView(brand);

        ScrollView navScroll = new ScrollView(this);
        navScroll.setVerticalScrollBarEnabled(false);
        navList = column();
        navScroll.addView(navList);
        sidebar.addView(navScroll, new LinearLayout.LayoutParams(-1, 0, 1f));

        String[] keys = { TAB_HOME, TAB_SETTINGS, TAB_CONTROLS, TAB_PATCH, TAB_FILES, TAB_GPU, TAB_REPORT };
        for (String key : keys) {
            TextView item = new TextView(this);
            item.setTextSize(14);
            item.setTypeface(Typeface.DEFAULT_BOLD);
            item.setGravity(Gravity.CENTER_VERTICAL);
            item.setSingleLine(true);
            item.setPadding(dp(14), dp(10), dp(14), dp(10));
            item.setOnClickListener(v -> setTab(key));
            navButtons.put(key, item);
            LinearLayout.LayoutParams ip = new LinearLayout.LayoutParams(-1, dp(42));
            ip.bottomMargin = dp(2);
            navList.addView(item, ip);
        }

        // Right main panel
        LinearLayout right = column();
        right.setPadding(dp(14), dp(10), dp(22), dp(12));
        root.addView(right, new LinearLayout.LayoutParams(0, -1, 1f));

        // Top utility bar
        LinearLayout topBar = new LinearLayout(this);
        topBar.setGravity(Gravity.CENTER_VERTICAL);
        phoneView = label(GpuProfile.of(this).describe(), 12, 0xCCFFFFFF, false);
        phoneView.setId(android.R.id.summary);
        phoneView.setSingleLine(true);
        phoneView.setEllipsize(android.text.TextUtils.TruncateAt.END);
        topBar.addView(phoneView, new LinearLayout.LayoutParams(0, -2, 1f));

        LinearLayout langBar = new LinearLayout(this);
        langBar.setOrientation(LinearLayout.HORIZONTAL);
        langBar.setPadding(dp(2), dp(2), dp(2), dp(2));
        GradientDrawable lbBg = new GradientDrawable();
        lbBg.setColor(0xCC070C1B);
        lbBg.setCornerRadius(dp(14));
        lbBg.setStroke(dp(1), 0x40FFFFFF);
        langBar.setBackground(lbBg);
        langEsBtn = langChip("ES", "es");
        langEnBtn = langChip("EN", "en");
        langIdBtn = langChip("ID", "id");
        langBar.addView(langEsBtn);
        langBar.addView(langEnBtn);
        langBar.addView(langIdBtn);
        LinearLayout.LayoutParams lbp = new LinearLayout.LayoutParams(-2, -2);
        lbp.leftMargin = dp(8);
        topBar.addView(langBar, lbp);

        clockBatteryView = label("", 11, 0xE6FFFFFF, true);
        clockBatteryView.setSingleLine(true);
        clockBatteryView.setPadding(dp(11), dp(6), dp(11), dp(6));
        GradientDrawable cbBg = new GradientDrawable();
        cbBg.setColor(0xCC070C1B);
        cbBg.setCornerRadius(dp(14));
        cbBg.setStroke(dp(1), 0x33FFFFFF);
        clockBatteryView.setBackground(cbBg);
        LinearLayout.LayoutParams cbp = new LinearLayout.LayoutParams(-2, -2);
        cbp.leftMargin = dp(8);
        topBar.addView(clockBatteryView, cbp);
        right.addView(topBar, new LinearLayout.LayoutParams(-1, -2));

        ScrollView contentScroll = new ScrollView(this);
        contentScroll.setFillViewport(true);
        contentHost = column();
        contentHost.setPadding(dp(4), dp(8), dp(4), dp(4));
        contentScroll.addView(contentHost);
        LinearLayout.LayoutParams csp = new LinearLayout.LayoutParams(-1, 0, 1f);
        csp.topMargin = dp(6);
        right.addView(contentScroll, csp);

        updateClockAndBattery();
        return screen;
    }

    private void refresh() {
        updateLangButtons();
        updateNavLabels();

        boolean allowed = GameFiles.hasAccess(this);
        String problem = GameFiles.problem(this);
        boolean ready = allowed && problem == null;
        brandStatusView.setText(ready
                ? tr("Listo para jugar", "Ready to play", "Siap dimainkan")
                : tr("Archivos no encontrados", "Game files not found", "File game tidak ditemukan"));

        contentHost.removeAllViews();
        switch (activeTab) {
            case TAB_SETTINGS: buildSettingsTab(); break;
            case TAB_CONTROLS: buildControlsTab(); break;
            case TAB_PATCH: buildPatchTab(allowed); break;
            case TAB_FILES: buildFilesTab(allowed, problem); break;
            case TAB_GPU: buildGpuTab(); break;
            case TAB_REPORT: buildReportTab(); break;
            default: buildHomeTab(allowed, problem, ready); break;
        }

        // Auto-probe GPU once per version
        android.content.SharedPreferences saved = GameOptions.prefs(this);
        if (!probing && !BuildConfig.VERSION_NAME.equals(saved.getString("report_version", "")))
            saved.edit().remove("gpu_report").remove("auto_driver").remove("auto_tried").putString("report_version", BuildConfig.VERSION_NAME).commit();
        if (!probing && saved.getString("gpu_report", "").isEmpty()) probe(false);
    }

    private void updateNavLabels() {
        setNavText(TAB_HOME, tr("Inicio", "Home", "Beranda"));
        setNavText(TAB_SETTINGS, tr("Opciones", "Settings", "Pengaturan"));
        setNavText(TAB_CONTROLS, tr("Kontrol", "Controls", "Kontrol"));
        setNavText(TAB_PATCH, "Patch");
        setNavText(TAB_FILES, tr("Archivos", "Game files", "File game"));
        setNavText(TAB_GPU, "Driver GPU");
        setNavText(TAB_REPORT, tr("Reporte", "Report", "Laporan"));
    }

    private void setNavText(String key, String text) {
        TextView tv = navButtons.get(key);
        if (tv == null) return;
        tv.setText(text);
        boolean active = key.equals(activeTab);
        if (active) {
            GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                    new int[] { FCB_GARNET, FCB_BLUE });
            bg.setCornerRadius(dp(10));
            tv.setBackground(bg);
            tv.setTextColor(Color.WHITE);
        } else {
            tv.setBackgroundColor(0x00000000);
            tv.setTextColor(0xC0FFFFFF);
        }
    }

    private void buildHomeTab(boolean allowed, String problem, boolean ready) {
        LinearLayout wrap = column();
        wrap.setGravity(Gravity.CENTER_VERTICAL);
        wrap.setPadding(dp(16), dp(8), dp(6), dp(8));
        contentHost.addView(wrap, new LinearLayout.LayoutParams(-1, -1));

        // Slanted Card 1: Folder status
        LinearLayout folderCard = new LinearLayout(this);
        folderCard.setOrientation(LinearLayout.HORIZONTAL);
        folderCard.setGravity(Gravity.CENTER_VERTICAL);
        folderCard.setPadding(dp(22), dp(14), dp(22), dp(14));
        folderCard.setBackground(new SlantedDrawable(0xDA080E22, 0x55004D98, ready ? 0x993A8DDE : 0x88DC1450, dp(14), dp(10)));
        folderCard.setOnClickListener(v -> {
            if (!allowed) GameFiles.askAccess(this, ASK_ACCESS);
            else new FolderPicker(this, true, GameFiles.gameFolder(this), f -> { GameFiles.setGameFolder(this, f); refresh(); }).show();
        });

        TextView badge = label(ready ? "✓" : "!", 18, ready ? FCB_BLUE_LIGHT : 0xFFFF8DA8, true);
        badge.setGravity(Gravity.CENTER);
        GradientDrawable bCircle = new GradientDrawable();
        bCircle.setShape(GradientDrawable.OVAL);
        bCircle.setColor(ready ? 0x55004D98 : 0x55A50044);
        bCircle.setStroke(dp(1), ready ? FCB_BLUE_BRIGHT : FCB_GARNET_BRIGHT);
        badge.setBackground(bCircle);
        folderCard.addView(badge, new LinearLayout.LayoutParams(dp(40), dp(40)));

        LinearLayout fText = column();
        fText.setPadding(dp(12), 0, dp(8), 0);
        TextView fTitle = label(ready
                ? tr("Carpeta lista", "Game folder ready", "Folder game siap")
                : tr("Sin carpeta del juego", "No game folder yet", "Belum ada folder game"),
                17, FCB_GOLD, true);
        String fSubStr = !allowed
                ? tr("Toca para dar permiso de almacenamiento", "Tap to grant storage access", "Ketuk untuk mengizinkan akses folder")
                : (ready ? GameFiles.shortPath(GameFiles.gameFolder(this)) : problem);
        TextView fSub = label(fSubStr, 12, 0xCCFFFFFF, false);
        fSub.setSingleLine(true);
        fSub.setEllipsize(android.text.TextUtils.TruncateAt.END);
        fText.addView(fTitle);
        fText.addView(fSub);
        folderCard.addView(fText, new LinearLayout.LayoutParams(0, -2, 1f));
        folderCard.addView(label("›", 22, 0xAAFFFFFF, true));
        wrap.addView(folderCard, params(-2, 0));

        // Slanted Card 2: Active profile summary
        List<GameFiles.Mod> mods = allowed ? GameFiles.mods(this) : Collections.emptyList();
        boolean patchesOn = GameFiles.patchesEnabled(this);
        Set<String> off = GameFiles.modsOff(this);
        int onCount = 0;
        if (patchesOn) for (GameFiles.Mod m : mods) if (!off.contains(m.name)) onCount++;

        String resVal = GameOptions.get(this, GameOptions.RESOLUTION);
        if ("auto".equals(resVal)) resVal = GameOptions.resolution(this);
        String fpsVal = GameOptions.get(this, GameOptions.FPS) + " FPS";

        LinearLayout infoCard = column();
        infoCard.setPadding(dp(22), dp(12), dp(22), dp(12));
        infoCard.setBackground(new SlantedDrawable(0xDA080E22, 0x44004D98, 0x33FFFFFF, dp(14), dp(10)));
        LinearLayout infoTop = new LinearLayout(this);
        infoTop.setGravity(Gravity.CENTER_VERTICAL);
        infoTop.addView(label(tr("Perfil activo", "Active profile", "Profil aktif"), 12, 0xCCFFFFFF, true),
                new LinearLayout.LayoutParams(0, -2, 1f));
        TextView presetLink = label(tr("Preset SD845", "SD845 preset", "Preset SD845"), 11, Color.WHITE, true);
        presetLink.setPadding(dp(10), dp(5), dp(10), dp(5));
        GradientDrawable plBg = new GradientDrawable();
        plBg.setColor(0xAA004D98);
        plBg.setCornerRadius(dp(8));
        presetLink.setBackground(plBg);
        presetLink.setOnClickListener(v -> applySd845Preset());
        infoTop.addView(presetLink);
        infoCard.addView(infoTop);

        View stripe = new View(this);
        GradientDrawable stBg = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[] { FCB_GARNET, FCB_GOLD, FCB_BLUE });
        stBg.setCornerRadius(dp(2));
        stripe.setBackground(stBg);
        infoCard.addView(stripe, params(dp(3), 8));

        TextView summary = label(resVal + "  ·  " + fpsVal + "  ·  " + GpuDrivers.describe(this)
                + "  ·  Patch " + onCount + "/" + mods.size(), 12, 0xE6FFFFFF, false);
        summary.setSingleLine(true);
        summary.setEllipsize(android.text.TextUtils.TruncateAt.END);
        summary.setPadding(0, dp(8), 0, 0);
        infoCard.addView(summary);
        wrap.addView(infoCard, params(-2, 12));

        // Slanted Hero Action Buttons
        LinearLayout actions = new LinearLayout(this);
        actions.setOrientation(LinearLayout.HORIZONTAL);
        Button playBtn = slantedButton("▶  " + tr("JUGAR", "PLAY", "MAIN"), true);
        playBtn.setEnabled(ready);
        playBtn.setAlpha(ready ? 1f : 0.55f);
        playBtn.setOnClickListener(v -> launch());
        actions.addView(playBtn, new LinearLayout.LayoutParams(0, dp(54), 1.25f));

        Button filesBtn = slantedButton(tr("Archivo del juego", "Game files", "File game"), false);
        filesBtn.setOnClickListener(v -> {
            if (!allowed) GameFiles.askAccess(this, ASK_ACCESS);
            else new FolderPicker(this, true, GameFiles.gameFolder(this), f -> { GameFiles.setGameFolder(this, f); refresh(); }).show();
        });
        LinearLayout.LayoutParams fp = new LinearLayout.LayoutParams(0, dp(54), 1f);
        fp.leftMargin = dp(12);
        actions.addView(filesBtn, fp);
        wrap.addView(actions, params(-2, 14));
    }

    private void buildSettingsTab() {
        LinearLayout card = card();
        contentHost.addView(card, params(-2, 0));
        LinearLayout head = new LinearLayout(this);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.addView(label(tr("OPCIONES", "OPTIONS", "PENGATURAN"), 14, FCB_GOLD, true),
                new LinearLayout.LayoutParams(0, -2, 1f));
        Button preset = button(tr("Preset SD845", "SD845 preset", "Preset SD845"), true);
        preset.setTextSize(12);
        preset.setPadding(dp(12), dp(6), dp(12), dp(6));
        preset.setOnClickListener(v -> applySd845Preset());
        head.addView(preset, new LinearLayout.LayoutParams(-2, dp(36)));
        card.addView(head);

        for (GameOptions.Option o : GameOptions.ALL) {
            String v = GameOptions.get(this, o.key), text = optionValueLabel(o, v);
            if (o.key.equals(GameOptions.RESOLUTION) && v.equals("auto")) text += " · " + GameOptions.resolution(this);
            card.addView(row(optionTitle(o), text, () -> choose(o)));
        }
    }

    private void buildControlsTab() {
        LinearLayout card = card();
        contentHost.addView(card, params(-2, 0));
        card.addView(label(tr("CONTROLES", "CONTROLS", "KONTROL"), 14, FCB_GOLD, true));

        final boolean[] show = { TouchControlsView.isShowControls(this) };
        final boolean[] sprintEdge = { TouchControlsView.isSprintOnEdge(this) };
        final boolean[] hidePad = { TouchControlsView.isHideWithGamepad(this) };
        final float[] opacity = { TouchControlsView.getOpacity(this) };

        Switch sShow = new Switch(this);
        sShow.setText(tr("Mostrar botones en pantalla", "Show on-screen buttons", "Tampilkan tombol layar"));
        sShow.setTextColor(Color.WHITE);
        sShow.setChecked(show[0]);
        sShow.setPadding(0, dp(10), 0, dp(10));
        sShow.setOnCheckedChangeListener((v, on) -> {
            show[0] = on;
            TouchControlsView.setSettings(this, show[0], sprintEdge[0], hidePad[0], opacity[0]);
        });
        card.addView(sShow);

        Switch sSprint = new Switch(this);
        sSprint.setText(tr("Correr en el borde de la palanca", "Sprint at stick edge", "Lari di tepi stik"));
        sSprint.setTextColor(Color.WHITE);
        sSprint.setChecked(sprintEdge[0]);
        sSprint.setPadding(0, dp(10), 0, dp(10));
        sSprint.setOnCheckedChangeListener((v, on) -> {
            sprintEdge[0] = on;
            TouchControlsView.setSettings(this, show[0], sprintEdge[0], hidePad[0], opacity[0]);
        });
        card.addView(sSprint);

        Switch sBoth = new Switch(this);
        sBoth.setText(tr("Táctil + mando a la vez", "Touch + controller together", "Sentuh + stik bersamaan"));
        sBoth.setTextColor(Color.WHITE);
        sBoth.setChecked(!hidePad[0]);
        sBoth.setPadding(0, dp(10), 0, dp(10));
        sBoth.setOnCheckedChangeListener((v, on) -> {
            hidePad[0] = !on;
            TouchControlsView.setSettings(this, show[0], sprintEdge[0], hidePad[0], opacity[0]);
        });
        card.addView(sBoth);

        final String opPrefix = tr("Transparencia: ", "Opacity: ", "Transparansi tombol: ");
        TextView opLabel = label(opPrefix + Math.round(opacity[0] * 100) + "%", 13, FCB_GOLD, true);
        opLabel.setPadding(0, dp(8), 0, dp(4));
        card.addView(opLabel);

        SeekBar bar = new SeekBar(this);
        bar.setMax(85);
        bar.setProgress(Math.max(0, Math.min(85, Math.round(opacity[0] * 100) - 15)));
        bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar s, int progress, boolean fromUser) {
                int pct = progress + 15;
                opacity[0] = pct / 100f;
                opLabel.setText(opPrefix + pct + "%");
                if (fromUser) TouchControlsView.setSettings(LauncherActivity.this, show[0], sprintEdge[0], hidePad[0], opacity[0]);
            }
            @Override public void onStartTrackingTouch(SeekBar s) { }
            @Override public void onStopTrackingTouch(SeekBar s) { }
        });
        card.addView(bar);

        Button guideBtn = patchOutlineBtn(tr(
                "Guía completa de controles — PES 2018",
                "Complete Controls Guide — PES 2018",
                "Panduan Kontrol Lengkap — PES 2018"), true);
        guideBtn.setOnClickListener(v -> showControlsGuide());
        card.addView(guideBtn, params(dp(44), 12));

        Button resetBtn = button(tr("Restablecer posición", "Reset button layout", "Reset tata letak tombol"), false);
        resetBtn.setOnClickListener(v -> {
            TouchControlsView.forget(this);
            Toast.makeText(this, tr("Botones restablecidos", "Controls reset", "Tata letak kontrol direset"), Toast.LENGTH_SHORT).show();
        });
        card.addView(resetBtn, params(dp(42), 10));
    }

    private void buildPatchTab(boolean allowed) {
        LinearLayout wrap = column();
        wrap.setPadding(dp(4), dp(2), dp(4), dp(8));
        contentHost.addView(wrap, params(-2, 0));

        // Page title + subtitle + cyan-to-crimson gradient divider
        wrap.addView(label(tr("Parches", "Patches", "Patch"), 26, Color.WHITE, true));
        TextView sub = label(tr(
                "Gestiona parches instalados y la actualización Patch 1.05.02",
                "Manage installed patches and Patch 1.05.02 upgrade",
                "Kelola patch terpasang dan update Patch 1.05.02"), 13, 0xFFB8C7DC, false);
        sub.setPadding(0, dp(2), 0, dp(8));
        wrap.addView(sub);
        wrap.addView(cyanCrimsonDivider(), params(dp(2), 0));

        if (!allowed) {
            LinearLayout permCard = patchCard();
            permCard.addView(label(tr(
                    "Primero otorga permiso de almacenamiento.",
                    "Grant storage access first.",
                    "Izinkan akses penyimpanan terlebih dahulu."), 13, 0xE6FFFFFF, false));
            Button acc = patchAccentBtn(tr("Izinkan akses", "Grant access", "Izinkan akses penyimpanan"), true);
            acc.setOnClickListener(v -> GameFiles.askAccess(this, ASK_ACCESS));
            permCard.addView(acc, params(dp(42), 10));
            wrap.addView(permCard, params(-2, 12));
        }

        boolean patchesOn = allowed && GameFiles.patchesEnabled(this);
        List<GameFiles.Mod> mods = allowed ? GameFiles.mods(this) : Collections.emptyList();
        Set<String> off = GameFiles.modsOff(this);
        int activeCount = 0;
        if (patchesOn) {
            for (GameFiles.Mod m : mods) if (!off.contains(m.name)) activeCount++;
        }
        boolean has105 = allowed && GameFiles.hasPatch105(this);

        // Row 1: Master Patches Switch | Game Patch 1.05.02
        LinearLayout row1 = new LinearLayout(this);
        row1.setOrientation(LinearLayout.HORIZONTAL);
        row1.setBaselineAligned(false);

        LinearLayout masterCard = patchCard();
        masterCard.addView(patchCardHeader("layers", tr(
                "Interruptor principal", "Master Patches Switch", "Saklar Utama Patch")));
        TextView masterDesc = label(tr(
                "Activa o desactiva temporalmente todos los parches sin borrarlos.",
                "Enable or temporarily disable all installed patches without deleting them.",
                "Aktifkan atau matikan sementara semua patch terpasang tanpa menghapusnya."), 12, 0xFFAABBD2, false);
        masterDesc.setPadding(0, dp(6), 0, dp(12));
        masterCard.addView(masterDesc, new LinearLayout.LayoutParams(-1, 0, 1f));
        LinearLayout masterBtns = new LinearLayout(this);
        masterBtns.setOrientation(LinearLayout.HORIZONTAL);
        Button enBtn = patchAccentBtn(tr("Activo", "Enabled", "Aktif"), patchesOn);
        enBtn.setOnClickListener(v -> {
            if (!allowed) { GameFiles.askAccess(this, ASK_ACCESS); return; }
            GameFiles.setPatchesEnabled(this, true);
            refresh();
        });
        Button disBtn = patchAccentBtn(tr("Apagado", "Disabled", "Mati"), !patchesOn);
        disBtn.setOnClickListener(v -> {
            if (!allowed) { GameFiles.askAccess(this, ASK_ACCESS); return; }
            GameFiles.setPatchesEnabled(this, false);
            refresh();
        });
        masterBtns.addView(enBtn, new LinearLayout.LayoutParams(0, dp(40), 1f));
        LinearLayout.LayoutParams disLp = new LinearLayout.LayoutParams(0, dp(40), 1f);
        disLp.leftMargin = dp(8);
        masterBtns.addView(disBtn, disLp);
        masterCard.addView(masterBtns);

        LinearLayout p105Card = patchCard();
        p105Card.addView(patchCardHeader("sparkle", "Game Patch 1.05.02"));
        String p105Status = !allowed
                ? tr("Otorga permiso para comprobar archivos 1.05.", "Grant storage access to check 1.05 files.", "Izinkan penyimpanan untuk cek file 1.05.")
                : has105
                ? (patchesOn
                    ? tr("Detectado: archivo de actualización 1.05 en la carpeta.", "Detected: 1.05 update file found in folder.", "Terdeteksi: file update 1.05 ditemukan di folder.")
                    : tr("Detectado 1.05 (desactivado por el interruptor principal).", "1.05 detected (disabled by Master Switch).", "Patch 1.05 terdeteksi (dimatikan saklar utama)."))
                : tr("Activo: 1.00 — Importa el archivo de actualización para subir a 1.05.02.",
                    "Active: 1.00 — Import update file to upgrade to 1.05.02.",
                    "Aktif: 1.00 — Impor file update untuk upgrade ke 1.05.02.");
        TextView p105Desc = label(p105Status, 12, has105 && patchesOn ? 0xFF5EEAD4 : 0xFFAABBD2, false);
        p105Desc.setPadding(0, dp(6), 0, dp(12));
        p105Card.addView(p105Desc, new LinearLayout.LayoutParams(-1, 0, 1f));
        Button manage105 = patchOutlineBtn(tr("Gestionar Patch 1.05", "Manage Patch 1.05", "Kelola Patch 1.05"), false);
        manage105.setOnClickListener(v -> {
            if (!allowed) { GameFiles.askAccess(this, ASK_ACCESS); return; }
            showInstallPatchPicker();
        });
        LinearLayout.LayoutParams m105Lp = new LinearLayout.LayoutParams(-2, dp(40));
        p105Card.addView(manage105, m105Lp);

        row1.addView(masterCard, new LinearLayout.LayoutParams(0, -1, 1f));
        LinearLayout.LayoutParams r1RightLp = new LinearLayout.LayoutParams(0, -1, 1f);
        r1RightLp.leftMargin = dp(12);
        row1.addView(p105Card, r1RightLp);
        wrap.addView(row1, params(-2, 12));

        // Row 2: Import Extracted Patch | Installed Patches (N)
        LinearLayout row2 = new LinearLayout(this);
        row2.setOrientation(LinearLayout.HORIZONTAL);
        row2.setBaselineAligned(false);

        LinearLayout importCard = patchCard();
        importCard.addView(patchCardHeader("layers", tr(
                "Importar parche extraído", "Import Extracted Patch", "Impor Patch Hasil Ekstrak")));
        TextView importDesc = label(tr(
                "Tras extraer con ZArchiver, elige el archivo (.cpk, DpFileList.bin, EDIT o Xbox) o la carpeta y pulsa Agregar.",
                "After extracting the patch with ZArchiver, select the extracted patch file (.cpk, DpFileList.bin, EDIT, or Xbox file) or folder, then tap Add Patch.",
                "Setelah ekstrak patch pakai ZArchiver, pilih file patch (.cpk, DpFileList.bin, EDIT, atau file Xbox) atau folder, lalu ketuk Tambah Patch."), 12, 0xFFAABBD2, false);
        importDesc.setPadding(0, dp(6), 0, dp(12));
        importCard.addView(importDesc, new LinearLayout.LayoutParams(-1, 0, 1f));
        LinearLayout importBtns = new LinearLayout(this);
        importBtns.setOrientation(LinearLayout.HORIZONTAL);
        Button addFileBtn = patchAccentBtn(tr("Agregar archivo", "Add Patch File", "Tambah File Patch"), true);
        addFileBtn.setTextSize(12);
        addFileBtn.setOnClickListener(v -> {
            if (!allowed) { GameFiles.askAccess(this, ASK_ACCESS); return; }
            launchPatchFilePicker("*/*");
        });
        Button addFolderBtn = patchAccentBtn(tr("Agregar carpeta", "Add Patch Folder", "Tambah Folder Patch"), false);
        addFolderBtn.setTextSize(12);
        addFolderBtn.setOnClickListener(v -> {
            if (!allowed) { GameFiles.askAccess(this, ASK_ACCESS); return; }
            launchPatchFolderPicker();
        });
        importBtns.addView(addFileBtn, new LinearLayout.LayoutParams(0, dp(40), 1f));
        LinearLayout.LayoutParams afLp = new LinearLayout.LayoutParams(0, dp(40), 1f);
        afLp.leftMargin = dp(8);
        importBtns.addView(addFolderBtn, afLp);
        importCard.addView(importBtns);

        LinearLayout installedCard = patchCard();
        installedCard.addView(patchCardHeader("layers", tr(
                "Parches instalados (" + mods.size() + ")",
                "Installed Patches (" + mods.size() + ")",
                "Patch Terpasang (" + mods.size() + ")")));
        String instStatus = mods.isEmpty()
                ? tr("Sin parches instalados aún. Usa 'Agregar archivo' para elegir un parche extraído.",
                    "No patches installed yet. Use 'Add Patch File' to pick an extracted patch.",
                    "Belum ada patch terpasang. Gunakan 'Tambah File Patch' untuk memilih patch hasil ekstrak.")
                : tr(activeCount + " de " + mods.size() + " activos · " + GameFiles.shortPath(GameFiles.modsFolder(this)),
                    activeCount + " of " + mods.size() + " active · " + GameFiles.shortPath(GameFiles.modsFolder(this)),
                    activeCount + " dari " + mods.size() + " aktif · " + GameFiles.shortPath(GameFiles.modsFolder(this)));
        TextView instDesc = label(instStatus, 12, 0xFFAABBD2, false);
        instDesc.setPadding(0, dp(6), 0, dp(12));
        installedCard.addView(instDesc, new LinearLayout.LayoutParams(-1, 0, 1f));
        Button manageBtn = patchOutlineBtn(tr("Gestionar parches", "Manage Patches", "Kelola Patch"), false);
        manageBtn.setOnClickListener(v -> {
            if (!allowed) { GameFiles.askAccess(this, ASK_ACCESS); return; }
            showMods(true);
        });
        installedCard.addView(manageBtn, new LinearLayout.LayoutParams(-2, dp(40)));

        row2.addView(importCard, new LinearLayout.LayoutParams(0, -1, 1f));
        LinearLayout.LayoutParams r2RightLp = new LinearLayout.LayoutParams(0, -1, 1f);
        r2RightLp.leftMargin = dp(12);
        row2.addView(installedCard, r2RightLp);
        wrap.addView(row2, params(-2, 12));
    }

    private void buildFilesTab(boolean allowed, String problem) {
        LinearLayout card = card();
        contentHost.addView(card, params(-2, 0));
        card.addView(label(tr("ARCHIVOS DEL JUEGO", "GAME FILES", "FILE GAME"), 14, FCB_GOLD, true));
        String msg = !allowed
                ? tr("El juego se lee directamente de la carpeta que elijas; Android pide permiso.",
                        "The game is read directly from your folder; Android asks permission.",
                        "Game dibaca langsung dari folder pilihan Anda; Android meminta izin akses.")
                : (problem == null ? tr("✓  Juego listo: ", "✓  Game ready: ", "✓  Game siap: ") + GameFiles.shortPath(GameFiles.gameFolder(this)) : "✗  " + problem);
        card.addView(label(msg, 13, 0xE6FFFFFF, false), params(-2, 8));
        if (!allowed) {
            Button acc = button(tr("Dar permiso para leer carpetas", "Grant storage permission", "Izinkan akses penyimpanan"), true);
            acc.setOnClickListener(v -> GameFiles.askAccess(this, ASK_ACCESS));
            card.addView(acc, params(dp(44), 12));
        } else {
            Button pick = button(tr("Elegir carpeta del juego", "Choose game folder", "Pilih folder file game"), true);
            pick.setOnClickListener(v -> new FolderPicker(this, true, GameFiles.gameFolder(this), f -> { GameFiles.setGameFolder(this, f); refresh(); }).show());
            card.addView(pick, params(dp(44), 12));
        }
    }

    private void buildGpuTab() {
        LinearLayout card = card();
        contentHost.addView(card, params(-2, 0));
        card.addView(label("DRIVER GPU", 14, FCB_GOLD, true));
        card.addView(label(GpuProfile.of(this).describe(), 12, 0xB3FFFFFF, false), params(-2, 4));
        card.addView(row("Driver", GpuDrivers.describe(this), this::showDrivers));
        card.addView(row(tr("Comprobar la GPU", "Check GPU", "Cek GPU"),
                probing ? tr("Comprobando…", "Checking…", "Memeriksa…") : probeSummary(), () -> probe(true)));
        card.addView(row(tr("Preset Snapdragon 845", "Snapdragon 845 preset", "Preset Snapdragon 845"),
                tr("720p nativo · FXAA off", "720p native · FXAA off", "720p asli · FXAA mati"), this::applySd845Preset));
    }

    private void buildReportTab() {
        LinearLayout card = card();
        contentHost.addView(card, params(-2, 0));
        card.addView(label(tr("REPORTE Y CANAL", "REPORT & CHANNEL", "LAPORAN & CHANNEL"), 14, FCB_GOLD, true));
        card.addView(label(tr("Kirim laporan error ke GitHub atau kunjungi channel developer.",
                "Send an error report to GitHub or visit the developer channel.",
                "Kirim laporan error ke GitHub atau kunjungi channel developer."), 13, 0xCCFFFFFF, false), params(-2, 6));
        Button reportBtn = button(tr("Reportar un problema", "Report an issue", "Laporkan masalah"), true);
        reportBtn.setOnClickListener(v -> report(null));
        card.addView(reportBtn, params(dp(44), 12));
        Button chanBtn = button(tr("Canal del desarrollador", "Developer channel", "Channel developer"), false);
        chanBtn.setOnClickListener(v -> open(CHANNEL));
        card.addView(chanBtn, params(dp(42), 8));
    }

    private void applySd845Preset() {
        GameOptions.set(this, GameOptions.RESOLUTION, "720p");
        GameOptions.set(this, GameOptions.FPS, "60");
        GameOptions.set(this, GameOptions.REPLAY_FPS, "auto");
        GameOptions.set(this, GameOptions.MENU_AHEAD, "true");
        GameOptions.set(this, GameOptions.PIPELINE_WAIT, "50");
        GameOptions.set(this, GameOptions.MSAA, "1");
        GameOptions.set(this, GameOptions.FXAA, "false");
        GameOptions.set(this, GameOptions.UPSCALE, "0");
        GameOptions.set(this, GameOptions.RCAS, "off");
        GameOptions.set(this, GameOptions.ANISO, "Game");
        GameOptions.set(this, GameOptions.AA_SHADER, "Off");
        GameOptions.set(this, GameOptions.CORES, "true");
        GameOptions.set(this, GameOptions.LOG, "info");
        Toast.makeText(this, tr(
                "Ajustes Snapdragon 845: 720p nativo, replay auto, FXAA/MSAA off. Si va lento, prueba 480p.",
                "Snapdragon 845 preset: 720p native, auto replay FPS, FXAA/MSAA off. Drop to 480p if heavy.",
                "Preset SD845 aktif: 720p asli, replay otomatis, FXAA/MSAA mati. Jika berat, turun ke 480p."), Toast.LENGTH_LONG).show();
        refresh();
    }

    private void showMods(boolean asPatch) {
        List<GameFiles.Mod> mods = GameFiles.mods(this);
        Set<String> off = GameFiles.modsOff(this);
        String title = (asPatch ? "Patch · " : "Mods · ") + GameFiles.shortPath(GameFiles.modsFolder(this));
        AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle(title);
        if (mods.isEmpty()) b.setMessage(tr(
                "No hay mods en esta carpeta. Crea dentro una carpeta por cada mod y copia ahí sus archivos .cpk.",
                "No patches found here. Create one folder per patch and copy its .cpk files inside.",
                "Belum ada patch .cpk di folder ini. Buat satu folder per patch lalu salin file .cpk tanpa mengubah file asli game."));
        else {
            String[] names = new String[mods.size()];
            boolean[] on = new boolean[names.length];
            for (int i = 0; i < names.length; i++) {
                GameFiles.Mod m = mods.get(i);
                names[i] = m.name + "\n" + m.files + (m.files == 1 ? " file · " : " files · ") + (m.bytes >> 20) + " MB";
                on[i] = !off.contains(m.name);
            }
            b.setMultiChoiceItems(names, on, (d, i, checked) -> GameFiles.setModOn(this, mods.get(i).name, checked));
        }
        b.setPositiveButton(tr("Listo", "Done", "Selesai"), null)
                .setNeutralButton(tr("Elegir otra carpeta", "Choose another folder", "Pilih folder lain"),
                        (d, w) -> new FolderPicker(this, false, GameFiles.modsFolder(this), f -> {
                            GameFiles.setModsFolder(this, f);
                            refresh();
                            showMods(asPatch);
                        }).show());
        if (!GameFiles.modsAreDefault(this)) {
            b.setNegativeButton(tr("La del juego", "Game folder", "Folder game"), (d, w) -> GameFiles.setModsFolder(this, null));
        }
        b.setOnDismissListener(d -> refresh()).show();
    }

    private void launchPatchFilePicker(String mimeType) {
        try {
            startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(mimeType), PICK_PATCH);
        } catch (android.content.ActivityNotFoundException e) {
            Toast.makeText(this, tr("No hay selector de archivos.", "No file picker is available.", "Tidak ada pemilih file."), Toast.LENGTH_LONG).show();
        }
    }

    private void launchPatchFolderPicker() {
        try {
            startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    .addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION), PICK_PATCH_FOLDER);
        } catch (android.content.ActivityNotFoundException e) {
            Toast.makeText(this, tr("No hay selector de carpetas.", "No folder picker is available.", "Tidak ada pemilih folder."), Toast.LENGTH_LONG).show();
        }
    }

    private void showInstallPatchPicker() {
        new AlertDialog.Builder(this).setTitle(tr("Instalar patch", "Install patch", "Pasang patch"))
                .setItems(new String[]{
                        tr("Archivo CPK / patch", "CPK / patch file", "File CPK / patch"),
                        tr("ZIP con CPK", "ZIP containing CPK", "ZIP berisi CPK"),
                        tr("Carpeta de patch", "Patch folder", "Folder patch")
                }, (d, which) -> {
                    if (which == 2) launchPatchFolderPicker();
                    else launchPatchFilePicker(which == 0 ? "*/*" : "application/zip");
                }).setNegativeButton(tr("Cancelar", "Cancel", "Batal"), null).show();
    }

    private View cyanCrimsonDivider() {
        View line = new View(this);
        GradientDrawable gd = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[] { 0xFF06B6D4, 0xFF38BDF8, 0xFFE11D48 });
        gd.setCornerRadius(dp(2));
        line.setBackground(gd);
        return line;
    }

    private LinearLayout patchCard() {
        LinearLayout c = column();
        c.setPadding(dp(16), dp(14), dp(16), dp(14));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xDC081020);
        bg.setCornerRadius(dp(16));
        bg.setStroke(dp(1), 0x660EA5E9);
        c.setBackground(bg);
        return c;
    }

    private LinearLayout patchCardHeader(String iconKind, String title) {
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.addView(new MiniIconView(this, iconKind, 0xFF22D3EE), new LinearLayout.LayoutParams(dp(18), dp(18)));
        TextView tv = label(title, 15, Color.WHITE, true);
        tv.setPadding(dp(8), 0, 0, 0);
        head.addView(tv, new LinearLayout.LayoutParams(0, -2, 1f));
        return head;
    }

    private Button patchAccentBtn(String text, boolean activeCrimson) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextColor(Color.WHITE);
        b.setTextSize(13);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setPadding(dp(12), 0, dp(12), 0);
        b.setSingleLine(true);
        b.setEllipsize(android.text.TextUtils.TruncateAt.END);
        GradientDrawable bg = new GradientDrawable();
        if (activeCrimson) {
            bg.setOrientation(GradientDrawable.Orientation.TOP_BOTTOM);
            bg.setColors(new int[] { 0xFFF43F5E, 0xFFE11D48 });
            bg.setStroke(dp(1), 0x66FDA4AF);
        } else {
            bg.setColor(0xCC0D1729);
            bg.setStroke(dp(1), 0xFF334155);
        }
        bg.setCornerRadius(dp(10));
        b.setBackground(bg);
        b.setStateListAnimator(null);
        return b;
    }

    private Button patchOutlineBtn(String text, boolean fullWidth) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextColor(0xFFE2E8F0);
        b.setTextSize(13);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setPadding(dp(18), 0, dp(18), 0);
        b.setSingleLine(true);
        b.setEllipsize(android.text.TextUtils.TruncateAt.END);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(fullWidth ? 0xE60B1628 : 0xCC0A1628);
        bg.setStroke(dp(1), 0xAA0EA5E9);
        bg.setCornerRadius(dp(10));
        b.setBackground(bg);
        b.setStateListAnimator(null);
        return b;
    }

    private void showControlsGuide() {
        android.app.Dialog dialog = new android.app.Dialog(this);
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE);

        LinearLayout panel = column();
        panel.setPadding(dp(20), dp(16), dp(20), dp(18));
        GradientDrawable pBg = new GradientDrawable();
        pBg.setColor(0xF6091122);
        pBg.setCornerRadius(dp(20));
        pBg.setStroke(dp(2), 0xFF0EA5E9);
        panel.setBackground(pBg);

        // Header: gamepad icon + title
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.addView(new MiniIconView(this, "gamepad", 0xFF22D3EE), new LinearLayout.LayoutParams(dp(22), dp(22)));
        TextView title = label(tr(
                "Guía completa de controles — PES 2018",
                "Complete Controls Guide — PES 2018",
                "Panduan Kontrol Lengkap — PES 2018"), 19, Color.WHITE, true);
        title.setPadding(dp(10), 0, 0, 0);
        header.addView(title, new LinearLayout.LayoutParams(0, -2, 1f));
        panel.addView(header);
        panel.addView(cyanCrimsonDivider(), params(dp(2), 10));

        // 2x5 Grid of 10 PES 2018 controls
        final String[][] items = new String[][] {
                { "A", "0xFF10F0A0", tr("Pase / Presión", "Pass / Press", "Umpan / Tekan"),
                        tr("Pase raso en ataque · Presionar defensa", "Short ground pass on attack · Press defender", "Umpan pendek saat menyerang · Tekan lawan") },
                { "B", "0xFFFF4D6D", tr("Centro / Entrada", "Cross / Slide", "Umpan Silang / Tekel"),
                        tr("Pase alto y centro · Entrada en defensa", "Lofted pass & cross · Slide Tackle on defense", "Umpan lambung & silang · Tekel luncur") },
                { "X", "0xFF38BDF8", tr("Tiro / Despeje", "Shoot / Clear", "Tembak / Sapu"),
                        tr("Disparo a puerta · Despejar en defensa", "Shot on goal · Clear ball from defense", "Tendang ke gawang · Buang bola di belakang") },
                { "Y", "0xFFFACC15", tr("Pase al hueco", "Through Ball", "Umpan Terobosan"),
                        tr("Pase al espacio · Salir el portero", "Through pass into space · Rush goalkeeper", "Umpan ke ruang kosong · Majukan kiper") },
                { "LB", "0xFF3B82F6", tr("Cambiar jugador", "Switch Player", "Ganti Pemain"),
                        tr("Cambio rápido al jugador más cercano", "Instant cursor switch to nearest player", "Ganti kursor cepat ke pemain terdekat") },
                { "RB", "0xFFF43F5E", tr("Correr (Sprint)", "Sprint", "Lari Cepat"),
                        tr("Correr (o empuja el stick al borde)", "Sprint (or push left stick to edge for Auto Sprint)", "Lari cepat (atau dorong stik kiri ke tepi)") },
                { "RT", "0xFF22D3EE", tr("Regate fino", "Finesse Dribble", "Dribble Halus"),
                        tr("Control cercano con el stick izquierdo", "Close ball control & dribbling with left stick", "Kontrol bola dekat dengan stik kiri") },
                { "LT", "0xFF60A5FA", tr("Control manual", "Manual Aim", "Arah Manual"),
                        tr("Pase y tiro en dirección manual total", "Full manual passing & shooting direction", "Arah umpan & tembakan manual penuh") },
                { "R3", "0xFFA78BFA", tr("Filigranas", "Skill Moves", "Trik Skill"),
                        tr("Regates y fintas con el stick derecho", "Individual skills & feints with right stick", "Skill & goce individu dengan stik kanan") },
                { "▲▼", "0xFFFBBF24", tr("Mentalidad", "Team Mentality", "Mentalitas Tim"),
                        tr("Cambio rápido entre ultra defensivo y ataque", "Quick switch from Ultra Defensive to All-Out Attack", "Ganti cepat dari Bertahan ke Menyerang") }
        };

        ScrollView scroller = new ScrollView(this);
        scroller.setVerticalScrollBarEnabled(false);
        LinearLayout grid = column();
        grid.setPadding(0, dp(10), 0, dp(10));
        for (int i = 0; i < items.length; i += 2) {
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setBaselineAligned(false);
            row.addView(guideTile(items[i][0], Long.decode(items[i][1]).intValue(), items[i][2], items[i][3]),
                    new LinearLayout.LayoutParams(0, -1, 1f));
            LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(0, -1, 1f);
            rp.leftMargin = dp(10);
            row.addView(guideTile(items[i + 1][0], Long.decode(items[i + 1][1]).intValue(), items[i + 1][2], items[i + 1][3]), rp);
            grid.addView(row, params(-2, i == 0 ? 0 : 8));
        }
        scroller.addView(grid);
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(-1, 0, 1f);
        sp.topMargin = dp(2);
        panel.addView(scroller, sp);

        Button closeBtn = patchAccentBtn(tr(
                "Entendido — Cerrar", "Got It — Close", "Mengerti — Tutup"), true);
        closeBtn.setTextSize(14);
        closeBtn.setOnClickListener(v -> dialog.dismiss());
        panel.addView(closeBtn, params(dp(44), 6));

        dialog.setContentView(panel);
        Window w = dialog.getWindow();
        if (w != null) {
            w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT));
            int width = Math.round(getResources().getDisplayMetrics().widthPixels * 0.9f);
            int maxH = Math.round(getResources().getDisplayMetrics().heightPixels * 0.9f);
            w.setLayout(width, Math.min(maxH, dp(520)));
            w.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);
            WindowManager.LayoutParams lp = w.getAttributes();
            lp.dimAmount = 0.72f;
            w.setAttributes(lp);
        }
        dialog.show();
    }

    private LinearLayout guideTile(String badgeText, int badgeColor, String title, String subtitle) {
        LinearLayout tile = new LinearLayout(this);
        tile.setOrientation(LinearLayout.HORIZONTAL);
        tile.setGravity(Gravity.CENTER_VERTICAL);
        tile.setPadding(dp(12), dp(8), dp(12), dp(8));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xE60C1628);
        bg.setCornerRadius(dp(14));
        bg.setStroke(dp(1), 0xFF233856);
        tile.setBackground(bg);

        TextView badge = label(badgeText, badgeText.length() > 1 ? 11 : 14, 0xFF07111F, true);
        badge.setGravity(Gravity.CENTER);
        GradientDrawable circle = new GradientDrawable();
        circle.setShape(GradientDrawable.OVAL);
        circle.setColor(badgeColor);
        badge.setBackground(circle);
        tile.addView(badge, new LinearLayout.LayoutParams(dp(34), dp(34)));

        LinearLayout texts = column();
        texts.setPadding(dp(10), 0, 0, 0);
        texts.addView(label(title, 13, Color.WHITE, true));
        TextView sub = label(subtitle, 10, 0xFF94A3B8, false);
        sub.setMaxLines(2);
        sub.setEllipsize(android.text.TextUtils.TruncateAt.END);
        texts.addView(sub);
        tile.addView(texts, new LinearLayout.LayoutParams(0, -2, 1f));
        return tile;
    }

    /** Crisp inline vector icons for Patches cards and Controls Guide header. */
    private static final class MiniIconView extends View {
        private final String kind;
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Path path = new Path();

        MiniIconView(android.content.Context ctx, String kind, int color) {
            super(ctx);
            this.kind = kind;
            paint.setColor(color);
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeCap(Paint.Cap.ROUND);
            paint.setStrokeJoin(Paint.Join.ROUND);
        }

        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), h = getHeight();
            float s = Math.min(w, h) / 24f;
            paint.setStrokeWidth(Math.max(2f, 2.2f * s));
            if ("layers".equals(kind)) {
                path.reset();
                path.moveTo(12 * s, 3 * s);
                path.lineTo(21 * s, 8 * s);
                path.lineTo(12 * s, 13 * s);
                path.lineTo(3 * s, 8 * s);
                path.close();
                c.drawPath(path, paint);
                path.reset();
                path.moveTo(3 * s, 12.5f * s);
                path.lineTo(12 * s, 17.5f * s);
                path.lineTo(21 * s, 12.5f * s);
                c.drawPath(path, paint);
                path.reset();
                path.moveTo(3 * s, 16.5f * s);
                path.lineTo(12 * s, 21.5f * s);
                path.lineTo(21 * s, 16.5f * s);
                c.drawPath(path, paint);
            } else if ("sparkle".equals(kind)) {
                path.reset();
                path.moveTo(12 * s, 3 * s);
                path.lineTo(14.5f * s, 9.5f * s);
                path.lineTo(21 * s, 12 * s);
                path.lineTo(14.5f * s, 14.5f * s);
                path.lineTo(12 * s, 21 * s);
                path.lineTo(9.5f * s, 14.5f * s);
                path.lineTo(3 * s, 12 * s);
                path.lineTo(9.5f * s, 9.5f * s);
                path.close();
                c.drawPath(path, paint);
            } else if ("gamepad".equals(kind)) {
                RectF body = new RectF(2 * s, 6.5f * s, 22 * s, 17.5f * s);
                c.drawRoundRect(body, 5 * s, 5 * s, paint);
                c.drawLine(6 * s, 12 * s, 10 * s, 12 * s, paint);
                c.drawLine(8 * s, 10 * s, 8 * s, 14 * s, paint);
                paint.setStyle(Paint.Style.FILL);
                c.drawCircle(15.5f * s, 11 * s, 1.1f * s, paint);
                c.drawCircle(18 * s, 13 * s, 1.1f * s, paint);
                paint.setStyle(Paint.Style.STROKE);
            }
        }
    }

    private void showDrivers() {
        List<String> ids = new ArrayList<>(), names = new ArrayList<>();
        List<GpuDrivers.Driver> imported = GpuDrivers.imported(this);
        ids.add(GpuDrivers.AUTO); names.add(tr("Automático (recomendado)", "Automatic (recommended)", "Otomatis (disarankan)"));
        ids.add(GpuDrivers.SYSTEM); names.add(tr("El del teléfono", "Device default", "Bawaan perangkat"));
        if (GpuDrivers.bundledFits(this)) { ids.add(GpuDrivers.BUNDLED); names.add("Turnip (incluido)"); }
        for (GpuDrivers.Driver d : imported) { ids.add(d.id); names.add(d.name); }
        int checked = Math.max(0, ids.indexOf(GpuDrivers.selectedId(this)));
        AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle("Driver GPU")
                .setSingleChoiceItems(names.toArray(new String[0]), checked, (d, i) -> {
                    GpuDrivers.select(this, ids.get(i));
                    d.dismiss();
                    refresh();
                }).setNegativeButton(tr("Cerrar", "Close", "Tutup"), null);
        if (GpuDrivers.adreno()) b.setPositiveButton(tr("Importar ZIP", "Import ZIP", "Impor ZIP"), (d, w) -> {
            try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK_DRIVER); }
            catch (android.content.ActivityNotFoundException e) { Toast.makeText(this, "No file picker available.", Toast.LENGTH_LONG).show(); }
        });
        if (!imported.isEmpty()) b.setNeutralButton(tr("Borrar uno", "Delete one", "Hapus satu"), (d, w) -> {
            String[] n = new String[imported.size()];
            for (int i = 0; i < n.length; i++) n[i] = imported.get(i).name;
            new AlertDialog.Builder(this).setTitle(tr("Borrar driver", "Delete driver", "Hapus driver")).setItems(n, (dd, i) -> {
                try { GpuDrivers.remove(this, imported.get(i)); }
                catch (java.io.IOException e) { Toast.makeText(this, "Error: " + e.getMessage(), Toast.LENGTH_LONG).show(); }
                refresh();
            }).setNegativeButton(tr("Cancelar", "Cancel", "Batal"), null).show();
        });
        b.show();
    }

    private String probeSummary() {
        try {
            org.json.JSONObject j = new org.json.JSONObject(GameOptions.prefs(this).getString("gpu_report", "{}"));
            return j.optBoolean("loaded") && j.optInt("device") == 0 ? "✓  Vulkan " + j.optString("vulkan")
                    : j.has("error") ? "✗  " + tr("No funciona", "Failed", "Gagal") : tr("Sin comprobar", "Not checked", "Belum dicek");
        } catch (org.json.JSONException e) { return tr("Sin comprobar", "Not checked", "Belum dicek"); }
    }

    private void probe(boolean show) {
        if (probing) return;
        probing = true;
        if (show) refresh();
        Runnable late = () -> finishProbe("{\"loaded\":false,\"error\":\"driver timeout\"}", show);
        main.postDelayed(late, 9000);
        ResultReceiver mine = new ResultReceiver(main) {
            @Override protected void onReceiveResult(int code, Bundle b) {
                main.removeCallbacks(late);
                finishProbe(b.getString("json", ""), show);
            }
        };
        Parcel p = Parcel.obtain();
        mine.writeToParcel(p, 0);
        p.setDataPosition(0);
        ResultReceiver reply = ResultReceiver.CREATOR.createFromParcel(p);
        p.recycle();
        try { startService(new Intent(this, GpuProbeService.class).putExtra(GpuProbeService.EXTRA_REPLY, reply)); }
        catch (RuntimeException e) { main.removeCallbacks(late); probing = false; }
    }

    private void finishProbe(String json, boolean show) {
        if (!probing) return;
        probing = false;
        GameOptions.prefs(this).edit().putString("gpu_report", json).commit();
        GpuProfile.forget();
        if (isFinishing() || isDestroyed()) return;
        boolean ok = false;
        String text;
        try {
            org.json.JSONObject j = new org.json.JSONObject(json);
            ok = j.optBoolean("loaded") && j.optInt("device") == 0;
            text = ok ? j.optString("gpu") + "\nVulkan " + j.optString("vulkan") + "\n" + j.optString("driver").trim() + "\n\nOK"
                    : "Driver «" + GpuDrivers.describe(this) + "» error: " + j.optString("error", "device failed") + ".";
            if (!(ok && j.optBoolean("descriptorIndexing")) && GpuDrivers.tryOther(this)) { probe(show); return; }
            if (ok && !j.optBoolean("descriptorIndexing")) {
                text += "\n\nMissing descriptor indexing." + (GpuDrivers.bundledFits(this) ? " Try Turnip." : "");
                show = true;
            }
        } catch (org.json.JSONException e) { text = "Cannot read GPU report."; }
        if (!ok && GpuDrivers.active(this) != null) {
            GpuDrivers.select(this, GpuDrivers.SYSTEM);
            text += "\n\nFalling back to system driver.";
            show = true;
        }
        TextView sum = findViewById(android.R.id.summary);
        if (sum != null) sum.setText(GpuProfile.of(this).describe());
        refresh();
        if (show) new AlertDialog.Builder(this).setTitle("GPU").setMessage(text).setPositiveButton("OK", null).show();
    }

    private String contentName(Uri uri) {
        try (android.database.Cursor cursor = getContentResolver().query(uri,
                new String[]{android.provider.DocumentsContract.Document.COLUMN_DISPLAY_NAME},
                null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                String name = cursor.getString(0);
                if (name != null && !name.isEmpty()) return name;
            }
        } catch (RuntimeException ignored) {
        }
        String name = uri.getLastPathSegment();
        return name == null || name.isEmpty() ? "Imported patch" : name;
    }

    private void choose(GameOptions.Option o) {
        int checked = 0;
        String current = GameOptions.get(this, o.key);
        for (int i = 0; i < o.values.length; i++) if (o.values[i].equals(current)) checked = i;
        new AlertDialog.Builder(this).setTitle(optionTitle(o))
                .setSingleChoiceItems(optionLabels(o), checked, (d, which) -> {
                    GameOptions.set(this, o.key, o.values[which]);
                    d.dismiss();
                    refresh();
                }).setNegativeButton(tr("Cancelar", "Cancel", "Batal"), null).show();
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        refresh();
        if (result == RESULT_OK && data != null && data.getData() != null) {
            Uri patchUri = data.getData();
            if (request == PICK_PATCH) {
                String displayName = contentName(patchUri);
                android.content.Context app = getApplicationContext();
                new Thread(() -> {
                    String error = null;
                    try {
                        PatchArchive.installFile(app, patchUri, displayName);
                    } catch (Exception e) {
                        android.util.Log.e("PES18", "patch", e);
                        error = e.getMessage() == null ? e.toString() : e.getMessage();
                    }
                    String message = error == null
                            ? tr("Patch instalado. Actívalo en la lista.", "Patch installed. Enable it in the list.", "Patch dipasang. Aktifkan di daftar.")
                            : tr("No se pudo instalar: ", "Could not install: ", "Gagal memasang: ") + error;
                    main.post(() -> { Toast.makeText(app, message, Toast.LENGTH_LONG).show(); refresh(); });
                }, "patch-install").start();
                return;
            }
            if (request == PICK_PATCH_FOLDER) {
                try {
                    getContentResolver().takePersistableUriPermission(patchUri,
                            Intent.FLAG_GRANT_READ_URI_PERMISSION);
                } catch (SecurityException ignored) {
                }
                String displayName = contentName(patchUri);
                android.content.Context app = getApplicationContext();
                new Thread(() -> {
                    String error = null;
                    try {
                        PatchArchive.installFolder(app, patchUri, displayName);
                    } catch (Exception e) {
                        android.util.Log.e("PES18", "patch-folder", e);
                        error = e.getMessage() == null ? e.toString() : e.getMessage();
                    }
                    String message = error == null
                            ? tr("Carpeta de patch instalada.", "Patch folder installed.", "Folder patch dipasang.")
                            : tr("No se pudo instalar: ", "Could not install: ", "Gagal memasang: ") + error;
                    main.post(() -> { Toast.makeText(app, message, Toast.LENGTH_LONG).show(); refresh(); });
                }, "patch-folder-install").start();
                return;
            }
        }
        if (request != PICK_DRIVER || result != RESULT_OK || data == null || data.getData() == null) return;
        Uri zip = data.getData();
        android.content.Context app = getApplicationContext();
        new Thread(() -> {
            String error = null;
            GpuDrivers.Driver d = null;
            try { d = GpuDrivers.importZip(app, zip); GpuDrivers.select(app, d.id); }
            catch (Exception e) { android.util.Log.e("PES18", "driver", e); error = e.getMessage() == null ? e.toString() : e.getMessage(); }
            String message = error == null ? "Driver OK: " + d.name : "Error: " + error;
            boolean ok = error == null;
            main.post(() -> {
                Toast.makeText(app, message, Toast.LENGTH_LONG).show();
                if (!isFinishing() && !isDestroyed()) { refresh(); if (ok) probe(true); }
            });
        }, "driver").start();
    }

    @Override public void onRequestPermissionsResult(int request, String[] names, int[] results) {
        super.onRequestPermissionsResult(request, names, results);
        refresh();
    }

    private void launch() {
        List<ActivityManager.RunningAppProcessInfo> all = ((ActivityManager) getSystemService(ACTIVITY_SERVICE)).getRunningAppProcesses();
        if (all != null) for (ActivityManager.RunningAppProcessInfo p : all)
            if (p.uid == android.os.Process.myUid() && p.processName.equals(getPackageName() + ":game"))
                android.os.Process.killProcess(p.pid);
        startActivity(new Intent(this, GameActivity.class));
    }

    private LinearLayout column() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); return l; }
    private LinearLayout.LayoutParams params(int height, int top) { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, height); p.topMargin = dp(top); return p; }

    private View row(String title, String value, Runnable click) {
        LinearLayout r = new LinearLayout(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(dp(12), dp(10), dp(12), dp(10));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0x14FFFFFF);
        bg.setStroke(dp(1), 0x1AFFFFFF);
        bg.setCornerRadius(dp(10));
        r.setBackground(bg);
        r.setFocusable(true);
        r.setOnClickListener(v -> click.run());
        r.addView(label(title, 13, Color.WHITE, false), new LinearLayout.LayoutParams(0, -2, 1f));
        TextView t = label(value + "  ›", 12, FCB_BLUE_LIGHT, true);
        t.setGravity(Gravity.END);
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1.15f));
        r.setLayoutParams(params(-2, 6));
        return r;
    }

    private LinearLayout card() {
        LinearLayout c = column();
        c.setPadding(dp(16), dp(12), dp(16), dp(14));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(FCB_NAVY_CARD);
        bg.setCornerRadius(dp(16));
        bg.setStroke(dp(1), 0x26FFFFFF);
        c.setBackground(bg);
        return c;
    }

    private Button button(String text, boolean primary) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextColor(Color.WHITE);
        b.setTextSize(13);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable bg = primary
                ? new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, new int[] { FCB_GARNET, FCB_GARNET_BRIGHT, FCB_BLUE })
                : new GradientDrawable();
        if (!primary) {
            bg.setColor(0xCC0A1228);
            bg.setStroke(dp(1), 0x663A8DDE);
        }
        bg.setCornerRadius(dp(12));
        b.setBackground(bg);
        b.setStateListAnimator(null);
        return b;
    }

    private Button slantedButton(String text, boolean primary) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextColor(primary ? Color.WHITE : FCB_BLUE_LIGHT);
        b.setTextSize(primary ? 18 : 15);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setBackground(primary
                ? new SlantedDrawable(FCB_GARNET, FCB_BLUE, 0x44FFFFFF, dp(12), dp(10))
                : new SlantedDrawable(0xDD0B1226, 0xDD0B1226, 0x991B6FC2, dp(12), dp(10)));
        b.setStateListAnimator(null);
        return b;
    }

    private TextView label(String text, int sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextSize(sp);
        t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    /** Custom Blaugrana backdrop: navy scrim, diagonal red/blue stripes, slanted left sidebar, and glowing seam. */
    private final class BlaugranaBackdropView extends View {
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Path path = new Path();

        BlaugranaBackdropView(android.content.Context ctx) { super(ctx); }

        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), h = getHeight();
            if (w <= 0 || h <= 0) return;

            // Deep Blaugrana directional scrim
            paint.setStyle(Paint.Style.FILL);
            paint.setShader(new LinearGradient(0, 0, w, h,
                    new int[] { 0xE8060A18, 0xB8070E22, 0x85003064, 0x856E0030 },
                    new float[] { 0f, 0.45f, 0.78f, 1f }, Shader.TileMode.CLAMP));
            c.drawRect(0, 0, w, h, paint);
            paint.setShader(null);

            // Translucent diagonal Blaugrana stripes on the right
            drawStripe(c, w * 0.62f, w * 0.68f, h, w * 0.14f, 0x42004D98);
            drawStripe(c, w * 0.71f, w * 0.77f, h, w * 0.14f, 0x44A50044);
            drawStripe(c, w * 0.80f, w * 0.85f, h, w * 0.14f, 0x33004D98);
            drawStripe(c, w * 0.88f, w * 0.93f, h, w * 0.14f, 0x33A50044);

            // Slanted left sidebar polygon
            float topX = dp(224);
            float botX = dp(196);
            path.reset();
            path.moveTo(0, 0);
            path.lineTo(topX, 0);
            path.lineTo(botX, h);
            path.lineTo(0, h);
            path.close();
            paint.setShader(new LinearGradient(0, 0, 0, h, 0xF5060A18, 0xF0070D1E, Shader.TileMode.CLAMP));
            c.drawPath(path, paint);
            paint.setShader(null);

            // Crisp Garnet -> Gold -> Blue diagonal seam line
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeWidth(dp(2));
            paint.setShader(new LinearGradient(topX, 0, botX, h,
                    new int[] { FCB_GARNET_BRIGHT, FCB_GOLD, FCB_BLUE_BRIGHT },
                    new float[] { 0f, 0.5f, 1f }, Shader.TileMode.CLAMP));
            c.drawLine(topX, 0, botX, h, paint);
            paint.setShader(null);
        }

        private void drawStripe(Canvas c, float x1, float x2, float h, float skew, int color) {
            path.reset();
            path.moveTo(x1 + skew, 0);
            path.lineTo(x2 + skew, 0);
            path.lineTo(x2 - skew, h);
            path.lineTo(x1 - skew, h);
            path.close();
            paint.setColor(color);
            c.drawPath(path, paint);
        }
    }

    /** Skewed parallelogram drawable for cards and hero buttons (keeps inner text crisp and straight). */
    private static final class SlantedDrawable extends android.graphics.drawable.Drawable {
        private final int startColor, endColor, strokeColor;
        private final float radius, slant;
        private final Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint stroke = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Path path = new Path();

        SlantedDrawable(int startColor, int endColor, int strokeColor, float radius, float slant) {
            this.startColor = startColor;
            this.endColor = endColor;
            this.strokeColor = strokeColor;
            this.radius = radius;
            this.slant = slant;
            stroke.setStyle(Paint.Style.STROKE);
            stroke.setStrokeWidth(2.2f);
            stroke.setColor(strokeColor);
            fill.setStyle(Paint.Style.FILL);
        }

        @Override public void draw(Canvas c) {
            Rect b = getBounds();
            float w = b.width(), h = b.height();
            float pad = 2f;
            float s = Math.min(slant, w * 0.12f);
            path.reset();
            path.moveTo(b.left + s + pad, b.top + pad);
            path.lineTo(b.right - pad, b.top + pad);
            path.lineTo(b.right - s - pad, b.bottom - pad);
            path.lineTo(b.left + pad, b.bottom - pad);
            path.close();
            fill.setPathEffect(new CornerPathEffect(radius));
            stroke.setPathEffect(new CornerPathEffect(radius));
            fill.setShader(new LinearGradient(b.left, b.top, b.right, b.bottom, startColor, endColor, Shader.TileMode.CLAMP));
            c.drawPath(path, fill);
            c.drawPath(path, stroke);
        }

        @Override public void setAlpha(int alpha) { fill.setAlpha(alpha); stroke.setAlpha(alpha); }
        @Override public void setColorFilter(ColorFilter cf) { fill.setColorFilter(cf); stroke.setColorFilter(cf); }
        @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    }
}
