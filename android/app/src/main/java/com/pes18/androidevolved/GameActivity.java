package com.pes18.androidevolved;

import android.app.AlertDialog;
import android.content.Context;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ClipDrawable;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.LayerDrawable;
import android.hardware.input.InputManager;
import android.os.*;
import android.system.ErrnoException;
import android.system.Os;
import android.util.Log;
import android.util.TypedValue;
import android.view.*;
import android.widget.*;
import java.io.File;
import java.io.FileReader;
import java.io.BufferedReader;
import java.util.*;
import org.libsdl.app.SDLActivity;

/** El juego: libmain.so dentro de la Activity de SDL, con los botones tactiles y el contador de FPS encima. */
public final class GameActivity extends SDLActivity implements TouchControlsView.Host, InputManager.InputDeviceListener {
    private static final String TAG = "PES18";
    private TouchControlsView controls; private LinearLayout toolbar; private LinearLayout colorPanel; private TextView fps; private InputManager inputManager;
    private SeekBar brightnessBar, contrastBar, saturationBar;
    private TextView brightnessVal, contrastVal, saturationVal;
    private boolean updatingColorBars = false;
    private final Handler main = new Handler(Looper.getMainLooper());
    private long drawnAt, drawnBefore;
    private int thermalAppliedFps = -1;
    private final Runnable fpsTick = new Runnable() { @Override public void run() {
        try {
            long now = SystemClock.elapsedRealtime(), drawn = NativeBridge.framesDrawn(); float speed = NativeBridge.speed();
            if (drawnAt > 0 && now > drawnAt) fps.setText(String.format(Locale.ROOT, speed < 95 ? "%.0f FPS · velocidad %.0f %%" : "%.0f FPS",
                    (drawn - drawnBefore) * 1000f / (now - drawnAt), speed));
            drawnAt = now; drawnBefore = drawn;
        } catch (UnsatisfiedLinkError ignored) { }
        main.postDelayed(this, 1000);
    } };
    private final Runnable thermalTick = new Runnable() { @Override public void run() {
        applyThermalLimit();
        main.postDelayed(this, 3000);
    } };

    @Override protected String[] getLibraries() { return new String[] {"SDL3", "main"}; }

    @Override protected void onCreate(Bundle state) {
        File root = GameFiles.appRoot(this);
        // La carpeta de pes18.toml, las caches y los registros (GetExecutableFolder en filesystem_posix.cpp). Va antes de
        // cargar libmain: sus constructores ya la leen.
        try { Os.setenv("REX_APP_FOLDER", root.getAbsolutePath(), true); Os.setenv("TMPDIR", getCacheDir().getAbsolutePath(), true); }
        catch (ErrnoException e) { Log.w(TAG, "REX_APP_FOLDER", e); }
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        seedPipelines(root);
        for (String e : testArguments()) if (e.startsWith("env:")) try { Os.setenv(e.substring(4, e.indexOf('=')), e.substring(e.indexOf('=') + 1), true); } catch (ErrnoException x) { Log.w(TAG, e, x); }
        super.onCreate(state);
        if (mBrokenLibraries) return;
        // Si se cierra antes de minuto y medio, el lanzador prueba con otro driver (GpuDrivers.tryOther).
        GpuDrivers.markStarting(this, true); main.postDelayed(() -> GpuDrivers.markStarting(this, false), 90000);
        useWholeScreen();
        useRenderHeight();
        ViewGroup content = findViewById(android.R.id.content);
        controls = new TouchControlsView(this); controls.setHost(this);
        content.addView(controls, new FrameLayout.LayoutParams(-1, -1));
        toolbar = buildToolbar(); toolbar.setVisibility(View.GONE);
        content.addView(toolbar, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        colorPanel = buildColorPanel(); colorPanel.setVisibility(View.GONE);
        int panelW = Math.min(dp(380), Math.round(getResources().getDisplayMetrics().widthPixels * 0.56f));
        FrameLayout.LayoutParams colorLp = new FrameLayout.LayoutParams(panelW, -2, Gravity.TOP | Gravity.END);
        colorLp.topMargin = dp(8); colorLp.rightMargin = dp(10);
        content.addView(colorPanel, colorLp);
        fps = new TextView(this); fps.setTextColor(0xFF7CFC8A); fps.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13); fps.setShadowLayer(4f, 0f, 1f, Color.BLACK);
        fps.setPadding(dp(6), dp(2), dp(6), dp(2));
        FrameLayout.LayoutParams at = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START); at.leftMargin = dp(36);
        content.addView(fps, at); showFps(GameOptions.get(this, GameOptions.SHOW_FPS).equals("true"));
        inputManager = (InputManager) getSystemService(Context.INPUT_SERVICE);
    }
    private void showFps(boolean on) { main.removeCallbacks(fpsTick); fps.setVisibility(on ? View.VISIBLE : View.GONE); if (on) main.postDelayed(fpsTick, 1500); }

    // SDL elige la orientacion segun la ventana; el juego es siempre horizontal.
    @Override public void setOrientationBis(int w, int h, boolean resizable, String hint) { setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE); }

    // La superficie tiene la altura a la que dibuja el juego y la amplia el controlador de pantalla, que no gasta GPU: a
    // 480p en una pantalla de 1080 son 5 ms menos por fotograma en una Adreno 610. Los botones son vistas aparte.
    private void useRenderHeight() {
        String r = GameOptions.resolution(this); final int height = Integer.parseInt(r.substring(0, r.length() - 1));
        mSurface.addOnLayoutChangeListener((v, l, t, rr, b, ol, ot, or, ob) -> {
            int w = rr - l, h = b - t; if (w <= 0 || h <= 0 || w == or - ol && h == ob - ot) return;
            if (height >= h) mSurface.getHolder().setSizeFromLayout();
            else mSurface.getHolder().setFixedSize((w * height / h + 1) & ~1, height);
        });
    }

    // Toda la pantalla, con el recorte de la camara, y el modo de refresco mas bajo que muestra todos los fotogramas.
    private void useWholeScreen() {
        WindowManager.LayoutParams attrs = getWindow().getAttributes();
        attrs.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        Display display = getWindowManager().getDefaultDisplay(); Display.Mode best = null;
        for (Display.Mode m : display.getSupportedModes()) {
            if (m.getPhysicalWidth() != display.getMode().getPhysicalWidth() || m.getRefreshRate() + .5f < 60) continue;
            if (best == null || m.getRefreshRate() < best.getRefreshRate()) best = m;
        }
        if (best != null) attrs.preferredDisplayModeId = best.getModeId();
        getWindow().setAttributes(attrs);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 24 && ((PowerManager) getSystemService(POWER_SERVICE)).isSustainedPerformanceModeSupported()
                && GameOptions.get(this, GameOptions.FPS).equals("30")) getWindow().setSustainedPerformanceMode(true);
    }

    @Override protected void onResume() {
        super.onResume();
        if (mBrokenLibraries || controls == null) return;
        inputManager.registerInputDeviceListener(this, null); refreshGamepads(); NativeBridge.setPaused(false);
        main.removeCallbacks(thermalTick);
        main.post(thermalTick);
    }
    @Override protected void onPause() {
        if (!mBrokenLibraries) NativeBridge.setPaused(true);
        main.removeCallbacks(thermalTick);
        if (inputManager != null) inputManager.unregisterInputDeviceListener(this);
        if (controls != null && controls.isEditing()) controls.setEditing(false);
        super.onPause();
    }
    @Override protected void onDestroy() {
        main.removeCallbacksAndMessages(null); boolean finishing = isFinishing();
        super.onDestroy();
        GpuDrivers.markStarting(this, false);
        // El codigo recompilado no se puede arrancar dos veces en el mismo proceso.
        if (finishing) android.os.Process.killProcess(android.os.Process.myPid());
    }

    // Los estados de dibujo que el juego usa, ya vistos en otras partidas: el driver compila sus shaders desde el primer
    // arranque, durante los logotipos y los menus, y no al salir al campo. El juego sigue ampliando la lista.
    private void seedPipelines(File root) {
        File list = new File(root, "pipeline_list.bin"); if (list.exists()) return;
        File part = new File(root, "pipeline_list.tmp");
        try (java.io.InputStream in = getAssets().open("pipeline_list.bin")) {
            java.nio.file.Files.copy(in, part.toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            if (!part.renameTo(list)) part.delete();
        } catch (java.io.IOException e) { Log.i(TAG, "Sin lista de shaders inicial: " + e.getMessage()); }
    }

    // Para las pruebas: adb shell am start ... --esa args "--clave=valor,env:VARIABLE=valor"
    private String[] testArguments() {
        String[] extra = BuildConfig.DEBUG ? getIntent().getStringArrayExtra("args") : null; return extra == null ? new String[0] : extra;
    }

    @Override protected String[] getArguments() {
        List<String> args = new ArrayList<>(); File root = GameFiles.appRoot(this), data = GameFiles.dataRoot(this);
        args.add("--game_data_root=" + (data == null ? GameFiles.gameFolder(this) : data).getAbsolutePath());
        args.add("--user_data_root=" + new File(root, "user").getAbsolutePath());
        args.add("--cache_root=" + new File(root, "cache").getAbsolutePath());
        args.add("--game_mods_folder=" + GameFiles.modsFolder(this).getAbsolutePath());
        args.add("--game_mods_off=" + String.join("|", GameFiles.modsOff(this)));
        GpuDrivers.arguments(this, args);
        GameOptions.arguments(this, args);
        for (String e : testArguments()) {
            if (e.startsWith("env:")) continue;
            String key = e.substring(0, e.indexOf('=') + 1);
            if (!key.isEmpty()) args.removeIf(a -> a.startsWith(key));
            args.add(e);
        }
        args.removeIf(a -> a.endsWith("="));   // con un valor vacio, el lector de argumentos se traga el siguiente
        return args.toArray(new String[0]);
    }

    // ---- Physical gamepads ---------------------------------------------------------------------------------

    private static boolean isGamepad(InputDevice device) {
        if (device == null || device.isVirtual()) {
            return false;
        }
        // Los lectores de huella de muchos Xiaomi (uinput-fpc, uinput-goodix) se anuncian como mandos.
        String name = device.getName().toLowerCase(Locale.ROOT);
        if (name.startsWith("uinput-") || name.contains("fingerprint") || name.contains("goodix") || name.contains("silead")) return false;
        boolean buttons = device.hasKeys(KeyEvent.KEYCODE_BUTTON_A)[0];
        if (!buttons && (device.getMotionRange(MotionEvent.AXIS_X) == null || device.getMotionRange(MotionEvent.AXIS_Y) == null)) return false;
        int sources = device.getSources();
        return (sources & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD ||
                (sources & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
    }

    private void refreshGamepads() {
        boolean any = false;
        for (int id : inputManager.getInputDeviceIds()) {
            any |= isGamepad(inputManager.getInputDevice(id));
        }
        if (any) {
            controls.onGamepadActive();
        } else {
            controls.onGamepadGone();
        }
    }

    @Override
    public void onInputDeviceAdded(int deviceId) {
        refreshGamepads();
    }

    @Override
    public void onInputDeviceRemoved(int deviceId) {
        refreshGamepads();
    }

    @Override
    public void onInputDeviceChanged(int deviceId) {
        refreshGamepads();
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (isGamepad(event.getDevice())) {
            controls.onGamepadActive();
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent event) {
        if (isGamepad(event.getDevice())) {
            controls.onGamepadActive();
        }
        return super.dispatchGenericMotionEvent(event);
    }

    // ---- El editor de los botones ----------------------------------------------------------------------------

    @Override public void onEditModeChanged(boolean editing) { toolbar.setVisibility(editing ? View.VISIBLE : View.GONE); }

    private LinearLayout buildToolbar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.VERTICAL);
        bar.setGravity(Gravity.CENTER_HORIZONTAL);
        bar.setPadding(dp(14), dp(8), dp(14), dp(10));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xE8121822);
        bg.setCornerRadius(dp(16));
        bg.setStroke(dp(1), 0x44FFFFFF);
        bar.setBackground(bg);

        TextView hint = new TextView(this);
        hint.setText("Atur kontrol · Seret untuk memindah · Cubit untuk ukuran");
        hint.setTextColor(0xCCFFFFFF);
        hint.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        hint.setGravity(Gravity.CENTER);
        bar.addView(hint);

        bar.addView(slider("Transparansi semua kontrol", 15, 100, Math.round(controls.opacity * 100), v -> {
            controls.opacity = v / 100f;
            controls.invalidate();
        }));
        bar.addView(toggle("Lari di tepi stik (lewat tepi = lari)", controls.sprintOnEdge, on -> controls.sprintOnEdge = on));

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.addView(toolButton("Ukuran −", v -> controls.resizeSelected(1f / 1.12f)));
        row.addView(toolButton("Ukuran +", v -> controls.resizeSelected(1.12f)));
        row.addView(toolButton("Tampil / mati", v -> controls.toggleSelectedVisible()));
        row.addView(toolButton("Pengaturan", v -> showSettings()));
        Button colorBtn = toolButton("Warna gambar", v -> openColorPanel());
        ((GradientDrawable) colorBtn.getBackground()).setColor(0xFFEC008C);
        colorBtn.setTextColor(Color.WHITE);
        row.addView(colorBtn);
        row.addView(toolButton("Reset", v -> confirmReset()));
        Button done = toolButton("Selesai", v -> controls.setEditing(false));
        ((GradientDrawable) done.getBackground()).setColor(0xFF2ECC71);
        done.setTextColor(0xFF0B1F12);
        row.addView(done);
        bar.addView(row);
        return bar;
    }

    private void openColorPanel() {
        if (controls != null && controls.isEditing()) controls.setEditing(false);
        syncColorPanelFromPrefs();
        colorPanel.setVisibility(View.VISIBLE);
        colorPanel.bringToFront();
    }

    private void closeColorPanel() {
        saveColorValues();
        colorPanel.setVisibility(View.GONE);
    }

    private void syncColorPanelFromPrefs() {
        int b = GameOptions.getInt(this, GameOptions.COLOR_BRIGHTNESS, GameOptions.DEF_BRIGHTNESS, -50, 50);
        int c = GameOptions.getInt(this, GameOptions.COLOR_CONTRAST, GameOptions.DEF_CONTRAST, 50, 200);
        int s = GameOptions.getInt(this, GameOptions.COLOR_SATURATION, GameOptions.DEF_SATURATION, 0, 200);
        updatingColorBars = true;
        brightnessBar.setProgress(b + 50);
        contrastBar.setProgress(c - 50);
        saturationBar.setProgress(s);
        brightnessVal.setText(formatBrightness(b));
        contrastVal.setText(c + "%");
        saturationVal.setText(s + "%");
        updatingColorBars = false;
    }

    private void applyColorOption(String cvar, int value) {
        try { NativeBridge.setOption(cvar, String.valueOf(value)); }
        catch (UnsatisfiedLinkError ignored) { }
    }

    private void saveColorValues() {
        if (brightnessBar == null || contrastBar == null || saturationBar == null) return;
        GameOptions.commitInt(this, GameOptions.COLOR_BRIGHTNESS, brightnessBar.getProgress() - 50);
        GameOptions.commitInt(this, GameOptions.COLOR_CONTRAST, contrastBar.getProgress() + 50);
        GameOptions.commitInt(this, GameOptions.COLOR_SATURATION, saturationBar.getProgress());
    }

    private String formatBrightness(int v) {
        return v > 0 ? "+" + v : String.valueOf(v);
    }

    private LinearLayout buildColorPanel() {
        final int magenta = 0xFFEC008C;
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(18), dp(14), dp(18), dp(16));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xE818161C);
        bg.setCornerRadius(dp(18));
        bg.setStroke(dp(2), magenta);
        card.setBackground(bg);
        card.setElevation(dp(8));
        card.setClickable(true);
        card.setFocusable(true);

        // Header: Warna gambar  [BAWAAN] [SELESAI]
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout.LayoutParams headerLp = new LinearLayout.LayoutParams(-1, -2);
        headerLp.bottomMargin = dp(12);
        header.setLayoutParams(headerLp);

        TextView title = new TextView(this);
        title.setText("Warna gambar");
        title.setTextColor(Color.WHITE);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setLayoutParams(new LinearLayout.LayoutParams(0, -2, 1f));
        header.addView(title);

        Button resetBtn = pillButton("BAWAAN", 0xFF3A3940, Color.WHITE, v -> {
            updatingColorBars = true;
            brightnessBar.setProgress(GameOptions.DEF_BRIGHTNESS + 50);
            contrastBar.setProgress(GameOptions.DEF_CONTRAST - 50);
            saturationBar.setProgress(GameOptions.DEF_SATURATION);
            brightnessVal.setText(formatBrightness(GameOptions.DEF_BRIGHTNESS));
            contrastVal.setText(GameOptions.DEF_CONTRAST + "%");
            saturationVal.setText(GameOptions.DEF_SATURATION + "%");
            updatingColorBars = false;
            applyColorOption("pes18_brightness", GameOptions.DEF_BRIGHTNESS);
            applyColorOption("pes18_contrast", GameOptions.DEF_CONTRAST);
            applyColorOption("pes18_saturation", GameOptions.DEF_SATURATION);
            saveColorValues();
        });
        LinearLayout.LayoutParams resetLp = new LinearLayout.LayoutParams(-2, dp(34));
        resetLp.rightMargin = dp(8);
        resetBtn.setLayoutParams(resetLp);
        header.addView(resetBtn);

        Button doneBtn = pillButton("SELESAI", magenta, Color.WHITE, v -> closeColorPanel());
        doneBtn.setLayoutParams(new LinearLayout.LayoutParams(-2, dp(34)));
        header.addView(doneBtn);
        card.addView(header);

        // Kecerahan (-50..+50)
        int initB = GameOptions.getInt(this, GameOptions.COLOR_BRIGHTNESS, GameOptions.DEF_BRIGHTNESS, -50, 50);
        brightnessVal = new TextView(this);
        brightnessBar = makeMagentaSeekBar(100, initB + 50);
        card.addView(colorSliderRow("Kecerahan", brightnessBar, brightnessVal, formatBrightness(initB)));
        brightnessBar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar s, int progress, boolean fromUser) {
                int val = progress - 50;
                brightnessVal.setText(formatBrightness(val));
                if (!updatingColorBars) applyColorOption("pes18_brightness", val);
            }
            @Override public void onStartTrackingTouch(SeekBar s) { }
            @Override public void onStopTrackingTouch(SeekBar s) {
                GameOptions.commitInt(GameActivity.this, GameOptions.COLOR_BRIGHTNESS, s.getProgress() - 50);
            }
        });

        // Kontras (50..200%)
        int initC = GameOptions.getInt(this, GameOptions.COLOR_CONTRAST, GameOptions.DEF_CONTRAST, 50, 200);
        contrastVal = new TextView(this);
        contrastBar = makeMagentaSeekBar(150, initC - 50);
        card.addView(colorSliderRow("Kontras", contrastBar, contrastVal, initC + "%"));
        contrastBar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar s, int progress, boolean fromUser) {
                int val = progress + 50;
                contrastVal.setText(val + "%");
                if (!updatingColorBars) applyColorOption("pes18_contrast", val);
            }
            @Override public void onStartTrackingTouch(SeekBar s) { }
            @Override public void onStopTrackingTouch(SeekBar s) {
                GameOptions.commitInt(GameActivity.this, GameOptions.COLOR_CONTRAST, s.getProgress() + 50);
            }
        });

        // Saturasi (0..200%)
        int initS = GameOptions.getInt(this, GameOptions.COLOR_SATURATION, GameOptions.DEF_SATURATION, 0, 200);
        saturationVal = new TextView(this);
        saturationBar = makeMagentaSeekBar(200, initS);
        LinearLayout satRow = colorSliderRow("Saturasi", saturationBar, saturationVal, initS + "%");
        ((LinearLayout.LayoutParams) satRow.getLayoutParams()).bottomMargin = 0;
        card.addView(satRow);
        saturationBar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar s, int progress, boolean fromUser) {
                saturationVal.setText(progress + "%");
                if (!updatingColorBars) applyColorOption("pes18_saturation", progress);
            }
            @Override public void onStartTrackingTouch(SeekBar s) { }
            @Override public void onStopTrackingTouch(SeekBar s) {
                GameOptions.commitInt(GameActivity.this, GameOptions.COLOR_SATURATION, s.getProgress());
            }
        });

        return card;
    }

    private Button pillButton(String label, int bgColor, int textColor, View.OnClickListener onClick) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextColor(textColor);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setMinWidth(0);
        b.setMinimumWidth(0);
        b.setMinHeight(0);
        b.setMinimumHeight(0);
        b.setPadding(dp(14), 0, dp(14), 0);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(bgColor);
        bg.setCornerRadius(dp(999));
        b.setBackground(bg);
        b.setOnClickListener(onClick);
        return b;
    }

    private LinearLayout colorSliderRow(String label, SeekBar bar, TextView valueView, String initialText) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout.LayoutParams rowLp = new LinearLayout.LayoutParams(-1, -2);
        rowLp.bottomMargin = dp(10);
        row.setLayoutParams(rowLp);

        TextView name = new TextView(this);
        name.setText(label);
        name.setTextColor(Color.WHITE);
        name.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        LinearLayout.LayoutParams nameLp = new LinearLayout.LayoutParams(dp(84), -2);
        name.setLayoutParams(nameLp);
        row.addView(name);

        LinearLayout.LayoutParams barLp = new LinearLayout.LayoutParams(0, dp(34), 1f);
        barLp.leftMargin = dp(4);
        barLp.rightMargin = dp(6);
        bar.setLayoutParams(barLp);
        row.addView(bar);

        valueView.setText(initialText);
        valueView.setTextColor(0xFFEC008C);
        valueView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        valueView.setTypeface(Typeface.DEFAULT_BOLD);
        valueView.setGravity(Gravity.END);
        valueView.setLayoutParams(new LinearLayout.LayoutParams(dp(50), -2));
        row.addView(valueView);
        return row;
    }

    private SeekBar makeMagentaSeekBar(int max, int progress) {
        SeekBar bar = new SeekBar(this);
        bar.setMax(max);
        bar.setProgress(progress);
        bar.setSplitTrack(false);
        bar.setPadding(dp(6), dp(6), dp(6), dp(6));

        GradientDrawable trackBg = new GradientDrawable();
        trackBg.setColor(0xFF3A3540);
        trackBg.setCornerRadius(dp(6));
        trackBg.setSize(-1, dp(14));

        GradientDrawable trackFill = new GradientDrawable();
        trackFill.setColor(0xFFEC008C);
        trackFill.setCornerRadius(dp(6));
        trackFill.setSize(-1, dp(14));
        ClipDrawable fillClip = new ClipDrawable(trackFill, Gravity.START, ClipDrawable.HORIZONTAL);

        LayerDrawable layers = new LayerDrawable(new Drawable[] {trackBg, fillClip});
        layers.setId(0, android.R.id.background);
        layers.setId(1, android.R.id.progress);
        layers.setLayerGravity(0, Gravity.CENTER_VERTICAL | Gravity.FILL_HORIZONTAL);
        layers.setLayerHeight(0, dp(14));
        layers.setLayerGravity(1, Gravity.CENTER_VERTICAL | Gravity.FILL_HORIZONTAL);
        layers.setLayerHeight(1, dp(14));
        bar.setProgressDrawable(layers);

        GradientDrawable thumb = new GradientDrawable();
        thumb.setColor(Color.WHITE);
        thumb.setCornerRadius(dp(5));
        thumb.setSize(dp(12), dp(26));
        thumb.setStroke(dp(1), 0x33000000);
        bar.setThumb(thumb);
        bar.setThumbOffset(dp(6));
        return bar;
    }

    private Button toolButton(String label, View.OnClickListener onClick) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextColor(Color.WHITE);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        b.setMinHeight(0);
        b.setMinimumHeight(0);
        b.setPadding(dp(12), dp(6), dp(12), dp(6));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xFF2A3440);
        bg.setCornerRadius(dp(10));
        b.setBackground(bg);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.setMargins(dp(4), dp(6), dp(4), 0);
        b.setLayoutParams(lp);
        b.setOnClickListener(onClick);
        return b;
    }

    private void confirmReset() {
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("Reset kontrol")
                .setMessage("Kembalikan posisi dan ukuran awal semua tombol kontrol?")
                .setPositiveButton("Reset", (d, w) -> controls.resetLayout())
                .setNegativeButton("Batal", null)
                .show();
    }

    private void showSettings() {
        LinearLayout panel = new LinearLayout(this); panel.setOrientation(LinearLayout.VERTICAL); panel.setPadding(dp(20), dp(8), dp(20), dp(8));
        panel.addView(toggle("Layar penuh", GameOptions.get(this, GameOptions.ASPECT).equals("stretch"), on -> {
            GameOptions.set(this, GameOptions.ASPECT, on ? "stretch" : "fit"); NativeBridge.setOption("pes18_present_stretch", on ? "true" : "false"); }));
        panel.addView(toggle("Penghitung FPS", GameOptions.get(this, GameOptions.SHOW_FPS).equals("true"), on -> {
            GameOptions.set(this, GameOptions.SHOW_FPS, on ? "true" : "false"); showFps(on); }));
        panel.addView(choiceGroup("Batas frame rate", new String[] {"30", "60", "120"}, GameOptions.get(this, GameOptions.FPS), value -> {
            GameOptions.set(this, GameOptions.FPS, value);
            NativeBridge.setFrameCap(Integer.parseInt(value));
        }));
        panel.addView(choiceGroup("Batas suhu", new String[] {"0", "42", "40", "38"},
                GameOptions.prefs(this).getString(GameOptions.THERMAL_LIMIT, "0"), value -> {
            GameOptions.prefs(this).edit().putString(GameOptions.THERMAL_LIMIT, value).commit();
            thermalAppliedFps = -1;
            applyThermalLimit();
        }));
        panel.addView(choiceGroup("Bayangan", new String[] {"full", "reduced", "off"},
                GameOptions.get(this, GameOptions.SHADOWS), value -> {
            GameOptions.set(this, GameOptions.SHADOWS, value);
            NativeBridge.setOption("disable_shadows", value.equals("off") ? "true" : "false");
            NativeBridge.setOption("disable_cao", value.equals("full") ? "false" : "true");
        }));
        panel.addView(choiceGroup("Penonton stadion", new String[] {"full", "reduced", "off"},
                GameOptions.get(this, GameOptions.STADIUM), value -> {
            GameOptions.set(this, GameOptions.STADIUM, value);
            NativeBridge.setOption("pes18_crowd_merge", value.equals("full") ? "true" : "false");
            NativeBridge.setOption("pes18_crowd_keep_depth", value.equals("off") ? "false" : "true");
            NativeBridge.setOption("pes18_host_mips_skip", value.equals("full") ? "0" : value.equals("reduced") ? "1" : "31");
        }));
        panel.addView(choiceGroup("Gaya kamera", new String[] {"Original", "Broadcast", "FC26-style"},
                GameOptions.get(this, GameOptions.CAMERA), value -> {
            GameOptions.set(this, GameOptions.CAMERA, value);
            NativeBridge.setOption("pes18_camera_preset", value);
        }));
        panel.addView(choiceGroup("Profil warna", new String[] {"Original", "Modern", "Vibrant"},
                GameOptions.get(this, GameOptions.COLOR_PROFILE), value -> {
            GameOptions.set(this, GameOptions.COLOR_PROFILE, value);
            NativeBridge.setOption("banjo_renut_game_gamma", value.equals("Original") ? "false" : "true");
            NativeBridge.setOption("ssasr_brightness", value.equals("Original") ? "0" : value.equals("Modern") ? "1" : "2");
        }));
        final AlertDialog[] holder = new AlertDialog[1];
        Button colorGradeBtn = pillButton("Atur warna gambar (Kecerahan / Kontras / Saturasi)", 0xFFEC008C, Color.WHITE, v -> {
            if (holder[0] != null) holder[0].dismiss();
            openColorPanel();
        });
        LinearLayout.LayoutParams cgLp = new LinearLayout.LayoutParams(-1, dp(42));
        cgLp.topMargin = dp(8);
        cgLp.bottomMargin = dp(4);
        colorGradeBtn.setLayoutParams(cgLp);
        panel.addView(colorGradeBtn);
        panel.addView(toggle("Tampilkan tombol layar", controls.showControls, on -> { controls.showControls = on; controls.invalidate(); }));
        panel.addView(toggle("Lari di tepi stik", controls.sprintOnEdge, on -> controls.sprintOnEdge = on));
        panel.addView(toggle("Sentuh + stik bersamaan", !controls.hideWithGamepad, on -> controls.hideWithGamepad = !on));
        panel.addView(toggle("Stik muncul di sentuhan", controls.floating, on -> controls.floating = on));
        panel.addView(toggle("Getar saat tekan", controls.haptics, on -> controls.haptics = on));
        panel.addView(slider("Transparansi semua tombol", 15, 100, Math.round(controls.opacity * 100), v -> { controls.opacity = v / 100f; controls.invalidate(); }));
        ScrollView scroll = new ScrollView(this); scroll.addView(panel);
        holder[0] = new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert).setTitle("Pengaturan").setView(scroll)
                .setPositiveButton("Tutup", null).setNeutralButton("Keluar", (d, w) -> finish())
                .setOnDismissListener(d -> controls.save()).show();
    }

    private interface OnToggle {
        void set(boolean on);
    }

    private interface OnValue {
        void set(int value);
    }

    private void applyThermalLimit() {
        int limit;
        try {
            limit = Integer.parseInt(GameOptions.prefs(this).getString(GameOptions.THERMAL_LIMIT, "0"));
        } catch (NumberFormatException e) {
            limit = 0;
        }
        int target;
        if (limit > 0) {
            int temp = readCpuTemperature();
            target = temp >= limit ? 30 : Integer.parseInt(GameOptions.get(this, GameOptions.FPS));
        } else {
            target = Integer.parseInt(GameOptions.get(this, GameOptions.FPS));
        }
        if (thermalAppliedFps != target) {
            thermalAppliedFps = target;
            NativeBridge.setFrameCap(target);
        }
    }

    private int readCpuTemperature() {
        File root = new File("/sys/class/thermal");
        File[] zones = root.listFiles((dir, name) -> name.startsWith("thermal_zone"));
        if (zones == null) return 0;
        int hottest = 0;
        for (File zone : zones) {
            File temp = new File(zone, "temp");
            if (!temp.isFile()) continue;
            try (BufferedReader reader = new BufferedReader(new FileReader(temp))) {
                String line = reader.readLine();
                if (line == null) continue;
                int milli = Integer.parseInt(line.trim());
                hottest = Math.max(hottest, milli >= 1000 ? milli / 1000 : milli);
            } catch (Exception ignored) {
            }
        }
        return hottest;
    }

    private View choiceGroup(String label, String[] values, String selected, java.util.function.Consumer<String> onChoose) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(0, dp(8), 0, dp(8));
        TextView title = new TextView(this);
        title.setText(label);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        box.addView(title);
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        for (String value : values) {
            Button b = new Button(this);
            b.setText("0".equals(value) ? "Tanpa batas"
                    : ("30".equals(value) || "60".equals(value) || "120".equals(value)) ? value + " FPS"
                    : "full".equals(value) ? "Penuh"
                    : "reduced".equals(value) ? "Dikurangi"
                    : "off".equals(value) ? "Mati"
                    : "Original".equals(value) ? "PES asli"
                    : "Broadcast".equals(value) ? "Broadcast"
                    : "FC26-style".equals(value) ? "FC26-style"
                    : "Modern".equals(value) ? "Modern"
                    : "Vibrant".equals(value) ? "Vibrant"
                    : value + "°C");
            b.setAllCaps(false);
            b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
            b.setLayoutParams(new LinearLayout.LayoutParams(0, dp(44), 1f));
            boolean active = value.equals(selected);
            GradientDrawable bg = new GradientDrawable();
            bg.setColor(active ? 0xFFE93A87 : 0xFF263044);
            bg.setCornerRadius(dp(12));
            b.setBackground(bg);
            b.setTextColor(active ? Color.WHITE : 0xFFB9C0D0);
            b.setOnClickListener(v -> onChoose.accept(value));
            row.addView(b);
        }
        box.addView(row);
        return box;
    }

    private View toggle(String label, boolean value, OnToggle onToggle) {
        Switch s = new Switch(this);
        s.setText(label);
        s.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        s.setChecked(value);
        s.setPadding(0, dp(8), 0, dp(8));
        s.setOnCheckedChangeListener((v, on) -> onToggle.set(on));
        return s;
    }

    private View slider(String label, int min, int max, int value, OnValue onValue) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(0, dp(8), 0, dp(4));
        TextView title = new TextView(this);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        box.addView(title);
        SeekBar bar = new SeekBar(this);
        bar.setMax(max - min);
        bar.setProgress(Math.max(0, Math.min(max - min, value - min)));
        title.setText(label + ": " + value + " %");
        bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override
            public void onProgressChanged(SeekBar s, int progress, boolean fromUser) {
                title.setText(label + ": " + (progress + min) + " %");
                onValue.set(progress + min);
            }

            @Override
            public void onStartTrackingTouch(SeekBar s) {
            }

            @Override
            public void onStopTrackingTouch(SeekBar s) {
            }
        });
        box.addView(bar);
        return box;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
