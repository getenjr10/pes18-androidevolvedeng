package com.pes18.androidevolved;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Canvas;
import android.graphics.DashPathEffect;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * The on-screen gamepad, from the nfsmw-android port: a full Xbox 360 pad laid out for football
 * that the player can rearrange.
 *
 * Positions are stored as fractions of the view (centre x of the width, centre y of the height) and sizes as a
 * fraction of the height, so a layout keeps its shape on any screen. The state goes to the SDK's touch pad
 * (rex_sdl_set_touch_gamepad_state) only when it changes, and the view redraws only then.
 */
public final class TouchControlsView extends View {
    // XInput button bits (X_INPUT_GAMEPAD_*).
    static final int DPAD_UP = 0x0001, DPAD_DOWN = 0x0002, DPAD_LEFT = 0x0004, DPAD_RIGHT = 0x0008;
    static final int START = 0x0010, BACK = 0x0020, LTHUMB = 0x0040, RTHUMB = 0x0080;
    static final int LB = 0x0100, RB = 0x0200, A = 0x1000, B = 0x2000, X = 0x4000, Y = 0x8000;

    private static final int BUTTON = 0, STICK = 1, DPAD = 2, TRIGGER = 3, MENU = 4;
    private static final int TRIGGER_NONE = 0, TRIGGER_LEFT = 1, TRIGGER_RIGHT = 2;
    private static final String PREFS = "pes18_controls";

    /** One control of the pad. */
    static final class Control {
        final String id;
        final int type;
        final String label;
        final String hint;
        final int mask;
        final int trigger;
        final int color;
        final float defX, defY, defSize;
        final boolean defVisible;
        float x, y, size;
        boolean visible;

        // Play state.
        boolean pressed;
        int dpad;                  // D-pad bits pressed
        int pointer = -1;          // stick: the finger that holds it
        float originX, originY;    // stick: where that finger went down
        float knobX, knobY;        // stick: -1..1

        Control(String id, int type, String label, String hint, int mask, int trigger, int color,
                float x, float y, float size, boolean visible) {
            this.id = id;
            this.type = type;
            this.label = label;
            this.hint = hint;
            this.mask = mask;
            this.trigger = trigger;
            this.color = color;
            this.defX = x;
            this.defY = y;
            this.defSize = size;
            this.defVisible = visible;
            reset();
        }

        void reset() {
            x = defX;
            y = defY;
            size = defSize;
            visible = defVisible;
        }
    }

    /** What the activity shows around the pad: the editor toolbar and the settings dialog. */
    interface Host {
        void onEditModeChanged(boolean editing);
    }

    private final List<Control> controls = new ArrayList<>();
    private final Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint stroke = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint text = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint dashed = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF rect = new RectF();
    private final SharedPreferences prefs;
    private Host host;

    // Settings.
    boolean showControls = true;
    boolean sprintOnEdge = true;
    float opacity = 0.52f;
    boolean haptics = true;
    boolean floating = true;        // la palanca aparece donde cae el pulgar
    boolean hideWithGamepad = true;

    // State.
    private boolean editing;
    private boolean hiddenByGamepad;
    private boolean edgeSprintActive;
    private Control selected;
    private float dragDX, dragDY;
    private float pinchStart, sizeAtPinch;
    private int lastButtons = -1, lastLX, lastLY, lastRX, lastRY, lastLT = -1, lastRT = -1;

    private String uiLang;
    private String edgeSprintLabel = "LARI";
    private String hiddenLabel = "MATI";

    public TouchControlsView(Context context) {
        super(context);
        prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        uiLang = resolveUiLang(context);
        edgeSprintLabel = tr("CORRER", "SPRINT", "LARI");
        hiddenLabel = tr("OCULTO", "HIDDEN", "MATI");
        setClickable(true);
        setHapticFeedbackEnabled(true);
        text.setTypeface(Typeface.create("sans-serif-medium", Typeface.BOLD));
        text.setTextAlign(Paint.Align.CENTER);
        stroke.setStyle(Paint.Style.STROKE);
        dashed.setStyle(Paint.Style.STROKE);
        dashed.setPathEffect(new DashPathEffect(new float[] {14f, 10f}, 0f));
        createControls();
        load();
    }

    private static String resolveUiLang(Context context) {
        String saved = GameOptions.prefs(context).getString("ui_lang", "");
        if ("es".equals(saved) || "en".equals(saved) || "id".equals(saved)) {
            return saved;
        }
        String sys = java.util.Locale.getDefault().getLanguage();
        if ("es".equals(sys)) return "es";
        if ("in".equals(sys) || "id".equals(sys)) return "id";
        return "id";
    }

    private String tr(String es, String en, String id) {
        if ("es".equals(uiLang)) return es;
        if ("en".equals(uiLang)) return en;
        return id;
    }

    void setHost(Host host) {
        this.host = host;
    }

    // ---- Layout ------------------------------------------------------------------------------------------

    private void createControls() {
        final int grey = 0xFF2A3440;
        // Colors and hints matched to the Complete Controls Guide (PES 2018) across ID / EN / ES.
        add(new Control("ls", STICK, "", tr("MOVER", "MOVE", "GERAK"), 0, TRIGGER_NONE, grey, .15f, .68f, .42f, true));
        add(new Control("dpad", DPAD, "", "", 0, TRIGGER_NONE, grey, .315f, .85f, .22f, true));
        add(new Control("a", BUTTON, "A", tr("PASE / PRESIÓN", "PASS / PRESS", "UMPAN / TEKAN"), A, TRIGGER_NONE, 0xFF10F0A0, .855f, .84f, .19f, true));
        add(new Control("b", BUTTON, "B", tr("CENTRO / ENTRADA", "CROSS / SLIDE", "SILANG / TEKEL"), B, TRIGGER_NONE, 0xFFFF4D6D, .935f, .67f, .19f, true));
        add(new Control("x", BUTTON, "X", tr("TIRO / DESPEJE", "SHOOT / CLEAR", "TEMBAK / SAPU"), X, TRIGGER_NONE, 0xFF38BDF8, .775f, .67f, .19f, true));
        add(new Control("y", BUTTON, "Y", tr("HUECO", "THROUGH", "TEROBOSAN"), Y, TRIGGER_NONE, 0xFFFACC15, .855f, .50f, .19f, true));
        add(new Control("onetwo", BUTTON, "1-2", "LB+A", LB | A, TRIGGER_NONE, 0xFF10F0A0, .94f, .39f, .13f, true));
        add(new Control("rb", BUTTON, "RB", tr("CORRER", "SPRINT", "LARI"), RB, TRIGGER_NONE, 0xFFF43F5E, .70f, .87f, .18f, true));
        add(new Control("rt", TRIGGER, "RT", tr("REGATE", "FINESSE", "DRIBBLE"), 0, TRIGGER_RIGHT, 0xFF22D3EE, .93f, .23f, .14f, true));
        add(new Control("lb", BUTTON, "LB", tr("CAMBIAR", "SWITCH", "GANTI"), LB, TRIGGER_NONE, 0xFF3B82F6, .07f, .26f, .15f, true));
        add(new Control("lt", TRIGGER, "LT", tr("MANUAL", "MANUAL", "MANUAL"), 0, TRIGGER_LEFT, 0xFF60A5FA, .17f, .26f, .15f, true));
        add(new Control("back", BUTTON, "BACK", "", BACK, TRIGGER_NONE, grey, .40f, .08f, .10f, true));
        add(new Control("menu", MENU, "⚙", "", 0, TRIGGER_NONE, grey, .50f, .08f, .09f, true));
        add(new Control("start", BUTTON, "START", "", START, TRIGGER_NONE, grey, .60f, .08f, .10f, true));
        // Hidden initially: right stick (skills) and stick clicks.
        add(new Control("rs", STICK, "", tr("REGATE", "SKILL", "SKILL"), 0, TRIGGER_NONE, grey, .57f, .74f, .28f, false));
        add(new Control("l3", BUTTON, "L3", "", LTHUMB, TRIGGER_NONE, grey, .27f, .26f, .11f, false));
        add(new Control("r3", BUTTON, "R3", tr("FILIGRANAS", "SKILL", "SKILL"), RTHUMB, TRIGGER_NONE, 0xFFA78BFA, .83f, .26f, .11f, false));
    }

    private void add(Control c) {
        controls.add(c);
    }

    private void load() {
        showControls = prefs.getBoolean("show_controls", showControls);
        sprintOnEdge = prefs.getBoolean("sprint_on_edge", sprintOnEdge);
        opacity = clamp(prefs.getFloat("opacity", opacity), .15f, 1f);
        haptics = prefs.getBoolean("haptics", haptics);
        floating = prefs.getBoolean("floating", floating);
        hideWithGamepad = prefs.getBoolean("hide_with_gamepad", hideWithGamepad);
        String json = prefs.getString("layout", null);
        if (json == null) {
            return;
        }
        try {
            JSONObject all = new JSONObject(json);
            for (Control c : controls) {
                JSONObject o = all.optJSONObject(c.id);
                if (o != null) {
                    c.x = clamp((float) o.optDouble("x", c.defX), 0f, 1f);
                    c.y = clamp((float) o.optDouble("y", c.defY), 0f, 1f);
                    c.size = clamp((float) o.optDouble("s", c.defSize), .06f, .8f);
                    c.visible = o.optBoolean("v", c.defVisible);
                }
            }
        } catch (JSONException ignored) {
            // A damaged layout: keep the defaults.
        }
    }

    void save() {
        JSONObject all = new JSONObject();
        try {
            for (Control c : controls) {
                JSONObject o = new JSONObject();
                o.put("x", c.x).put("y", c.y).put("s", c.size).put("v", c.visible);
                all.put(c.id, o);
            }
        } catch (JSONException ignored) {
            return;
        }
        prefs.edit()
                .putString("layout", all.toString())
                .putBoolean("show_controls", showControls)
                .putBoolean("sprint_on_edge", sprintOnEdge)
                .putFloat("opacity", opacity)
                .putBoolean("haptics", haptics)
                .putBoolean("floating", floating)
                .putBoolean("hide_with_gamepad", hideWithGamepad)
                .apply();
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static boolean isShowControls(Context c) {
        return prefs(c).getBoolean("show_controls", true);
    }

    static boolean isSprintOnEdge(Context c) {
        return prefs(c).getBoolean("sprint_on_edge", true);
    }

    static boolean isHideWithGamepad(Context c) {
        return prefs(c).getBoolean("hide_with_gamepad", true);
    }

    static float getOpacity(Context c) {
        return clamp(prefs(c).getFloat("opacity", 0.52f), .15f, 1f);
    }

    static void setSettings(Context c, boolean showControls, boolean sprintOnEdge, boolean hideWithGamepad, float opacity) {
        prefs(c).edit()
                .putBoolean("show_controls", showControls)
                .putBoolean("sprint_on_edge", sprintOnEdge)
                .putBoolean("hide_with_gamepad", hideWithGamepad)
                .putFloat("opacity", clamp(opacity, .15f, 1f))
                .apply();
    }

    /** Desde el lanzador: los botones vuelven a su sitio la proxima vez. */
    static void forget(Context c) {
        prefs(c).edit().remove("layout").commit();
    }

    void resetLayout() {
        for (Control c : controls) {
            c.reset();
        }
        selected = null;
        invalidate();
    }

    // ---- Editor ------------------------------------------------------------------------------------------

    boolean isEditing() {
        return editing;
    }

    void setEditing(boolean on) {
        if (editing == on) {
            return;
        }
        editing = on;
        selected = null;
        releaseAll();
        if (!on) {
            save();
        }
        if (host != null) {
            host.onEditModeChanged(on);
        }
        invalidate();
    }

    /** The control the editor toolbar acts on, or null. */
    Control selected() {
        return selected;
    }

    void resizeSelected(float factor) {
        if (selected != null) {
            selected.size = clamp(selected.size * factor, .06f, .8f);
            invalidate();
        }
    }

    void toggleSelectedVisible() {
        if (selected != null && selected.type != MENU) {
            selected.visible = !selected.visible;
            invalidate();
        }
    }

    // ---- Gamepad -----------------------------------------------------------------------------

    /** A physical gamepad was used or connected: the touch pad gets out of the way. */
    void onGamepadActive() {
        if (hideWithGamepad && !hiddenByGamepad && !editing) {
            hiddenByGamepad = true;
            releaseAll();
            invalidate();
        }
    }

    /** The last physical gamepad went away. */
    void onGamepadGone() {
        if (hiddenByGamepad) {
            hiddenByGamepad = false;
            invalidate();
        }
    }

    // ---- Input -------------------------------------------------------------------------------------------

    @Override
    public boolean onTouchEvent(MotionEvent event) {
        if (editing) {
            return editTouch(event);
        }
        if (!showControls) {
            return false;
        }
        if (hiddenByGamepad) {
            // A touch brings the pad back.
            if (event.getActionMasked() == MotionEvent.ACTION_DOWN) {
                hiddenByGamepad = false;
                invalidate();
            }
            return true;
        }
        final int action = event.getActionMasked();
        if (action == MotionEvent.ACTION_CANCEL) {
            releaseAll();
            return true;
        }
        final int liftedIndex = (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_POINTER_UP)
                ? event.getActionIndex() : -1;
        final int buttonsBefore = buttonState();
        boolean nextEdgeSprint = false;

        // Sticks hold on to the finger that grabbed them.
        for (Control c : controls) {
            if (c.type != STICK || c.pointer < 0) {
                continue;
            }
            int index = event.findPointerIndex(c.pointer);
            if (index < 0 || index == liftedIndex) {
                c.pointer = -1;
                c.knobX = c.knobY = 0f;
                continue;
            }
            float radius = radius(c);
            float rawDx = (event.getX(index) - c.originX) / radius;
            float rawDy = (event.getY(index) - c.originY) / radius;
            float rawLen = (float) Math.hypot(rawDx, rawDy);
            c.knobX = rawLen > 1f ? rawDx / rawLen : rawDx;
            c.knobY = rawLen > 1f ? rawDy / rawLen : rawDy;
            if (c.id.equals("ls") && sprintOnEdge && rawLen >= 1.05f) {
                nextEdgeSprint = true;
            }
        }
        edgeSprintActive = nextEdgeSprint;
        // A new finger on a stick grabs it; the stick centres itself under the finger.
        if (action == MotionEvent.ACTION_DOWN || action == MotionEvent.ACTION_POINTER_DOWN) {
            int index = event.getActionIndex();
            float px = event.getX(index), py = event.getY(index);
            Control stick = hitAny(px, py);
            if (stick == null && floating && px < getWidth() * .38f && py > getHeight() * .35f) {
                stick = controls.get(0);
                if (!stick.visible) stick = null;
            }
            if (stick != null && stick.type == STICK && stick.pointer < 0) {
                stick.pointer = event.getPointerId(index);
                stick.originX = px;
                stick.originY = py;
                stick.knobX = stick.knobY = 0f;
            }
        }
        // Buttons, triggers and the D-pad follow the fingers, so a thumb can slide from pass to shot.
        for (Control c : controls) {
            c.pressed = false;
            c.dpad = 0;
        }
        for (int i = 0; i < event.getPointerCount(); i++) {
            if (i == liftedIndex || holdsStick(event.getPointerId(i))) {
                continue;
            }
            float px = event.getX(i), py = event.getY(i);
            Control c = hitAny(px, py);
            if (c == null || c.type == STICK) {
                continue;
            }
            if (c.type == DPAD) {
                c.dpad |= dpadBits(c, px, py);
            } else {
                c.pressed = true;
            }
        }
        // The gear opens the editor when the finger lifts on it.
        if (liftedIndex >= 0 && hitAny(event.getX(liftedIndex), event.getY(liftedIndex)) == menuControl()) {
            releaseAll();
            setEditing(true);
            return true;
        }
        final int buttonsAfter = buttonState();
        if (haptics && (buttonsAfter & ~buttonsBefore) != 0) {
            performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
        }
        send();
        return true;
    }

    private boolean editTouch(MotionEvent event) {
        final int action = event.getActionMasked();
        if (action == MotionEvent.ACTION_DOWN) {
            selected = hitAny(event.getX(), event.getY(), true);
            if (selected != null) {
                dragDX = selected.x * getWidth() - event.getX();
                dragDY = selected.y * getHeight() - event.getY();
            }
            invalidate();
        } else if (action == MotionEvent.ACTION_POINTER_DOWN && selected != null && event.getPointerCount() == 2) {
            pinchStart = spacing(event);
            sizeAtPinch = selected.size;
        } else if (action == MotionEvent.ACTION_MOVE && selected != null) {
            if (event.getPointerCount() >= 2 && pinchStart > 0f) {
                selected.size = clamp(sizeAtPinch * spacing(event) / pinchStart, .06f, .8f);
            } else if (event.getPointerCount() == 1) {
                selected.x = clamp((event.getX() + dragDX) / getWidth(), 0f, 1f);
                selected.y = clamp((event.getY() + dragDY) / getHeight(), 0f, 1f);
            }
            invalidate();
        } else if (action == MotionEvent.ACTION_POINTER_UP) {
            pinchStart = 0f;
            if (selected != null) {
                // The finger left on screen keeps dragging from where it is now.
                int keep = event.getActionIndex() == 0 ? 1 : 0;
                dragDX = selected.x * getWidth() - event.getX(keep);
                dragDY = selected.y * getHeight() - event.getY(keep);
            }
        } else if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) {
            pinchStart = 0f;
        }
        return true;
    }

    private static float spacing(MotionEvent e) {
        return (float) Math.hypot(e.getX(0) - e.getX(1), e.getY(0) - e.getY(1));
    }

    private boolean holdsStick(int pointerId) {
        for (Control c : controls) {
            if (c.type == STICK && c.pointer == pointerId) {
                return true;
            }
        }
        return false;
    }

    private Control menuControl() {
        for (Control c : controls) {
            if (c.type == MENU) {
                return c;
            }
        }
        return null;
    }

    private int dpadBits(Control c, float px, float py) {
        float dx = px - c.x * getWidth(), dy = py - c.y * getHeight();
        if (Math.hypot(dx, dy) < radius(c) * .2f) {
            return 0;
        }
        double angle = Math.toDegrees(Math.atan2(-dy, dx));  // 0 = right, 90 = up
        if (angle < 0) {
            angle += 360;
        }
        int bits = 0;
        // 67.5-degree sectors per direction: diagonals press two.
        if (angle < 67.5 || angle > 292.5) bits |= DPAD_RIGHT;
        if (angle > 22.5 && angle < 157.5) bits |= DPAD_UP;
        if (angle > 112.5 && angle < 247.5) bits |= DPAD_LEFT;
        if (angle > 202.5 && angle < 337.5) bits |= DPAD_DOWN;
        return bits;
    }

    private Control hitAny(float px, float py) {
        return hitAny(px, py, false);
    }

    /** The control under a point; the nearest one when several overlap. In the editor, hidden ones too. */
    private Control hitAny(float px, float py, boolean includeHidden) {
        Control best = null;
        double bestDistance = Double.MAX_VALUE;
        for (Control c : controls) {
            if ((!c.visible && !includeHidden) || !contains(c, px, py, c.type == STICK ? 1.15f : 1.08f)) {
                continue;
            }
            double d = Math.hypot(px - c.x * getWidth(), py - c.y * getHeight()) / radius(c);
            if (d < bestDistance) {
                bestDistance = d;
                best = c;
            }
        }
        return best;
    }

    private boolean contains(Control c, float px, float py, float slack) {
        float cx = c.x * getWidth(), cy = c.y * getHeight();
        return Math.hypot(px - cx, py - cy) <= radius(c) * slack;
    }

    private float radius(Control c) {
        return c.size * getHeight() * .5f;
    }

    private void releaseAll() {
        for (Control c : controls) {
            c.pressed = false;
            c.dpad = 0;
            c.pointer = -1;
            c.knobX = c.knobY = 0f;
        }
        edgeSprintActive = false;
        send();
        invalidate();
    }

    private int buttonState() {
        int buttons = 0;
        for (Control c : controls) {
            if (c.type == BUTTON && c.pressed) {
                buttons |= c.mask;
            } else if (c.type == DPAD) {
                buttons |= c.dpad;
            }
        }
        if (edgeSprintActive) {
            buttons |= RB;
        }
        return buttons;
    }

    /** Sends the pad to the game if it changed, and redraws. */
    private void send() {
        boolean active = !editing && !hiddenByGamepad && showControls;
        int buttons = active ? buttonState() : 0;
        int lx = 0, ly = 0, rx = 0, ry = 0, lt = 0, rt = 0;
        if (active) {
            for (Control c : controls) {
                if (c.type == STICK && c.id.equals("ls")) {
                    lx = axis(c.knobX);
                    ly = axis(-c.knobY);  // XInput: up is positive
                } else if (c.type == STICK) {
                    rx = axis(c.knobX);
                    ry = axis(-c.knobY);
                } else if (c.type == TRIGGER && c.pressed) {
                    if (c.trigger == TRIGGER_LEFT) lt = 255;
                    else rt = 255;
                }
            }
        }
        if (buttons == lastButtons && lx == lastLX && ly == lastLY && rx == lastRX && ry == lastRY &&
                lt == lastLT && rt == lastRT) {
            return;
        }
        lastButtons = buttons;
        lastLX = lx;
        lastLY = ly;
        lastRX = rx;
        lastRY = ry;
        lastLT = lt;
        lastRT = rt;
        NativeBridge.setTouchState(buttons, lx, ly, rx, ry, lt, rt);
        invalidate();
    }

    private static int axis(float v) {
        return Math.round(clamp(v, -1f, 1f) * 32767f);
    }

    private static float clamp(float v, float lo, float hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    // ---- Drawing -----------------------------------------------------------------------------------------

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        if ((!showControls || hiddenByGamepad) && !editing) {
            return;
        }
        if (editing) {
            canvas.drawColor(0x70000000);
        }
        for (Control c : controls) {
            if (!c.visible && !editing) {
                continue;
            }
            float alpha = c.visible ? (editing ? Math.max(.25f, opacity) : opacity) : .35f;
            drawControl(canvas, c, alpha);
            if (editing) {
                float cx = c.x * getWidth(), cy = c.y * getHeight();
                dashed.setStrokeWidth(3f);
                dashed.setColor(c == selected ? 0xFFFFC107 : 0x99FFFFFF);
                canvas.drawCircle(cx, cy, radius(c) + 8f, dashed);
                if (!c.visible) {
                    float fontSize = Math.max(20f, Math.min(28f, radius(c) * .28f));
                    float badgeW = Math.max(78f, fontSize * 3.4f);
                    float badgeH = fontSize + 14f;
                    float top = cy + radius(c) + 4f;
                    fill.setShader(null);
                    fill.setColor(0xFFEF4444);
                    rect.set(cx - badgeW * .5f, top, cx + badgeW * .5f, top + badgeH);
                    canvas.drawRoundRect(rect, badgeH * .5f, badgeH * .5f, fill);
                    text.setColor(0xFFFFFFFF);
                    text.setTextSize(fontSize);
                    canvas.drawText(hiddenLabel, cx, top + badgeH * .72f, text);
                }
            }
        }
    }

    // Cristal oscuro con el color en el aro y en la letra; al pulsar, el boton se llena de su color y brilla. Los
    // degradados son de radio 1 y se crean una vez: cada control solo mueve y escala el lienzo.
    private static final int LIGHT = 0xFFEAF2FA, ACCENT = 0xFFFF4B3E, DARK = 0xFF2A3440;
    private final java.util.HashMap<Integer, Shader> glows = new java.util.HashMap<>(), solids = new java.util.HashMap<>();
    private final Shader glass = new RadialGradient(0f, -.55f, 1.7f, new int[] {0xD0465464, 0xC01B2530, 0xD00A0F15},
            new float[] {0f, .5f, 1f}, Shader.TileMode.CLAMP);
    private final Shader well = new RadialGradient(0f, 0f, 1f, new int[] {0x30101820, 0x60101820, 0x90080C11},
            new float[] {0f, .7f, 1f}, Shader.TileMode.CLAMP);
    private final Shader shine = new LinearGradient(0f, -1f, 0f, .1f, 0x50FFFFFF, 0x00FFFFFF, Shader.TileMode.CLAMP);
    private final Path path = new Path();

    private Shader glow(int color) {
        return glows.computeIfAbsent(color, k -> new RadialGradient(0f, 0f, 1f,
                new int[] {withAlpha(k, 190), withAlpha(k, 110), withAlpha(k, 0)}, new float[] {.55f, .74f, 1f}, Shader.TileMode.CLAMP));
    }
    private Shader solid(int color) {
        return solids.computeIfAbsent(color, k -> new RadialGradient(0f, -.5f, 1.6f,
                new int[] {mix(k, 0xFFFFFFFF, .35f), k, mix(k, 0xFF000000, .45f)}, new float[] {0f, .5f, 1f}, Shader.TileMode.CLAMP));
    }

    /** Un circulo o una pildora (alto = r * tall) con un degradado de radio 1. */
    private void shape(Canvas canvas, float cx, float cy, float r, float tall, Shader shader, int a) {
        canvas.save();
        canvas.translate(cx, cy);
        canvas.scale(r, r);
        fill.setColor(0xFFFFFFFF);
        fill.setShader(shader);
        fill.setAlpha(a);
        rect.set(-1f, -tall, 1f, tall);
        canvas.drawRoundRect(rect, tall, tall, fill);
        fill.setShader(null);
        canvas.restore();
    }
    private void ring(Canvas canvas, float cx, float cy, float r, float tall, float width, int color, int a) {
        stroke.setStrokeWidth(width);
        stroke.setColor(withAlpha(color, a));
        float h = width * .5f;
        rect.set(cx - r + h, cy - r * tall + h, cx + r - h, cy + r * tall - h);
        canvas.drawRoundRect(rect, r * tall - h, r * tall - h, stroke);
    }

    private void drawControl(Canvas canvas, Control c, float alpha) {
        final float cx = c.x * getWidth(), cy = c.y * getHeight();
        final int a = Math.round(alpha * 255f);
        switch (c.type) {
            case STICK: drawStick(canvas, c, cx, cy, radius(c), a); break;
            case DPAD: drawDpad(canvas, c, cx, cy, radius(c), a); break;
            default: drawButton(canvas, c, cx, cy, radius(c), a);
        }
    }

    private void drawButton(Canvas canvas, Control c, float cx, float cy, float full, int a) {
        final boolean face = c.color != DARK, small = c.type == MENU || c.mask == BACK || c.mask == START;
        final boolean shoulder = c.type == TRIGGER || c.mask == LB;
        final float tall = shoulder ? .62f : c.mask == BACK || c.mask == START ? .66f : 1f;
        final int color = face ? c.color : ACCENT;
        final float r = c.pressed ? full * .95f : full;
        if (c.pressed) shape(canvas, cx, cy, full * 1.35f, 1f, glow(color), a);
        shape(canvas, cx, cy, r, tall, c.pressed ? solid(color) : glass, a);
        shape(canvas, cx, cy, r * .93f, tall * .93f, shine, a * (c.pressed ? 150 : 90) / 255);
        ring(canvas, cx, cy, r, tall, Math.max(2f, r * (face ? .06f : .035f)), c.pressed ? 0xFFFFFFFF : face ? c.color : LIGHT,
                a * (c.pressed ? 200 : face ? 255 : 130) / 255);
        final int ink = c.pressed || !face ? 0xFFFFFFFF : mix(c.color, 0xFFFFFFFF, .35f);
        if (c.type == MENU) { drawGear(canvas, cx, cy, r * .5f, a); return; }
        if (small) { drawMenuIcon(canvas, cx, cy, r * .34f, c.mask == START, a); return; }
        if (c.id.equals("onetwo")) {
            label(canvas, c.label, cx, cy + r * .14f, r * .44f, ink, a);
            label(canvas, c.hint, cx, cy + r + Math.max(20f, r * .44f), Math.max(16f, r * .34f), c.color, Math.max(220, a));
            return;
        }
        final float main = c.label.length() == 1 ? r * .80f : r * .54f;
        if (c.hint.isEmpty()) {
            label(canvas, c.label, cx, cy + main * .36f, main, ink, a);
        } else if (shoulder) {
            final float hintSize = fitTextSize(c.hint, r * .22f, r * 1.56f);
            label(canvas, c.label, cx, cy + main * .04f, main * .84f, ink, a);
            label(canvas, c.hint, cx, cy + r * .43f, hintSize, c.pressed ? 0xFFFFFFFF : 0xFFE2E8F0, a);
        } else {
            final float hintSize = fitTextSize(c.hint, r * .22f, r * 1.44f);
            label(canvas, c.label, cx, cy + main * .12f, main, ink, a);
            label(canvas, c.hint, cx, cy + r * .56f, hintSize, c.pressed ? 0xFFFFFFFF : 0xFFE2E8F0, a);
        }
    }

    private float fitTextSize(String s, float maxSize, float maxWidth) {
        if (s == null || s.isEmpty()) return maxSize;
        text.setTextSize(maxSize);
        float w = text.measureText(s);
        if (w <= maxWidth || w <= 0f) return maxSize;
        return Math.max(9f, maxSize * (maxWidth / w));
    }

    private void drawStick(Canvas canvas, Control c, float x, float y, float r, int a) {
        final boolean held = c.pointer >= 0;
        final boolean sprintGlow = c.id.equals("ls") && edgeSprintActive && !editing;
        final float cx = held ? c.originX : x, cy = held ? c.originY : y, knobR = r * .43f;
        shape(canvas, cx, cy, r, 1f, well, a);
        if (sprintGlow) {
            ring(canvas, cx, cy, r * 1.04f, 1f, Math.max(4f, r * .032f), 0xFFA3E635, 245);
        } else {
            ring(canvas, cx, cy, r, 1f, Math.max(2f, r * .018f), LIGHT, a * 120 / 255);
        }
        // Cuatro marcas en el aro; se enciende la del lado hacia el que se mueve.
        for (int i = 0; i < 4; i++) {
            float dx = i == 1 ? 1f : i == 3 ? -1f : 0f, dy = i == 0 ? -1f : i == 2 ? 1f : 0f;
            boolean on = held && c.knobX * dx + c.knobY * dy > .4f;
            drawArrow(canvas, cx + dx * r * .83f, cy + dy * r * .83f, r * .15f, i * 90f, on, a * (on ? 255 : 150) / 255);
        }
        final float kx = cx + c.knobX * (r - knobR), ky = cy + c.knobY * (r - knobR);
        if (held) shape(canvas, kx, ky, knobR * 1.35f, 1f, glow(sprintGlow ? 0xFFA3E635 : ACCENT), a);
        shape(canvas, kx, ky, knobR, 1f, held ? solid(sprintGlow ? 0xFF65A30D : ACCENT) : glass, a);
        shape(canvas, kx, ky, knobR * .92f, .92f, shine, a * 110 / 255);
        ring(canvas, kx, ky, knobR, 1f, Math.max(2f, knobR * .045f), sprintGlow ? 0xFFECFCCB : LIGHT, a * 195 / 255);
        ring(canvas, kx, ky, knobR * .62f, 1f, Math.max(1.5f, knobR * .03f), LIGHT, a * 70 / 255);
        if (sprintGlow) {
            float fontSize = Math.max(18f, r * .18f);
            float badgeW = Math.max(76f, r * .54f);
            float badgeH = fontSize + 12f;
            float top = cy - r - badgeH - 8f;
            fill.setShader(null);
            fill.setColor(0xFFA3E635);
            rect.set(cx - badgeW * .5f, top, cx + badgeW * .5f, top + badgeH);
            canvas.drawRoundRect(rect, badgeH * .5f, badgeH * .5f, fill);
            label(canvas, edgeSprintLabel, cx, top + badgeH * .72f, fontSize, 0xFF111827, 255);
        }
    }

    private void drawDpad(Canvas canvas, Control c, float cx, float cy, float r, int a) {
        // Una cruz de una pieza, con las esquinas redondeadas.
        final float l = r * .98f, w = r * .34f, k = r * .14f;
        path.rewind();
        path.addRoundRect(cx - l, cy - w, cx + l, cy + w, k, k, Path.Direction.CW);
        cross.rewind();
        cross.addRoundRect(cx - w, cy - l, cx + w, cy + l, k, k, Path.Direction.CW);
        path.op(cross, Path.Op.UNION);
        fill.setColor(withAlpha(0xFF18222D, a * 205 / 255));
        canvas.drawPath(path, fill);
        for (int i = 0; i < 4; i++) {
            float dx = i == 1 ? 1f : i == 3 ? -1f : 0f, dy = i == 0 ? -1f : i == 2 ? 1f : 0f;
            boolean on = (c.dpad & (i == 0 ? DPAD_UP : i == 1 ? DPAD_RIGHT : i == 2 ? DPAD_DOWN : DPAD_LEFT)) != 0;
            if (on) {
                float px = cx + dx * (l - w), py = cy + dy * (l - w);
                shape(canvas, px, py, w * 1.7f, 1f, glow(ACCENT), a);
            }
            drawArrow(canvas, cx + dx * r * .68f, cy + dy * r * .68f, r * .3f, i * 90f, on, a * (on ? 255 : 210) / 255);
        }
        stroke.setStrokeWidth(Math.max(2f, r * .035f));
        stroke.setColor(withAlpha(LIGHT, a * 130 / 255));
        canvas.drawPath(path, stroke);
        ring(canvas, cx, cy, r * .17f, 1f, Math.max(1.5f, r * .025f), LIGHT, a * 80 / 255);
    }
    private final Path cross = new Path();

    private void drawArrow(Canvas canvas, float x, float y, float size, float rotation, boolean on, int a) {
        canvas.save();
        canvas.translate(x, y);
        canvas.rotate(rotation);
        fill.setColor(withAlpha(on ? 0xFFFFFFFF : LIGHT, a));
        path2.rewind();
        path2.moveTo(0f, -size * .45f);
        path2.lineTo(size * .5f, size * .35f);
        path2.lineTo(-size * .5f, size * .35f);
        path2.close();
        canvas.drawPath(path2, fill);
        canvas.restore();
    }
    private final Path path2 = new Path();

    /** START: tres rayas. BACK: dos ventanas, como en los mandos de Xbox. */
    private void drawMenuIcon(Canvas canvas, float cx, float cy, float s, boolean start, int a) {
        stroke.setStrokeWidth(Math.max(2f, s * .22f));
        stroke.setColor(withAlpha(0xFFFFFFFF, a));
        stroke.setStrokeCap(Paint.Cap.ROUND);
        if (start) {
            for (int i = -1; i <= 1; i++) canvas.drawLine(cx - s, cy + i * s * .62f, cx + s, cy + i * s * .62f, stroke);
        } else {
            canvas.drawRoundRect(cx - s * .35f, cy - s * .2f, cx + s, cy + s * .8f, s * .15f, s * .15f, stroke);
            canvas.drawLine(cx - s, cy + s * .3f, cx - s, cy - s * .8f, stroke);
            canvas.drawLine(cx - s, cy - s * .8f, cx + s * .35f, cy - s * .8f, stroke);
        }
        stroke.setStrokeCap(Paint.Cap.BUTT);
    }

    private void drawGear(Canvas canvas, float cx, float cy, float s, int a) {
        stroke.setColor(withAlpha(0xFFFFFFFF, a));
        stroke.setStrokeWidth(s * .3f);
        canvas.drawCircle(cx, cy, s * .58f, stroke);
        for (int i = 0; i < 8; i++) {
            double t = Math.PI / 4 * i;
            float x = (float) Math.cos(t), y = (float) Math.sin(t);
            canvas.drawLine(cx + x * s * .68f, cy + y * s * .68f, cx + x * s, cy + y * s, stroke);
        }
    }

    private static int mix(int from, int to, float t) {
        int out = 0xFF000000;
        for (int shift = 0; shift <= 16; shift += 8) {
            int f = from >> shift & 255, g = to >> shift & 255;
            out |= Math.round(f + (g - f) * t) << shift;
        }
        return out;
    }

    private void label(Canvas canvas, String s, float x, float baseline, float size, int color, int a) {
        if (s == null || s.isEmpty()) {
            return;
        }
        text.setTextSize(size);
        text.setColor(withAlpha(color, a));
        text.setShadowLayer(size * .15f, 0f, size * .05f, withAlpha(0xFF000000, a));
        canvas.drawText(s, x, baseline, text);
        text.clearShadowLayer();
    }

    private static int withAlpha(int color, int alpha) {
        return (color & 0x00FFFFFF) | (Math.max(0, Math.min(255, alpha)) << 24);
    }
}
