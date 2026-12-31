package com.pes18.androidevolved;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.util.*;

/** El lanzador, con el estilo de los otros ports: carpetas y JUGAR a la izquierda, opciones y driver a la derecha. */
public final class LauncherActivity extends Activity {
    private static final int PICK_DRIVER = 1, ASK_ACCESS = 2, ACCENT = 0xFFFF3B30;
    static final String CHANNEL = "https://www.youtube.com/@daniel54bhp";
    private final Handler main = new Handler(Looper.getMainLooper());
    private TextView status, modsStatus, subtitleView, foldersTitleView, optionsTitleView;
    private Button play, access, gameBtn, modsBtn, kontrolBtn, patchBtn, reportBtn, channelBtn;
    private Button langEsBtn, langEnBtn, langIdBtn;
    private LinearLayout folders, options;
    private String uiLang;
    private boolean probing;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        uiLang = loadUiLang();
        setContentView(build());
        immersive();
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

    private String tr(String es, String en, String id) {
        return "id".equals(uiLang) ? id : "en".equals(uiLang) ? en : es;
    }

    private void styleLangButton(Button b, boolean active) {
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(active ? ACCENT : 0x00000000);
        bg.setCornerRadius(dp(7));
        b.setBackground(bg);
        b.setTextColor(active ? Color.WHITE : 0xB3FFFFFF);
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
        b.setPadding(dp(8), dp(4), dp(8), dp(4));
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
            case GameOptions.ASPECT: return tr("Imagen", "Aspect ratio", "Rasio layar");
            case GameOptions.MSAA: return tr("Suavizado extra", "Extra anti-aliasing", "Anti-aliasing ekstra");
            case GameOptions.FXAA: return tr("Suavizado del juego", "In-game anti-aliasing", "FXAA bawaan");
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
            case GameOptions.ASPECT:
                return id ? new String[] {"16:9 asli", "Layar penuh"}
                          : new String[] {"Original 16:9", "Full screen"};
            case GameOptions.MSAA:
                return id ? new String[] {"Mati", "MSAA 2x", "MSAA 4x"}
                          : new String[] {"Off", "MSAA 2x", "MSAA 4x"};
            case GameOptions.FXAA:
                return id ? new String[] {"FXAA seperti konsol", "Mati · lebih cepat"}
                          : new String[] {"FXAA, like console", "Off · faster"};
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
    @Override protected void onResume() {
        super.onResume(); refresh();
        String crash = Diagnostics.unreportedCrash(this); if (crash == null) return;
        Diagnostics.acknowledge(this);
        if (GpuDrivers.diedStarting(this) && GpuDrivers.tryOther(this)) {
            refresh();
            new AlertDialog.Builder(this).setTitle("El juego se cerró al arrancar").setMessage("La próxima vez se usará otro driver de la GPU: " + GpuDrivers.describe(this) + ". Vuelve a tocar JUGAR.")
                .setPositiveButton("Entendido", null).setNeutralButton("Reportar", (d, w) -> report(crash)).show();
            return;
        }
        new AlertDialog.Builder(this).setTitle("El juego se cerró").setMessage(crash + ".\n\n¿Quieres enviar las líneas de error a GitHub para que se pueda corregir?")
            .setPositiveButton("Reportar", (d, w) -> report(crash)).setNegativeButton("Ahora no", null).show();
    }
    /** Opens GitHub's new issue with the error lines written; the whole log waits on the clipboard. */
    private void report(String what) {
        Toast.makeText(this, "Preparando el registro…", Toast.LENGTH_SHORT).show();
        android.content.Context app = getApplicationContext();
        new Thread(() -> {
            Diagnostics.Issue issue; try { issue = Diagnostics.issue(app, what); }
            catch (RuntimeException e) { android.util.Log.e("PES18", "report", e); main.post(() -> Toast.makeText(app, "No se pudo preparar el registro: " + e, Toast.LENGTH_LONG).show()); return; }
            main.post(() -> { if (isFinishing() || isDestroyed()) return;
                new AlertDialog.Builder(this).setTitle("Reportar un problema en GitHub").setMessage("Se abrirá GitHub con los datos del teléfono y las líneas de error ya escritas. "
                        + "Cuenta qué pasó y pulsa el botón para enviar; no hay que adjuntar nada. Necesitas una cuenta de GitHub.\n\nEl registro completo queda copiado: "
                        + "pégalo al final del texto para enviar todas las líneas.\n\nEl reporte es público. No incluye archivos del juego ni partidas.")
                    .setPositiveButton("Abrir GitHub", (d, w) -> { copy(issue.full); open(issue.uri.toString()); })
                    .setNeutralButton("Compartir archivo", (d, w) -> share(issue.full))
                    .setNegativeButton("Cancelar", null).show(); });
        }, "report").start();
    }
    /** El informe como archivo, para mandarlo por la app que se quiera. */
    private void share(String text) {
        try (java.io.FileOutputStream out = new java.io.FileOutputStream(ReportProvider.file(this))) { out.write(text.getBytes(java.nio.charset.StandardCharsets.UTF_8)); }
        catch (java.io.IOException e) { copy(text); Toast.makeText(this, "Registro copiado", Toast.LENGTH_SHORT).show(); return; }
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_STREAM, ReportProvider.uri(this)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(android.content.ClipData.newRawUri("", ReportProvider.uri(this)));
        startActivity(Intent.createChooser(send, "Enviar el registro"));
    }
    private void copy(String text) {
        try { ((android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(android.content.ClipData.newPlainText("PES18", text)); }
        catch (RuntimeException e) { Toast.makeText(this, "No se pudo copiar el registro", Toast.LENGTH_LONG).show(); }
    }
    private void open(String url) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
        catch (android.content.ActivityNotFoundException e) { Toast.makeText(this, "No hay un navegador para abrir " + url, Toast.LENGTH_LONG).show(); }
    }
    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) immersive(); }
    private void immersive() {
        getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    private View build() {
        FrameLayout screen = new FrameLayout(this);
        ImageView back = new ImageView(this); back.setImageResource(R.drawable.background); back.setScaleType(ImageView.ScaleType.CENTER_CROP);
        back.setColorFilter(0x66000000, PorterDuff.Mode.SRC_ATOP);
        screen.addView(back, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout columns = new LinearLayout(this); columns.setPadding(dp(24), dp(8), dp(24), dp(8));
        screen.addView(columns, new FrameLayout.LayoutParams(-1, -1));

        LinearLayout left = column(); ScrollView leftScroll = new ScrollView(this); leftScroll.setFillViewport(true); leftScroll.addView(left);
        columns.addView(leftScroll, new LinearLayout.LayoutParams(0, -1, 1.12f));

        LinearLayout header = new LinearLayout(this); header.setGravity(Gravity.CENTER_VERTICAL);
        ImageView logo = new ImageView(this); logo.setImageResource(R.drawable.logo);
        header.addView(logo, new LinearLayout.LayoutParams(dp(58), dp(58)));
        LinearLayout titles = column(); titles.setPadding(dp(10), 0, dp(8), 0);
        TextView name = label("PES 2018 ANDROID EVOLVED", 18, Color.WHITE, true); name.setTypeface(Typeface.create("sans-serif-condensed", Typeface.BOLD_ITALIC));
        subtitleView = label("", 11, 0xB3FFFFFF, false);
        titles.addView(name); titles.addView(subtitleView);
        header.addView(titles, new LinearLayout.LayoutParams(0, -2, 1f));

        LinearLayout langBar = new LinearLayout(this);
        langBar.setOrientation(LinearLayout.HORIZONTAL);
        langBar.setPadding(dp(2), dp(2), dp(2), dp(2));
        GradientDrawable lbBg = new GradientDrawable();
        lbBg.setColor(0x99000000);
        lbBg.setCornerRadius(dp(9));
        lbBg.setStroke(dp(1), 0x4DFFFFFF);
        langBar.setBackground(lbBg);
        langEsBtn = langChip("ES", "es");
        langEnBtn = langChip("EN", "en");
        langIdBtn = langChip("ID", "id");
        langBar.addView(langEsBtn);
        langBar.addView(langEnBtn);
        langBar.addView(langIdBtn);
        updateLangButtons();
        header.addView(langBar, new LinearLayout.LayoutParams(-2, -2));
        left.addView(header);

        LinearLayout card = card(); card.setPadding(dp(12), dp(8), dp(12), dp(8)); left.addView(card, params(-2, 6));
        foldersTitleView = label("", 11, ACCENT, true); card.addView(foldersTitleView);
        status = label("", 12, 0xE6FFFFFF, false); status.setPadding(0, dp(2), 0, 0); card.addView(status);
        modsStatus = label("", 12, 0xB3FFFFFF, false); modsStatus.setPadding(0, dp(1), 0, dp(1)); card.addView(modsStatus);
        access = button("Dar permiso para leer tus carpetas", false); access.setOnClickListener(v -> GameFiles.askAccess(this, ASK_ACCESS)); card.addView(access, params(dp(38), 4));
        folders = new LinearLayout(this); card.addView(folders, params(dp(38), 5));
        gameBtn = button("", false); gameBtn.setTextSize(13); gameBtn.setOnClickListener(v -> new FolderPicker(this, true, GameFiles.gameFolder(this), f -> { GameFiles.setGameFolder(this, f); refresh(); }).show());
        modsBtn = button("", false); modsBtn.setTextSize(13); modsBtn.setOnClickListener(v -> showMods(false));
        folders.addView(gameBtn, new LinearLayout.LayoutParams(0, -1, 1.35f));
        LinearLayout.LayoutParams mp = new LinearLayout.LayoutParams(0, -1, 1f); mp.leftMargin = dp(6); folders.addView(modsBtn, mp);

        LinearLayout quick = new LinearLayout(this); card.addView(quick, params(dp(38), 5));
        kontrolBtn = button("", false); kontrolBtn.setTextSize(13);
        GradientDrawable kBg = (GradientDrawable) kontrolBtn.getBackground();
        kBg.setColor(0x33EC008C); kBg.setStroke(dp(1), 0x99EC008C);
        kontrolBtn.setOnClickListener(v -> showControlsDialog());
        patchBtn = button("", false); patchBtn.setTextSize(13); patchBtn.setOnClickListener(v -> showMods(true));
        quick.addView(kontrolBtn, new LinearLayout.LayoutParams(0, -1, 1f));
        LinearLayout.LayoutParams pp = new LinearLayout.LayoutParams(0, -1, 1f); pp.leftMargin = dp(6); quick.addView(patchBtn, pp);

        play = button("", true); play.setTextSize(20); play.setOnClickListener(v -> launch()); left.addView(play, params(dp(46), 7));
        channelBtn = button("", false); channelBtn.setTextSize(12);
        channelBtn.setOnClickListener(v -> open(CHANNEL));
        reportBtn = button("", false); reportBtn.setTextSize(12); reportBtn.setOnClickListener(v -> report(null));
        LinearLayout links = new LinearLayout(this); left.addView(links, params(dp(38), 6));
        links.addView(reportBtn, new LinearLayout.LayoutParams(0, -1, 1f)); LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(0, -1, 1.15f); cp.leftMargin = dp(6); links.addView(channelBtn, cp);

        LinearLayout right = card(); right.setPadding(dp(14), dp(10), dp(14), dp(10));
        LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(0, -1, 1f); rp.leftMargin = dp(16); columns.addView(right, rp);
        optionsTitleView = label("", 12, ACCENT, true); right.addView(optionsTitleView);
        TextView phone = label(GpuProfile.of(this).describe(), 12, 0x99FFFFFF, false); phone.setId(android.R.id.summary); right.addView(phone);
        ScrollView scroll = new ScrollView(this); options = column(); scroll.addView(options); right.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1f));
        return screen;
    }

    private void refresh() {
        updateLangButtons();
        subtitleView.setText(tr("La versión de Xbox 360, nativa para Android", "The Xbox 360 version, native for Android", "Versi Xbox 360, native untuk Android"));
        foldersTitleView.setText(tr("CARPETAS", "FOLDERS", "FOLDER"));
        optionsTitleView.setText(tr("OPCIONES", "OPTIONS", "PENGATURAN"));
        access.setText(tr("Dar permiso para leer tus carpetas", "Grant storage access permission", "Izinkan akses penyimpanan"));
        gameBtn.setText(tr("Carpeta del juego", "Game folder", "File game"));
        modsBtn.setText("Mods");
        kontrolBtn.setText(tr("Controles", "Controls", "Kontrol"));
        patchBtn.setText("Patch");
        play.setText(tr("JUGAR", "PLAY", "MAIN"));
        reportBtn.setText(tr("Reportar un problema", "Report an issue", "Laporkan masalah"));
        channelBtn.setText(tr("Canal del desarrollador", "Developer channel", "Channel developer"));

        boolean allowed = GameFiles.hasAccess(this); String problem = GameFiles.problem(this);
        access.setVisibility(allowed ? View.GONE : View.VISIBLE); folders.setVisibility(allowed ? View.VISIBLE : View.GONE);
        status.setText(!allowed ? tr("El juego se lee directamente de la carpeta que elijas; Android pide un permiso para eso.",
                "The game is read directly from the folder you choose; Android asks permission for that.",
                "Game dibaca langsung dari folder pilihan Anda; Android meminta izin akses.")
                : (problem == null ? tr("✓  Juego: ", "✓  Game: ", "✓  Game: ") + GameFiles.shortPath(GameFiles.gameFolder(this)) : "✗  " + problem));
        List<GameFiles.Mod> mods = allowed ? GameFiles.mods(this) : Collections.emptyList(); Set<String> off = GameFiles.modsOff(this);
        int on = 0; String one = ""; for (GameFiles.Mod m : mods) if (!off.contains(m.name)) { on++; one = m.name; }
        modsStatus.setVisibility(allowed ? View.VISIBLE : View.GONE);
        String mf = GameFiles.shortPath(GameFiles.modsFolder(this));
        modsStatus.setText(mods.isEmpty() ? tr("Sin mods en ", "No mods in ", "Belum ada patch/mod di ") + mf
                : on == 0 ? tr("Mods: todos apagados", "Mods: all disabled", "Patch/Mod: semua nonaktif")
                : on == 1 ? tr("✓  Mod: ", "✓  Mod: ", "✓  Patch/Mod: ") + one
                : tr("✓  Mods: " + on + " de " + mods.size() + " encendidos", "✓  Mods: " + on + " of " + mods.size() + " enabled", "✓  Patch/Mod: " + on + " dari " + mods.size() + " aktif"));
        play.setEnabled(problem == null); play.setAlpha(problem == null ? 1f : .4f);
        options.removeAllViews();
        options.addView(row(
                tr("Preset Snapdragon 845", "Snapdragon 845 preset", "Preset Snapdragon 845"),
                tr("720p nativo · FXAA off", "720p native · FXAA off", "720p asli · FXAA mati"),
                this::applySd845Preset));
        for (GameOptions.Option o : GameOptions.ALL) {
            String v = GameOptions.get(this, o.key), text = optionValueLabel(o, v);
            if (o.key.equals(GameOptions.RESOLUTION) && v.equals("auto")) text += " · " + GameOptions.resolution(this);
            options.addView(row(optionTitle(o), text, () -> choose(o)));
        }
        TextView gpu = label("GPU", 12, ACCENT, true); gpu.setPadding(0, dp(12), 0, dp(2)); options.addView(gpu);
        options.addView(row("Driver", GpuDrivers.describe(this), this::showDrivers));
        options.addView(row(tr("Comprobar la GPU", "Check GPU", "Cek GPU"), probing ? tr("Comprobando…", "Checking…", "Memeriksa…") : probeSummary(), () -> probe(true)));
        TextView controls = label(tr("CONTROLES", "CONTROLS", "KONTROL"), 12, ACCENT, true); controls.setPadding(0, dp(12), 0, dp(2)); options.addView(controls);
        options.addView(row(tr("Controles", "Controls", "Kontrol"), Math.round(TouchControlsView.getOpacity(this) * 100) + "%", this::showControlsDialog));
        options.addView(row(tr("Botones táctiles", "Touch buttons", "Tata letak tombol"), tr("Restablecer", "Reset", "Reset"), () -> new AlertDialog.Builder(this).setTitle(tr("Botones táctiles", "Touch buttons", "Reset tata letak"))
                .setMessage(tr("Vuelven a su sitio y a su tamaño. Durante el partido puedes moverlos, agrandarlos u ocultarlos con el botón ⚙ de arriba.",
                        "They return to their default position and size. During a match you can move, resize, or hide them with the ⚙ button.",
                        "Semua tombol kembali ke posisi dan ukuran awal. Saat bermain Anda dapat mengaturnya lewat tombol ⚙ di atas."))
                .setPositiveButton(tr("Restablecer", "Reset", "Reset"), (d, w) -> TouchControlsView.forget(this)).setNegativeButton(tr("Cancelar", "Cancel", "Batal"), null).show()));
        options.addView(row(tr("Mando físico", "Physical controller", "Stik fisik"), tr("Se detecta solo", "Auto-detected", "Deteksi otomatis"), () -> Toast.makeText(this, tr("Conecta el mando por USB o Bluetooth; los botones táctiles se ocultan al usarlo.",
                "Connect a controller via USB or Bluetooth; touch buttons hide when used.",
                "Sambungkan stik lewat USB atau Bluetooth; tombol layar menyesuaikan pengaturan."), Toast.LENGTH_LONG).show()));
        // El driver automatico puede cambiar con la version: se vuelve a comprobar.
        android.content.SharedPreferences saved = GameOptions.prefs(this);
        if (!probing && !BuildConfig.VERSION_NAME.equals(saved.getString("report_version", "")))
            saved.edit().remove("gpu_report").remove("auto_driver").remove("auto_tried").putString("report_version", BuildConfig.VERSION_NAME).commit();
        if (!probing && saved.getString("gpu_report", "").isEmpty()) probe(false);
    }

    private void applySd845Preset() {
        GameOptions.set(this, GameOptions.RESOLUTION, "720p");
        GameOptions.set(this, GameOptions.FPS, "60");
        GameOptions.set(this, GameOptions.REPLAY_FPS, "auto");
        GameOptions.set(this, GameOptions.MSAA, "1");
        GameOptions.set(this, GameOptions.FXAA, "false");
        GameOptions.set(this, GameOptions.CORES, "true");
        GameOptions.set(this, GameOptions.LOG, "info");
        Toast.makeText(this, tr(
                "Ajustes Snapdragon 845: 720p nativo, replay auto, FXAA/MSAA off. Si va lento, prueba 480p.",
                "Snapdragon 845 preset: 720p native, auto replay FPS, FXAA/MSAA off. Drop to 480p if heavy.",
                "Preset SD845 aktif: 720p asli, replay otomatis, FXAA/MSAA mati. Jika berat, turun ke 480p."), Toast.LENGTH_LONG).show();
        refresh();
    }

    // ---- Kontrol
    private void showControlsDialog() {
        final boolean[] show = { TouchControlsView.isShowControls(this) };
        final boolean[] sprintEdge = { TouchControlsView.isSprintOnEdge(this) };
        final boolean[] touchAndPad = { !TouchControlsView.isHideWithGamepad(this) };
        final float[] opacity = { TouchControlsView.getOpacity(this) };

        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(20), dp(10), dp(20), dp(8));

        Switch sShow = new Switch(this);
        sShow.setText(tr("Mostrar botones en pantalla", "Show on-screen buttons", "Tampilkan tombol layar"));
        sShow.setChecked(show[0]);
        sShow.setPadding(0, dp(8), 0, dp(8));
        sShow.setOnCheckedChangeListener((v, on) -> show[0] = on);
        panel.addView(sShow);

        Switch sSprint = new Switch(this);
        sSprint.setText(tr("Correr en el borde de la palanca\nDesliza fuera del borde para correr (RB). Apagado = usa RB.",
                "Sprint at stick edge\nPush past rim to sprint (RB). Off = use RB.",
                "Lari di tepi stik\nGeser melewati tepi stik untuk lari (RB). Mati = pakai RB."));
        sSprint.setChecked(sprintEdge[0]);
        sSprint.setPadding(0, dp(8), 0, dp(8));
        sSprint.setOnCheckedChangeListener((v, on) -> sprintEdge[0] = on);
        panel.addView(sSprint);

        Switch sBoth = new Switch(this);
        sBoth.setText(tr("Táctil + mando a la vez\nApagado = los botones se ocultan al usar mando.",
                "Touch + controller together\nOff = buttons hide while using controller.",
                "Sentuh + stik bersamaan\nMati = tombol hilang saat stik dipakai."));
        sBoth.setChecked(touchAndPad[0]);
        sBoth.setPadding(0, dp(8), 0, dp(8));
        sBoth.setOnCheckedChangeListener((v, on) -> touchAndPad[0] = on);
        panel.addView(sBoth);

        final String opPrefix = tr("Transparencia de los botones: ", "All buttons transparency: ", "Transparansi semua tombol: ");
        TextView opLabel = label(opPrefix + Math.round(opacity[0] * 100) + "%", 14, Color.WHITE, false);
        opLabel.setPadding(0, dp(10), 0, dp(4));
        panel.addView(opLabel);

        SeekBar bar = new SeekBar(this);
        bar.setMax(85);
        bar.setProgress(Math.max(0, Math.min(85, Math.round(opacity[0] * 100) - 15)));
        bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar s, int progress, boolean fromUser) {
                int pct = progress + 15;
                opacity[0] = pct / 100f;
                opLabel.setText(opPrefix + pct + "%");
            }
            @Override public void onStartTrackingTouch(SeekBar s) { }
            @Override public void onStopTrackingTouch(SeekBar s) { }
        });
        panel.addView(bar);

        ScrollView scroll = new ScrollView(this);
        scroll.addView(panel);
        new AlertDialog.Builder(this)
                .setTitle(tr("Controles", "Controls", "Kontrol"))
                .setView(scroll)
                .setPositiveButton(tr("Listo", "Done", "Selesai"), (d, w) -> {
                    TouchControlsView.setSettings(this, show[0], sprintEdge[0], !touchAndPad[0], opacity[0]);
                    refresh();
                })
                .setNeutralButton(tr("Restablecer", "Reset", "Reset"), (d, w) -> {
                    TouchControlsView.forget(this);
                    Toast.makeText(this, tr("Botones restablecidos", "Controls reset", "Tata letak kontrol direset"), Toast.LENGTH_SHORT).show();
                })
                .setNegativeButton(tr("Cancelar", "Cancel", "Batal"), null)
                .show();
    }

    // ---- Mods / Patch
    private void showMods(boolean asPatch) {
        List<GameFiles.Mod> mods = GameFiles.mods(this); Set<String> off = GameFiles.modsOff(this);
        String title = (asPatch ? "Patch · " : "Mods · ") + GameFiles.shortPath(GameFiles.modsFolder(this));
        AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle(title);
        if (mods.isEmpty()) b.setMessage(asPatch
                ? "Belum ada patch .cpk di folder ini. Buat satu folder per patch lalu salin file .cpk tanpa mengubah file asli game."
                : "No hay mods en esta carpeta. Crea dentro una carpeta por cada mod y copia ahí sus archivos .cpk.");
        else {
            String[] names = new String[mods.size()]; boolean[] on = new boolean[names.length];
            for (int i = 0; i < names.length; i++) { GameFiles.Mod m = mods.get(i);
                names[i] = m.name + "\n" + m.files + (m.files == 1 ? " archivo · " : " archivos · ") + (m.bytes >> 20) + " MB"; on[i] = !off.contains(m.name); }
            b.setMultiChoiceItems(names, on, (d, i, checked) -> GameFiles.setModOn(this, mods.get(i).name, checked));
        }
        b.setPositiveButton("Listo", null).setNeutralButton("Elegir otra carpeta", (d, w) -> new FolderPicker(this, false, GameFiles.modsFolder(this), f -> { GameFiles.setModsFolder(this, f); refresh(); showMods(asPatch); }).show());
        if (!GameFiles.modsAreDefault(this)) b.setNegativeButton("La del juego", (d, w) -> GameFiles.setModsFolder(this, null));
        b.setOnDismissListener(d -> refresh()).show();
    }

    // ---- Driver de la GPU
    private void showDrivers() {
        List<String> ids = new ArrayList<>(), names = new ArrayList<>(); List<GpuDrivers.Driver> imported = GpuDrivers.imported(this);
        ids.add(GpuDrivers.AUTO); names.add("Automático (recomendado)"); ids.add(GpuDrivers.SYSTEM); names.add("El del teléfono");
        if (GpuDrivers.bundledFits(this)) { ids.add(GpuDrivers.BUNDLED); names.add("Turnip (incluido)"); }
        for (GpuDrivers.Driver d : imported) { ids.add(d.id); names.add(d.name); }
        int checked = Math.max(0, ids.indexOf(GpuDrivers.selectedId(this)));
        AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle("Driver de la GPU").setSingleChoiceItems(names.toArray(new String[0]), checked, (d, i) -> {
                GpuDrivers.select(this, ids.get(i)); d.dismiss(); refresh(); }).setNegativeButton("Cerrar", null);
        // Los drivers sueltos son de Adreno: en una Mali o una Xclipse no hay cual importar.
        if (GpuDrivers.adreno()) b.setPositiveButton("Importar ZIP", (d, w) -> {
            try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK_DRIVER); }
            catch (android.content.ActivityNotFoundException e) { Toast.makeText(this, "Este teléfono no tiene selector de archivos.", Toast.LENGTH_LONG).show(); } });
        if (!imported.isEmpty()) b.setNeutralButton("Borrar uno", (d, w) -> {
            String[] n = new String[imported.size()]; for (int i = 0; i < n.length; i++) n[i] = imported.get(i).name;
            new AlertDialog.Builder(this).setTitle("Borrar un driver importado").setItems(n, (dd, i) -> {
                try { GpuDrivers.remove(this, imported.get(i)); } catch (java.io.IOException e) { Toast.makeText(this, "No se pudo borrar: " + e.getMessage(), Toast.LENGTH_LONG).show(); }
                refresh(); }).setNegativeButton("Cancelar", null).show(); });
        b.show();
    }
    private String probeSummary() {
        try {
            org.json.JSONObject j = new org.json.JSONObject(GameOptions.prefs(this).getString("gpu_report", "{}"));
            return j.optBoolean("loaded") && j.optInt("device") == 0 ? "✓  Vulkan " + j.optString("vulkan") : j.has("error") ? "✗  No funciona" : "Sin comprobar";
        } catch (org.json.JSONException e) { return "Sin comprobar"; }
    }
    private void probe(boolean show) {
        if (probing) return;
        probing = true; if (show) refresh();
        Runnable late = () -> finishProbe("{\"loaded\":false,\"error\":\"el driver se cerró o no respondió\"}", show);
        main.postDelayed(late, 9000);
        // El Parcel de otro proceso solo conoce la clase base.
        ResultReceiver mine = new ResultReceiver(main) { @Override protected void onReceiveResult(int code, Bundle b) { main.removeCallbacks(late); finishProbe(b.getString("json", ""), show); } };
        Parcel p = Parcel.obtain(); mine.writeToParcel(p, 0); p.setDataPosition(0); ResultReceiver reply = ResultReceiver.CREATOR.createFromParcel(p); p.recycle();
        try { startService(new Intent(this, GpuProbeService.class).putExtra(GpuProbeService.EXTRA_REPLY, reply)); }
        catch (RuntimeException e) { main.removeCallbacks(late); probing = false; }
    }
    private void finishProbe(String json, boolean show) {
        if (!probing) return;
        probing = false; GameOptions.prefs(this).edit().putString("gpu_report", json).commit(); GpuProfile.forget();
        if (isFinishing() || isDestroyed()) return;
        boolean ok = false; String text;
        try {
            org.json.JSONObject j = new org.json.JSONObject(json); ok = j.optBoolean("loaded") && j.optInt("device") == 0;
            text = ok ? j.optString("gpu") + "\nVulkan " + j.optString("vulkan") + "\n" + j.optString("driver").trim() + "\n\nEl driver funciona."
                    : "El driver «" + GpuDrivers.describe(this) + "» no funciona en este teléfono: " + j.optString("error", "no pudo crear el dispositivo") + ".";
            if (!(ok && j.optBoolean("descriptorIndexing")) && GpuDrivers.tryOther(this)) { probe(show); return; }   // el automatico prueba el otro
            if (ok && !j.optBoolean("descriptorIndexing")) {
                text += "\n\nPero le falta «descriptor indexing», que el juego necesita: con este driver no arranca." + (GpuDrivers.bundledFits(this) ? " Elige Turnip." : " Prueba a actualizar el teléfono.") + ""; show = true;
            }
        } catch (org.json.JSONException e) { text = "No se pudo leer el resultado."; }
        if (!ok && GpuDrivers.active(this) != null) {      // con el del telefono siempre se puede arrancar
            GpuDrivers.select(this, GpuDrivers.SYSTEM); text += "\n\nSe usará el driver del teléfono."; show = true;
        }
        ((TextView) findViewById(android.R.id.summary)).setText(GpuProfile.of(this).describe());
        refresh();
        if (show) new AlertDialog.Builder(this).setTitle("GPU").setMessage(text).setPositiveButton("Entendido", null).show();
    }
    private void choose(GameOptions.Option o) {
        int checked = 0; String current = GameOptions.get(this, o.key);
        for (int i = 0; i < o.values.length; i++) if (o.values[i].equals(current)) checked = i;
        new AlertDialog.Builder(this).setTitle(optionTitle(o)).setSingleChoiceItems(optionLabels(o), checked, (d, which) -> {
            GameOptions.set(this, o.key, o.values[which]); d.dismiss(); refresh(); }).setNegativeButton(tr("Cancelar", "Cancel", "Batal"), null).show();
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data); refresh();
        if (request != PICK_DRIVER || result != RESULT_OK || data == null || data.getData() == null) return;
        Uri zip = data.getData(); android.content.Context app = getApplicationContext();
        new Thread(() -> {
            String error = null; GpuDrivers.Driver d = null;
            try { d = GpuDrivers.importZip(app, zip); GpuDrivers.select(app, d.id); } catch (Exception e) { android.util.Log.e("PES18", "driver", e); error = e.getMessage() == null ? e.toString() : e.getMessage(); }
            String message = error == null ? "Driver instalado: " + d.name : "No se pudo importar: " + error; boolean ok = error == null;
            main.post(() -> { Toast.makeText(app, message, Toast.LENGTH_LONG).show(); if (!isFinishing() && !isDestroyed()) { refresh(); if (ok) probe(true); } });
        }, "driver").start();
    }
    @Override public void onRequestPermissionsResult(int request, String[] names, int[] results) { super.onRequestPermissionsResult(request, names, results); refresh(); }

    private void launch() {
        // A finished game's process keeps its memory: start from a clean one.
        java.util.List<ActivityManager.RunningAppProcessInfo> all = ((ActivityManager) getSystemService(ACTIVITY_SERVICE)).getRunningAppProcesses();
        if (all != null) for (ActivityManager.RunningAppProcessInfo p : all)
            if (p.uid == android.os.Process.myUid() && p.processName.equals(getPackageName() + ":game")) android.os.Process.killProcess(p.pid);
        startActivity(new Intent(this, GameActivity.class));
    }

    private LinearLayout column() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); return l; }
    private LinearLayout.LayoutParams params(int height, int top) { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, height); p.topMargin = dp(top); return p; }
    private View row(String title, String value, Runnable click) {
        LinearLayout r = new LinearLayout(this); r.setGravity(Gravity.CENTER_VERTICAL); r.setPadding(dp(12), dp(9), dp(12), dp(9));
        GradientDrawable bg = new GradientDrawable(); bg.setColor(0x1AFFFFFF); bg.setCornerRadius(dp(10)); r.setBackground(bg);
        r.setFocusable(true); r.setOnClickListener(v -> click.run());
        r.addView(label(title, 14, Color.WHITE, false), new LinearLayout.LayoutParams(0, -2, 1f));
        TextView t = label(value + "  ›", 13, 0xFFFF8A80, true); t.setGravity(Gravity.END); r.addView(t, new LinearLayout.LayoutParams(0, -2, 1.15f));
        r.setLayoutParams(params(-2, 5)); return r;
    }
    private LinearLayout card() {
        LinearLayout c = column(); c.setPadding(dp(16), dp(12), dp(16), dp(12));
        GradientDrawable bg = new GradientDrawable(); bg.setColor(0xCC0B0B10); bg.setCornerRadius(dp(16)); bg.setStroke(dp(1), 0x40FFFFFF); c.setBackground(bg); return c;
    }
    private Button button(String text, boolean primary) {
        Button b = new Button(this); b.setText(text); b.setAllCaps(false); b.setTextColor(Color.WHITE); b.setTextSize(primary ? 22 : 14); b.setTypeface(Typeface.DEFAULT_BOLD);
        if (primary) b.setLetterSpacing(.12f);
        GradientDrawable bg = primary ? new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, new int[] {0xFFFF4B3E, 0xFFB00012}) : new GradientDrawable();
        if (!primary) { bg.setColor(0x26FFFFFF); bg.setStroke(dp(1), 0x59FFFFFF); }
        bg.setCornerRadius(dp(14)); b.setBackground(bg); b.setStateListAnimator(null); return b;
    }
    private TextView label(String text, int sp, int color, boolean bold) { TextView t = new TextView(this); t.setText(text); t.setTextSize(sp); t.setTextColor(color); if (bold) t.setTypeface(Typeface.DEFAULT_BOLD); return t; }
    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
}
