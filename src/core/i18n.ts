import type { OptionKey } from './gameOptions';

export type UiLang = 'es' | 'en' | 'id';

const UI_LANG_KEY = 'pes18_ui_lang';

export function loadUiLang(): UiLang {
  try {
    const v = localStorage.getItem(UI_LANG_KEY);
    return v === 'en' || v === 'id' ? v : 'es';
  } catch {
    return 'es';
  }
}

export function saveUiLang(lang: UiLang): void {
  try {
    localStorage.setItem(UI_LANG_KEY, lang);
  } catch {
    // ignore
  }
}

export interface TranslationStrings {
  subtitle: string;
  foldersTitle: string;
  foldersDefaultHint: string;
  gameOk: (folder: string, count: number) => string;
  noModsIn: (folder: string) => string;
  modsAllOff: string;
  modOneOn: (name: string) => string;
  modsManyOn: (on: number, total: number) => string;
  btnGameFolder: string;
  btnMods: string;
  btnPlay: string;
  playTitleIncomplete: string;
  playTitleReady: string;
  btnReport: string;
  btnChannel: string;
  optionsTitle: string;
  gpuTitle: string;
  driverRow: string;
  probeRow: string;
  probing: string;
  controlsTitle: string;
  touchButtonsRow: string;
  resetLabel: string;
  physicalPadRow: string;
  autoDetected: string;
  physicalPadToast: string;
  cancel: string;
  close: string;
  done: string;
  understood: string;
  reset: string;
  chooseOtherFolder: string;
  gameFolderDefault: string;
  modsModalTitle: (folder: string) => string;
  noModsMessagePrefix: string;
  noModsMessageSuffix: string;
  fileSingular: string;
  filePlural: string;
  driverModalTitle: string;
  driverAuto: string;
  driverSystem: string;
  driverBundled: string;
  importZip: string;
  deleteOne: string;
  deleteDriverTitle: string;
  gpuModalTitle: string;
  gpuOkSuffix: string;
  gpuBcLabel: string;
  gpuBcNo: string;
  gpuAstcLabel: string;
  gpuMaxTexLabel: string;
  yes: string;
  no: string;
  gpuErrorPrefix: string;
  gpuUnchecked: string;
  gpuNotWorking: string;
  gpuNotCheckedDesc: string;
  browserThreads: (cores: number) => string;
  browserLabel: string;
  ramUnit: string;
  noWebGl: string;
  noWebGlError: string;
  noNativeVulkan: string;
  touchModalTitle: string;
  touchModalBody: string;
  touchResetToast: string;
  reportModalTitle: string;
  reportModalBody1: string;
  reportModalBody2: string;
  shareFile: string;
  openGitHub: string;
  copiedLog: string;
  copyFailed: string;
  folderVerifiedToast: (folder: string) => string;
  modsLoadedToast: (folder: string) => string;
  driverInstalledToast: (name: string) => string;
  driverImportErrorToast: (err: string) => string;
  driverDeletedToast: (name: string) => string;
  driverZipInvalid: string;
  folderMissingPrompt: string;
  folderNoXex: (folder: string) => string;
  folderWrongXex: (actual: number, expected: number) => string;
  folderMissingFiles: (shown: string, extra: number) => string;
  driverAutoPrefix: string;
  driverPhoneName: string;
  // GameView
  webEnvTag: string;
  webEnvDescPrefix: string;
  webEnvDescMiddle: string;
  webEnvDescSuffix: string;
  stretchLabel: string;
  fitLabel: string;
  gamepadConnected: string;
  backToLauncher: string;
  editorHint: string;
  editorSelected: string;
  sizeMinus: string;
  sizePlus: string;
  toggleVisible: string;
  settings: string;
  resetControlsTitle: string;
  resetControlsBody: string;
  exitGame: string;
  fpsCounter: string;
  floatingStick: string;
  haptics: string;
  hideWithGamepad: string;
  buttonOpacity: string;
  launchArgsTitle: string;
  hiddenBadge: string;
  controlHints: Record<string, string>;
  // Diagnostics
  reportWhatHappened: string;
  reportWhatDoing: string;
  reportDevice: string;
  reportErrorLines: string;
  reportNoErrors: string;
  reportComplete: string;
  reportOffSuffix: string;
  reportNone: string;
  reportFullLogSummary: string;
  optionTitles: Record<OptionKey, string>;
  optionLabels: Record<OptionKey, string[]>;
  uiLangLabel: string;
  preset845Row: string;
  preset845Action: string;
  preset845Toast: string;
  // Kontrol & Patch (PES 2018 JP style)
  btnPatch: string;
  btnControls: string;
  patchModalTitle: (folder: string) => string;
  patchHint: string;
  patchCountLabel: (on: number, total: number) => string;
  controlsModalTitle: string;
  showControlsLabel: string;
  sprintOnEdgeLabel: string;
  sprintOnEdgeDesc: string;
  sprintOnEdgeShortOn: string;
  sprintOnEdgeShortOff: string;
  touchWithGamepadLabel: string;
  touchWithGamepadDesc: string;
  allButtonsOpacity: string;
  editLayoutBtn: string;
  sprintEdgeBadge: string;
  // Sidebar navigation & slanted home hero
  navHome: string;
  navSettings: string;
  navControls: string;
  navPatch: string;
  navGameFiles: string;
  navGpu: string;
  navReport: string;
  homeNoFolderTitle: string;
  homeNoFolderSub: string;
  homeReadyTitle: string;
  homeConfigTitle: string;
  homeMissingStatus: string;
  homeReadyStatus: string;
  // Color grading ("Warna gambar")
  colorPanelTitle: string;
  colorDefaultBtn: string;
  colorDoneBtn: string;
  colorBrightness: string;
  colorContrast: string;
  colorSaturation: string;
  colorOpenBtn: string;
  // Patches 2x2 redesign
  patchesTitle: string;
  patchesSubtitle: string;
  masterSwitchTitle: string;
  masterSwitchDesc: string;
  patchEnabledBtn: string;
  patchDisabledBtn: string;
  patch105Title: string;
  patch105Missing: string;
  patch105FoundOn: string;
  patch105FoundOff: string;
  patch105ManageBtn: string;
  importPatchTitle: string;
  importPatchDesc: string;
  addPatchFileBtn: string;
  addPatchFolderBtn: string;
  installedPatchesTitle: (count: number) => string;
  installedPatchesEmpty: string;
  installedPatchesSummary: (active: number, total: number, folder: string) => string;
  managePatchesBtn: string;
  patchFileAddedToast: (name: string) => string;
  // Complete Controls Guide modal
  controlsGuideBtn: string;
  controlsGuideTitle: string;
  controlsGuideClose: string;
  controlsGuideItems: Array<{ badge: string; color: string; title: string; desc: string }>;
}

const ES: TranslationStrings = {
  subtitle: 'La versión de Xbox 360, nativa para Android',
  foldersTitle: 'CARPETAS',
  foldersDefaultHint:
    'El juego se lee directamente de la carpeta que elijas; selecciona tu carpeta pes18 para comprobar los archivos.',
  gameOk: (folder, count) => `✓  Juego: ${folder} (${count}/15 archivos)`,
  noModsIn: (folder) => `Sin mods en ${folder}`,
  modsAllOff: 'Mods: todos apagados',
  modOneOn: (name) => `✓  Mod: ${name}`,
  modsManyOn: (on, total) => `✓  Mods: ${on} de ${total} encendidos`,
  btnGameFolder: 'Carpeta del juego',
  btnMods: 'Mods',
  btnPlay: 'JUGAR',
  playTitleIncomplete: 'Abre la vista de controles táctiles y argumentos de arranque',
  playTitleReady: 'Arrancar con los ajustes seleccionados',
  btnReport: 'Reportar un problema',
  btnChannel: 'Canal del desarrollador',
  optionsTitle: 'OPCIONES',
  gpuTitle: 'GPU',
  driverRow: 'Driver',
  probeRow: 'Comprobar la GPU',
  probing: 'Comprobando…',
  controlsTitle: 'CONTROLES',
  touchButtonsRow: 'Botones táctiles',
  resetLabel: 'Restablecer',
  physicalPadRow: 'Mando físico',
  autoDetected: 'Se detecta solo',
  physicalPadToast:
    'Conecta el mando por USB o Bluetooth; los botones táctiles se ocultan al usarlo.',
  cancel: 'Cancelar',
  close: 'Cerrar',
  done: 'Listo',
  understood: 'Entendido',
  reset: 'Restablecer',
  chooseOtherFolder: 'Elegir otra carpeta',
  gameFolderDefault: 'La del juego',
  modsModalTitle: (folder) => `Mods · ${folder}`,
  noModsMessagePrefix:
    'No hay mods en esta carpeta. Crea dentro una carpeta por cada mod y copia ahí sus archivos ',
  noModsMessageSuffix: '.',
  fileSingular: 'archivo',
  filePlural: 'archivos',
  driverModalTitle: 'Driver de la GPU',
  driverAuto: 'Automático (recomendado)',
  driverSystem: 'El del teléfono',
  driverBundled: 'Turnip (incluido)',
  importZip: 'Importar ZIP',
  deleteOne: 'Borrar uno',
  deleteDriverTitle: 'Borrar un driver importado',
  gpuModalTitle: 'GPU',
  gpuOkSuffix: 'La comprobación de GPU en el navegador ha terminado.',
  gpuBcLabel: 'Texturas BC (S3TC/BPTC):',
  gpuBcNo: 'No (descompresión en CPU)',
  gpuAstcLabel: 'Texturas ASTC:',
  gpuMaxTexLabel: 'Tamaño máx. textura:',
  yes: 'Sí',
  no: 'No',
  gpuErrorPrefix: 'No se pudo comprobar la GPU:',
  gpuUnchecked: 'Sin comprobar',
  gpuNotWorking: '✗  No funciona',
  gpuNotCheckedDesc: 'GPU sin comprobar',
  browserThreads: (cores) => `Navegador · ${cores} hilos`,
  browserLabel: 'Navegador',
  ramUnit: 'GB de RAM',
  noWebGl: 'WebGL no disponible',
  noWebGlError: 'Este navegador no admite WebGL para comprobar la GPU',
  noNativeVulkan: 'sin Vulkan nativo',
  touchModalTitle: 'Botones táctiles',
  touchModalBody:
    'Vuelven a su sitio y a su tamaño. Durante el partido puedes moverlos, agrandarlos u ocultarlos con el botón ⚙ de arriba.',
  touchResetToast: 'Botones táctiles restablecidos',
  reportModalTitle: 'Reportar un problema en GitHub',
  reportModalBody1:
    'Se abrirá GitHub con los datos del dispositivo y las opciones ya escritas. Cuenta qué pasó y pulsa el botón para enviar; no hay que adjuntar nada. Necesitas una cuenta de GitHub.',
  reportModalBody2: 'El reporte es público. No incluye archivos del juego ni partidas.',
  shareFile: 'Compartir archivo',
  openGitHub: 'Abrir GitHub',
  copiedLog: 'Registro copiado',
  copyFailed: 'No se pudo copiar el registro',
  folderVerifiedToast: (folder) => `Carpeta verificada: ${folder}`,
  modsLoadedToast: (folder) => `Mods cargados desde ${folder}`,
  driverInstalledToast: (name) => `Driver instalado: ${name}`,
  driverImportErrorToast: (err) => `No se pudo importar: ${err}`,
  driverDeletedToast: (name) => `Driver borrado: ${name}`,
  driverZipInvalid: 'Selecciona un archivo .zip en formato adrenotools.',
  folderMissingPrompt: 'Selecciona la carpeta pes18 para comprobar default.xex y los archivos .cpk.',
  folderNoXex: (folder) => `No hay ningún default.xex en ${folder}.`,
  folderWrongXex: (actual, expected) =>
    `Ese default.xex no es el de la versión compatible (${actual} bytes en vez de ${expected}).`,
  folderMissingFiles: (shown, extra) =>
    `Faltan archivos: ${shown}${extra > 0 ? ` y ${extra} más` : ''}.`,
  driverAutoPrefix: 'Automático · ',
  driverPhoneName: 'el del teléfono',
  webEnvTag: 'Entorno web · sin binario ARM64',
  webEnvDescPrefix: 'El ejecutable recompilado (',
  webEnvDescMiddle: ' / ',
  webEnvDescSuffix:
    ') y el motor Vulkan solo se ejecutan en Android ARM64. Aquí puedes probar y editar los controles táctiles, la distribución y el mando físico.',
  stretchLabel: 'Toda la pantalla',
  fitLabel: '16:9 original',
  gamepadConnected: 'Mando conectado',
  backToLauncher: 'Volver al lanzador',
  editorHint: 'Toca un control para elegirlo · arrástralo para moverlo',
  editorSelected: 'seleccionado',
  sizeMinus: 'Tamaño −',
  sizePlus: 'Tamaño +',
  toggleVisible: 'Mostrar / ocultar',
  settings: 'Ajustes',
  resetControlsTitle: 'Restablecer controles',
  resetControlsBody: '¿Volver a la posición y el tamaño originales de todos los controles?',
  exitGame: 'Salir del juego',
  fpsCounter: 'Contador de FPS',
  floatingStick: 'La palanca aparece donde toques',
  haptics: 'Vibrar al pulsar',
  hideWithGamepad: 'Ocultar los botones al usar un mando',
  buttonOpacity: 'Opacidad de los botones',
  launchArgsTitle: 'Argumentos de arranque (libmain.so)',
  hiddenBadge: 'OCULTO',
  controlHints: {
    ls: 'MOVER',
    a: 'PASE / PRESIÓN',
    b: 'CENTRO / ENTRADA',
    x: 'TIRO / DESPEJE',
    y: 'HUECO',
    onetwo: 'LB+A',
    rb: 'CORRER',
    rt: 'REGATE',
    lb: 'CAMBIAR',
    lt: 'MANUAL',
    rs: 'REGATE',
    r3: 'FILIGRANAS',
  },
  reportWhatHappened: 'Qué pasó',
  reportWhatDoing: 'Qué estabas haciendo',
  reportDevice: 'Dispositivo',
  reportErrorLines: 'Líneas de error',
  reportNoErrors: '(ninguna — entorno web sin binario ARM64 nativo)',
  reportComplete: 'completo',
  reportOffSuffix: ' (apagado)',
  reportNone: '(ninguno)',
  reportFullLogSummary: 'Registro completo',
  optionTitles: {
    language: 'Idioma',
    resolution: 'Resolución',
    fps: 'Imágenes por segundo',
    replay_fps: 'FPS en repetición de gol',
    menu_ahead: 'Fluidez del menú (club)',
    pipeline_wait: 'Espera de shaders (ms)',
    aspect: 'Imagen',
    msaa: 'Suavizado extra',
    fxaa: 'Suavizado del juego',
    upscale: 'Shader de escalado',
    rcas: 'Nitidez extra (RCAS)',
    aniso: 'Filtro de césped (anisotrópico)',
    aa_shader: 'Anti-aliasing de shader',
    cores: 'Núcleos rápidos',
    show_fps: 'Contador de FPS',
    log: 'Registro',
  },
  optionLabels: {
    language: [
      'Automático',
      'Español latino · con el mod',
      'Inglés',
      'Alemán',
      'Francés',
      'Italiano',
    ],
    resolution: [
      'Automática',
      '360p · la más rápida',
      '480p · rápida y estable',
      '540p · beta (sin probar)',
      '720p · la original',
      '1080p · beta (pesada)',
    ],
    fps: ['Hasta 60', '30 · menos calor y batería'],
    replay_fps: ['60 · sin bajón en replay', 'Automático 60/30', '30 · GPU lenta'],
    menu_ahead: ['Fluido · sin pausa de menú', 'Estricto · original (0 frames)'],
    pipeline_wait: [
      '0 ms · más fluido (pop-in)',
      '33 ms · rápido',
      '50 ms · equilibrado',
      '100 ms · evita campo vacío',
    ],
    aspect: ['16:9 original', 'Toda la pantalla'],
    msaa: ['Desactivado', 'MSAA 2x', 'MSAA 4x'],
    fxaa: ['FXAA, como en la consola', 'Desactivado · más rápido'],
    upscale: [
      'Bilinear · más rápido',
      'Bicúbico · nítido',
      'FSR 1 Lite · ligero',
      'FSR 1 Full · EASU + RCAS',
      'MAKO Scaler · nítido',
    ],
    rcas: ['Desactivado', 'Suave (1.0)', 'Medio (0.5)', 'Fuerte (0.0)'],
    aniso: [
      'Del juego (original)',
      '2x · ligero',
      '4x · equilibrado',
      '8x · césped HD',
      '16x · máximo (pesado)',
    ],
    aa_shader: ['Desactivado · más rápido', 'FXAA · ligero', 'SMAA · alta calidad (pesado)'],
    cores: ['Solo los rápidos', 'Los que decida Android'],
    show_fps: ['Oculto', 'Visible'],
    log: ['Normal', 'Detallado', 'Desactivado'],
  },
  uiLangLabel: 'Idioma de la interfaz',
  preset845Row: 'Snapdragon 845 (720p nativo)',
  preset845Action: 'Aplicar',
  preset845Toast: 'Ajustes Snapdragon 845: 720p nativo, replay auto, FXAA/MSAA off. Si va lento, prueba 480p.',
  btnPatch: 'Patch',
  btnControls: 'Controles',
  patchModalTitle: (folder) => `Patch y Mods · ${folder}`,
  patchHint: 'Activa o desactiva carpetas de parches .cpk sin modificar los archivos originales del juego.',
  patchCountLabel: (on, total) => `${on}/${total} activos`,
  controlsModalTitle: 'Controles',
  showControlsLabel: 'Mostrar botones en pantalla',
  sprintOnEdgeLabel: 'Correr en el borde de la palanca',
  sprintOnEdgeDesc: 'Desliza más allá del borde para correr (RB). Dentro del borde nunca corre.',
  sprintOnEdgeShortOn: 'Activo: borde = correr',
  sprintOnEdgeShortOff: 'Inactivo: usa RB',
  touchWithGamepadLabel: 'Táctil + mando a la vez',
  touchWithGamepadDesc: 'Apagado = los botones se ocultan al usar mando y vuelven al tocar la pantalla.',
  allButtonsOpacity: 'Transparencia de los botones',
  editLayoutBtn: 'Editar posición',
  sprintEdgeBadge: 'SPRINT',
  navHome: 'Inicio',
  navSettings: 'Opciones',
  navControls: 'Controles',
  navPatch: 'Patch',
  navGameFiles: 'Archivos',
  navGpu: 'Driver GPU',
  navReport: 'Reporte',
  homeNoFolderTitle: 'Sin carpeta del juego',
  homeNoFolderSub: 'Toca para elegir la carpeta pes18',
  homeReadyTitle: 'Carpeta lista',
  homeConfigTitle: 'Perfil activo',
  homeMissingStatus: 'Archivos no encontrados',
  homeReadyStatus: 'Listo para jugar',
  colorPanelTitle: 'Color de imagen',
  colorDefaultBtn: 'DEFECTO',
  colorDoneBtn: 'LISTO',
  colorBrightness: 'Brillo',
  colorContrast: 'Contraste',
  colorSaturation: 'Saturación',
  colorOpenBtn: 'Color',
  patchesTitle: 'Parches',
  patchesSubtitle: 'Gestiona parches instalados y la actualización Patch 1.05.02',
  masterSwitchTitle: 'Interruptor principal',
  masterSwitchDesc: 'Activa o desactiva temporalmente todos los parches sin borrarlos.',
  patchEnabledBtn: 'Activo',
  patchDisabledBtn: 'Apagado',
  patch105Title: 'Game Patch 1.05.02',
  patch105Missing: 'Activo: 1.00 — Importa el archivo de actualización para subir a 1.05.02.',
  patch105FoundOn: 'Detectado: archivo de actualización 1.05 en la lista.',
  patch105FoundOff: 'Detectado 1.05 (desactivado por el interruptor principal).',
  patch105ManageBtn: 'Gestionar Patch 1.05',
  importPatchTitle: 'Importar parche extraído',
  importPatchDesc:
    'Tras extraer el parche con ZArchiver, elige el archivo (.cpk, DpFileList.bin, EDIT o Xbox) o la carpeta y pulsa Agregar.',
  addPatchFileBtn: 'Agregar archivo',
  addPatchFolderBtn: 'Agregar carpeta',
  installedPatchesTitle: (count) => `Parches instalados (${count})`,
  installedPatchesEmpty:
    "Sin parches instalados aún. Usa 'Agregar archivo' para elegir un parche extraído.",
  installedPatchesSummary: (active, total, folder) => `${active} de ${total} activos · ${folder}`,
  managePatchesBtn: 'Gestionar parches',
  patchFileAddedToast: (name) => `Parche agregado: ${name}`,
  controlsGuideBtn: 'Guía completa de controles — PES 2018',
  controlsGuideTitle: 'Guía completa de controles — PES 2018',
  controlsGuideClose: 'Entendido — Cerrar',
  controlsGuideItems: [
    { badge: 'A', color: '#10F0A0', title: 'Pase / Presión', desc: 'Pase raso en ataque · Presionar defensa' },
    { badge: 'B', color: '#FF4D6D', title: 'Centro / Entrada', desc: 'Pase alto y centro · Entrada en defensa' },
    { badge: 'X', color: '#38BDF8', title: 'Tiro / Despeje', desc: 'Disparo a puerta · Despejar en defensa' },
    { badge: 'Y', color: '#FACC15', title: 'Pase al hueco', desc: 'Pase al espacio · Salir el portero' },
    { badge: 'LB', color: '#3B82F6', title: 'Cambiar jugador', desc: 'Cambio rápido al jugador más cercano' },
    { badge: 'RB', color: '#F43F5E', title: 'Correr (Sprint)', desc: 'Correr (o empuja el stick al borde)' },
    { badge: 'RT', color: '#22D3EE', title: 'Regate fino', desc: 'Control cercano con el stick izquierdo' },
    { badge: 'LT', color: '#60A5FA', title: 'Control manual', desc: 'Pase y tiro en dirección manual total' },
    { badge: 'R3', color: '#A78BFA', title: 'Filigranas', desc: 'Regates y fintas con el stick derecho' },
    { badge: '▲▼', color: '#FBBF24', title: 'Mentalidad', desc: 'Cambio rápido entre ultra defensivo y ataque' },
  ],
};

const EN: TranslationStrings = {
  subtitle: 'The Xbox 360 version, native for Android',
  foldersTitle: 'FOLDERS',
  foldersDefaultHint:
    'The game is read directly from the folder you choose; select your pes18 folder to verify the files.',
  gameOk: (folder, count) => `✓  Game: ${folder} (${count}/15 files)`,
  noModsIn: (folder) => `No mods in ${folder}`,
  modsAllOff: 'Mods: all disabled',
  modOneOn: (name) => `✓  Mod: ${name}`,
  modsManyOn: (on, total) => `✓  Mods: ${on} of ${total} enabled`,
  btnGameFolder: 'Game folder',
  btnMods: 'Mods',
  btnPlay: 'PLAY',
  playTitleIncomplete: 'Open the touch controls preview and launch arguments',
  playTitleReady: 'Launch with the selected options',
  btnReport: 'Report an issue',
  btnChannel: 'Developer channel',
  optionsTitle: 'OPTIONS',
  gpuTitle: 'GPU',
  driverRow: 'Driver',
  probeRow: 'Check GPU',
  probing: 'Checking…',
  controlsTitle: 'CONTROLS',
  touchButtonsRow: 'Touch buttons',
  resetLabel: 'Reset',
  physicalPadRow: 'Physical controller',
  autoDetected: 'Auto-detected',
  physicalPadToast:
    'Connect a controller via USB or Bluetooth; touch buttons hide automatically when used.',
  cancel: 'Cancel',
  close: 'Close',
  done: 'Done',
  understood: 'Got it',
  reset: 'Reset',
  chooseOtherFolder: 'Choose another folder',
  gameFolderDefault: 'Game folder',
  modsModalTitle: (folder) => `Mods · ${folder}`,
  noModsMessagePrefix:
    'No mods found in this folder. Create a folder for each mod inside and copy its ',
  noModsMessageSuffix: ' files there.',
  fileSingular: 'file',
  filePlural: 'files',
  driverModalTitle: 'GPU Driver',
  driverAuto: 'Automatic (recommended)',
  driverSystem: 'Device default',
  driverBundled: 'Turnip (bundled)',
  importZip: 'Import ZIP',
  deleteOne: 'Delete one',
  deleteDriverTitle: 'Delete an imported driver',
  gpuModalTitle: 'GPU',
  gpuOkSuffix: 'Browser GPU check completed.',
  gpuBcLabel: 'BC textures (S3TC/BPTC):',
  gpuBcNo: 'No (CPU decompression)',
  gpuAstcLabel: 'ASTC textures:',
  gpuMaxTexLabel: 'Max texture size:',
  yes: 'Yes',
  no: 'No',
  gpuErrorPrefix: 'Could not check GPU:',
  gpuUnchecked: 'Not checked',
  gpuNotWorking: '✗  Not working',
  gpuNotCheckedDesc: 'GPU not checked',
  browserThreads: (cores) => `Browser · ${cores} threads`,
  browserLabel: 'Browser',
  ramUnit: 'GB RAM',
  noWebGl: 'WebGL unavailable',
  noWebGlError: 'This browser does not support WebGL to check the GPU',
  noNativeVulkan: 'no native Vulkan',
  touchModalTitle: 'Touch buttons',
  touchModalBody:
    'They return to their default position and size. During a match you can move, resize, or hide them with the ⚙ button at the top.',
  touchResetToast: 'Touch buttons reset',
  reportModalTitle: 'Report an issue on GitHub',
  reportModalBody1:
    'GitHub will open with your device details and selected options pre-filled. Describe what happened and submit; no attachments are needed. A GitHub account is required.',
  reportModalBody2: 'The report is public. It never includes game files or saves.',
  shareFile: 'Share file',
  openGitHub: 'Open GitHub',
  copiedLog: 'Log copied',
  copyFailed: 'Could not copy log',
  folderVerifiedToast: (folder) => `Folder verified: ${folder}`,
  modsLoadedToast: (folder) => `Mods loaded from ${folder}`,
  driverInstalledToast: (name) => `Driver installed: ${name}`,
  driverImportErrorToast: (err) => `Could not import: ${err}`,
  driverDeletedToast: (name) => `Driver deleted: ${name}`,
  driverZipInvalid: 'Select a .zip file in adrenotools format.',
  folderMissingPrompt: 'Select the pes18 folder to verify default.xex and the .cpk files.',
  folderNoXex: (folder) => `No default.xex found in ${folder}.`,
  folderWrongXex: (actual, expected) =>
    `That default.xex does not match the supported version (${actual} bytes instead of ${expected}).`,
  folderMissingFiles: (shown, extra) =>
    `Missing files: ${shown}${extra > 0 ? ` and ${extra} more` : ''}.`,
  driverAutoPrefix: 'Automatic · ',
  driverPhoneName: 'device default',
  webEnvTag: 'Web environment · no ARM64 binary',
  webEnvDescPrefix: 'The recompiled executable (',
  webEnvDescMiddle: ' / ',
  webEnvDescSuffix:
    ') and Vulkan renderer only run on Android ARM64. Here you can test and edit the touch controls, layout, and physical controller.',
  stretchLabel: 'Full screen',
  fitLabel: 'Original 16:9',
  gamepadConnected: 'Controller connected',
  backToLauncher: 'Back to launcher',
  editorHint: 'Tap a control to select · drag to move',
  editorSelected: 'selected',
  sizeMinus: 'Size −',
  sizePlus: 'Size +',
  toggleVisible: 'Show / hide',
  settings: 'Settings',
  resetControlsTitle: 'Reset controls',
  resetControlsBody: 'Restore the original position and size for all controls?',
  exitGame: 'Exit game',
  fpsCounter: 'FPS counter',
  floatingStick: 'Stick appears where you touch',
  haptics: 'Vibrate on press',
  hideWithGamepad: 'Hide buttons when using a controller',
  buttonOpacity: 'Button opacity',
  launchArgsTitle: 'Launch arguments (libmain.so)',
  hiddenBadge: 'HIDDEN',
  controlHints: {
    ls: 'MOVE',
    a: 'PASS / PRESS',
    b: 'CROSS / SLIDE',
    x: 'SHOOT / CLEAR',
    y: 'THROUGH',
    onetwo: 'LB+A',
    rb: 'SPRINT',
    rt: 'FINESSE',
    lb: 'SWITCH',
    lt: 'MANUAL',
    rs: 'SKILL',
    r3: 'SKILL',
  },
  reportWhatHappened: 'What happened',
  reportWhatDoing: 'What you were doing',
  reportDevice: 'Device',
  reportErrorLines: 'Error lines',
  reportNoErrors: '(none — web environment without native ARM64 binary)',
  reportComplete: 'complete',
  reportOffSuffix: ' (disabled)',
  reportNone: '(none)',
  reportFullLogSummary: 'Full log',
  optionTitles: {
    language: 'Language',
    resolution: 'Resolution',
    fps: 'Frame rate',
    replay_fps: 'Goal replay FPS',
    menu_ahead: 'Menu smoothness (club select)',
    pipeline_wait: 'Shader wait limit (ms)',
    aspect: 'Aspect ratio',
    msaa: 'Extra anti-aliasing',
    fxaa: 'In-game anti-aliasing',
    upscale: 'Upscaling shader',
    rcas: 'Extra sharpening (RCAS)',
    aniso: 'Grass filtering (anisotropic)',
    aa_shader: 'Shader anti-aliasing',
    cores: 'Performance cores',
    show_fps: 'FPS counter',
    log: 'Logging',
  },
  optionLabels: {
    language: [
      'Automatic',
      'Latin American Spanish · with mod',
      'English',
      'German',
      'French',
      'Italian',
    ],
    resolution: [
      'Automatic',
      '360p · fastest',
      '480p · fast & stable',
      '540p · beta (untested)',
      '720p · original',
      '1080p · beta (heavy)',
    ],
    fps: ['Up to 60', '30 · less heat and battery'],
    replay_fps: ['60 · no replay drop', 'Auto 60/30', '30 · slower GPU'],
    menu_ahead: ['Smooth · keep frame queue', 'Strict · original (0 frames)'],
    pipeline_wait: [
      '0 ms · smoothest (pop-in)',
      '33 ms · fast',
      '50 ms · balanced',
      '100 ms · avoids blank pitch',
    ],
    aspect: ['Original 16:9', 'Full screen'],
    msaa: ['Off', 'MSAA 2x', 'MSAA 4x'],
    fxaa: ['FXAA, like console', 'Off · faster'],
    upscale: [
      'Bilinear · fastest',
      'Bicubic · sharp',
      'FSR 1 Lite · light',
      'FSR 1 Full · EASU + RCAS',
      'MAKO Scaler · sharp',
    ],
    rcas: ['Off', 'Soft (1.0)', 'Medium (0.5)', 'Strong (0.0)'],
    aniso: [
      'Game default',
      '2x · light',
      '4x · balanced',
      '8x · HD grass',
      '16x · max (heavy)',
    ],
    aa_shader: ['Off · fastest', 'FXAA · light', 'SMAA · high quality (heavy)'],
    cores: ['Fast cores only', 'Let Android decide'],
    show_fps: ['Hidden', 'Visible'],
    log: ['Normal', 'Verbose', 'Off'],
  },
  uiLangLabel: 'Interface language',
  preset845Row: 'Snapdragon 845 (720p native)',
  preset845Action: 'Apply',
  preset845Toast: 'Snapdragon 845 preset: 720p native, auto replay FPS, FXAA/MSAA off. Drop to 480p if heavy.',
  btnPatch: 'Patch',
  btnControls: 'Controls',
  patchModalTitle: (folder) => `Patch & Mods · ${folder}`,
  patchHint: 'Toggle .cpk patch folders on or off without modifying the original game files.',
  patchCountLabel: (on, total) => `${on}/${total} active`,
  controlsModalTitle: 'Controls',
  showControlsLabel: 'Show on-screen buttons',
  sprintOnEdgeLabel: 'Sprint at stick edge',
  sprintOnEdgeDesc: 'Push past the stick rim and hold to sprint (RB). Inside the rim never sprints.',
  sprintOnEdgeShortOn: 'On: past rim = sprint',
  sprintOnEdgeShortOff: 'Off: use RB button',
  touchWithGamepadLabel: 'Touch + controller together',
  touchWithGamepadDesc: 'Off = buttons hide while using a controller and reappear on touch.',
  allButtonsOpacity: 'All buttons transparency',
  editLayoutBtn: 'Edit layout',
  sprintEdgeBadge: 'SPRINT',
  navHome: 'Home',
  navSettings: 'Settings',
  navControls: 'Controls',
  navPatch: 'Patch',
  navGameFiles: 'Game files',
  navGpu: 'GPU Driver',
  navReport: 'Report',
  homeNoFolderTitle: 'No game folder yet',
  homeNoFolderSub: 'Tap to choose your pes18 folder',
  homeReadyTitle: 'Game folder ready',
  homeConfigTitle: 'Active profile',
  homeMissingStatus: 'Game files not found',
  homeReadyStatus: 'Ready to play',
  colorPanelTitle: 'Picture color',
  colorDefaultBtn: 'DEFAULT',
  colorDoneBtn: 'DONE',
  colorBrightness: 'Brightness',
  colorContrast: 'Contrast',
  colorSaturation: 'Saturation',
  colorOpenBtn: 'Color',
  patchesTitle: 'Patches',
  patchesSubtitle: 'Manage installed patches and Patch 1.05.02 upgrade',
  masterSwitchTitle: 'Master Patches Switch',
  masterSwitchDesc: 'Enable or temporarily disable all installed patches without deleting them.',
  patchEnabledBtn: 'Enabled',
  patchDisabledBtn: 'Disabled',
  patch105Title: 'Game Patch 1.05.02',
  patch105Missing: 'Active: 1.00 — Import update file to upgrade to 1.05.02.',
  patch105FoundOn: 'Detected: 1.05 update file found in patch list.',
  patch105FoundOff: '1.05 detected (disabled by Master Switch).',
  patch105ManageBtn: 'Manage Patch 1.05',
  importPatchTitle: 'Import Extracted Patch',
  importPatchDesc:
    'After extracting the patch with ZArchiver, select the extracted patch file (.cpk, DpFileList.bin, EDIT, or Xbox file) or folder, then tap Add Patch.',
  addPatchFileBtn: 'Add Patch File',
  addPatchFolderBtn: 'Add Patch Folder',
  installedPatchesTitle: (count) => `Installed Patches (${count})`,
  installedPatchesEmpty:
    "No patches installed yet. Use 'Add Patch File' to pick an extracted patch.",
  installedPatchesSummary: (active, total, folder) => `${active} of ${total} active · ${folder}`,
  managePatchesBtn: 'Manage Patches',
  patchFileAddedToast: (name) => `Patch added: ${name}`,
  controlsGuideBtn: 'Complete Controls Guide — PES 2018',
  controlsGuideTitle: 'Complete Controls Guide — PES 2018',
  controlsGuideClose: 'Got It — Close',
  controlsGuideItems: [
    { badge: 'A', color: '#10F0A0', title: 'Pass / Press', desc: 'Short ground pass on attack · Press defender' },
    { badge: 'B', color: '#FF4D6D', title: 'Cross / Slide', desc: 'Lofted pass & cross · Slide Tackle on defense' },
    { badge: 'X', color: '#38BDF8', title: 'Shoot / Clear', desc: 'Shot on goal · Clear ball from defense' },
    { badge: 'Y', color: '#FACC15', title: 'Through Ball', desc: 'Through pass into space · Rush goalkeeper' },
    { badge: 'LB', color: '#3B82F6', title: 'Switch Player', desc: 'Instant cursor switch to nearest player' },
    { badge: 'RB', color: '#F43F5E', title: 'Sprint', desc: 'Sprint (or push left stick to edge for Auto Sprint)' },
    { badge: 'RT', color: '#22D3EE', title: 'Finesse Dribble', desc: 'Close ball control & dribbling with left stick' },
    { badge: 'LT', color: '#60A5FA', title: 'Manual Aim', desc: 'Full manual passing & shooting direction' },
    { badge: 'R3', color: '#A78BFA', title: 'Skill Moves', desc: 'Individual skills & feints with right stick' },
    { badge: '▲▼', color: '#FBBF24', title: 'Team Mentality', desc: 'Quick switch from Ultra Defensive to All-Out Attack' },
  ],
};

const ID: TranslationStrings = {
  subtitle: 'Versi Xbox 360, native untuk Android',
  foldersTitle: 'FOLDER',
  foldersDefaultHint:
    'Game dibaca langsung dari folder pilihan Anda; pilih folder pes18 untuk memeriksa file.',
  gameOk: (folder, count) => `✓  Game: ${folder} (${count}/15 file)`,
  noModsIn: (folder) => `Belum ada patch/mod di ${folder}`,
  modsAllOff: 'Patch/Mod: semua nonaktif',
  modOneOn: (name) => `✓  Patch/Mod: ${name}`,
  modsManyOn: (on, total) => `✓  Patch/Mod: ${on} dari ${total} aktif`,
  btnGameFolder: 'File game',
  btnMods: 'Mods',
  btnPlay: 'MAIN',
  playTitleIncomplete: 'Buka pratinjau tombol kontrol dan argumen peluncuran',
  playTitleReady: 'Mulai dengan pengaturan terpilih',
  btnReport: 'Laporkan masalah',
  btnChannel: 'Channel developer',
  optionsTitle: 'PENGATURAN',
  gpuTitle: 'GPU',
  driverRow: 'Driver',
  probeRow: 'Cek GPU',
  probing: 'Memeriksa…',
  controlsTitle: 'KONTROL',
  touchButtonsRow: 'Atur tombol layar',
  resetLabel: 'Reset',
  physicalPadRow: 'Stik fisik',
  autoDetected: 'Deteksi otomatis',
  physicalPadToast:
    'Sambungkan stik lewat USB atau Bluetooth; tombol layar menyesuaikan pengaturan Sentuh + stik.',
  cancel: 'Batal',
  close: 'Tutup',
  done: 'Selesai',
  understood: 'Mengerti',
  reset: 'Reset',
  chooseOtherFolder: 'Pilih folder lain',
  gameFolderDefault: 'Folder game',
  modsModalTitle: (folder) => `Patch & Mod · ${folder}`,
  noModsMessagePrefix:
    'Belum ada patch/mod di folder ini. Buat satu folder per patch lalu salin file ',
  noModsMessageSuffix: ' ke dalamnya.',
  fileSingular: 'file',
  filePlural: 'file',
  driverModalTitle: 'Driver GPU',
  driverAuto: 'Otomatis (disarankan)',
  driverSystem: 'Bawaan perangkat',
  driverBundled: 'Turnip (bawaan)',
  importZip: 'Impor ZIP',
  deleteOne: 'Hapus satu',
  deleteDriverTitle: 'Hapus driver impor',
  gpuModalTitle: 'GPU',
  gpuOkSuffix: 'Pemeriksaan GPU browser selesai.',
  gpuBcLabel: 'Tekstur BC (S3TC/BPTC):',
  gpuBcNo: 'Tidak (dekompresi CPU)',
  gpuAstcLabel: 'Tekstur ASTC:',
  gpuMaxTexLabel: 'Ukuran maks. tekstur:',
  yes: 'Ya',
  no: 'Tidak',
  gpuErrorPrefix: 'Tidak bisa memeriksa GPU:',
  gpuUnchecked: 'Belum dicek',
  gpuNotWorking: '✗  Tidak berfungsi',
  gpuNotCheckedDesc: 'GPU belum dicek',
  browserThreads: (cores) => `Browser · ${cores} thread`,
  browserLabel: 'Browser',
  ramUnit: 'GB RAM',
  noWebGl: 'WebGL tidak tersedia',
  noWebGlError: 'Browser ini tidak mendukung WebGL untuk memeriksa GPU',
  noNativeVulkan: 'tanpa Vulkan native',
  touchModalTitle: 'Reset tata letak kontrol',
  touchModalBody:
    'Semua tombol kembali ke posisi dan ukuran awal. Saat bermain Anda dapat memindah, memperbesar, atau menyembunyikannya lewat tombol ⚙ di atas.',
  touchResetToast: 'Tata letak kontrol direset',
  reportModalTitle: 'Laporkan masalah di GitHub',
  reportModalBody1:
    'GitHub akan terbuka dengan data perangkat dan pengaturan Anda terisi otomatis. Jelaskan masalah yang terjadi lalu kirim.',
  reportModalBody2: 'Laporan bersifat publik dan tidak menyertakan file game atau save.',
  shareFile: 'Unduh laporan',
  openGitHub: 'Buka GitHub',
  copiedLog: 'Log disalin',
  copyFailed: 'Gagal menyalin log',
  folderVerifiedToast: (folder) => `Folder terverifikasi: ${folder}`,
  modsLoadedToast: (folder) => `Patch/mod dimuat dari ${folder}`,
  driverInstalledToast: (name) => `Driver terpasang: ${name}`,
  driverImportErrorToast: (err) => `Gagal impor: ${err}`,
  driverDeletedToast: (name) => `Driver dihapus: ${name}`,
  driverZipInvalid: 'Pilih file .zip format adrenotools.',
  folderMissingPrompt: 'Pilih folder pes18 untuk memeriksa default.xex dan file .cpk.',
  folderNoXex: (folder) => `Tidak ditemukan default.xex di ${folder}.`,
  folderWrongXex: (actual, expected) =>
    `default.xex tidak cocok dengan versi yang didukung (${actual} byte, seharusnya ${expected}).`,
  folderMissingFiles: (shown, extra) =>
    `File kurang: ${shown}${extra > 0 ? ` dan ${extra} lainnya` : ''}.`,
  driverAutoPrefix: 'Otomatis · ',
  driverPhoneName: 'bawaan perangkat',
  webEnvTag: 'Mode web · tanpa binary ARM64',
  webEnvDescPrefix: 'Binary hasil rekompilasi (',
  webEnvDescMiddle: ' / ',
  webEnvDescSuffix:
    ') dan renderer Vulkan hanya berjalan di Android ARM64. Di sini Anda bisa mengatur kontrol layar, transparansi, lari di tepi stik, dan patch.',
  stretchLabel: 'Layar penuh',
  fitLabel: '16:9 asli',
  gamepadConnected: 'Stik terhubung',
  backToLauncher: 'Kembali ke beranda',
  editorHint: 'Seret tombol untuk memindah · ketuk untuk memilih',
  editorSelected: 'dipilih',
  sizeMinus: 'Ukuran −',
  sizePlus: 'Ukuran +',
  toggleVisible: 'Tampil / mati',
  settings: 'Pengaturan',
  resetControlsTitle: 'Reset kontrol',
  resetControlsBody: 'Kembalikan posisi dan ukuran awal semua tombol kontrol?',
  exitGame: 'Keluar',
  fpsCounter: 'Penghitung FPS',
  floatingStick: 'Stik muncul di sentuhan',
  haptics: 'Getar saat tekan',
  hideWithGamepad: 'Sembunyikan tombol saat pakai stik',
  buttonOpacity: 'Transparansi semua kontrol',
  launchArgsTitle: 'Argumen peluncuran (libmain.so)',
  hiddenBadge: 'MATI',
  controlHints: {
    ls: 'GERAK',
    a: 'UMPAN / TEKAN',
    b: 'SILANG / TEKEL',
    x: 'TEMBAK / SAPU',
    y: 'TEROBOSAN',
    onetwo: 'LB+A',
    rb: 'LARI',
    rt: 'DRIBBLE',
    lb: 'GANTI',
    lt: 'MANUAL',
    rs: 'SKILL',
    r3: 'SKILL',
  },
  reportWhatHappened: 'Apa yang terjadi',
  reportWhatDoing: 'Apa yang sedang dilakukan',
  reportDevice: 'Perangkat',
  reportErrorLines: 'Baris error',
  reportNoErrors: '(tidak ada — mode web tanpa binary ARM64)',
  reportComplete: 'lengkap',
  reportOffSuffix: ' (nonaktif)',
  reportNone: '(tidak ada)',
  reportFullLogSummary: 'Log lengkap',
  optionTitles: {
    language: 'Bahasa game',
    resolution: 'Resolusi',
    fps: 'Target FPS',
    replay_fps: 'FPS replay gol',
    menu_ahead: 'Kelancaran menu (pilih klub)',
    pipeline_wait: 'Batas tunggu shader (ms)',
    aspect: 'Rasio layar',
    msaa: 'Anti-aliasing ekstra',
    fxaa: 'FXAA bawaan',
    upscale: 'Shader upscaling',
    rcas: 'Penajaman ekstra (RCAS)',
    aniso: 'Filter rumput (anisotropik)',
    aa_shader: 'Anti-aliasing shader',
    cores: 'Inti performa',
    show_fps: 'Penghitung FPS',
    log: 'Logging',
  },
  optionLabels: {
    language: [
      'Otomatis',
      'Spanyol LATAM · dengan mod',
      'Inggris',
      'Jerman',
      'Prancis',
      'Italia',
    ],
    resolution: [
      'Otomatis',
      '360p · paling ringan',
      '480p · ringan & stabil',
      '540p · beta (belum diuji)',
      '720p · asli (stabil)',
      '1080p · beta (berat)',
    ],
    fps: ['Hingga 60', '30 · hemat baterai & adem'],
    replay_fps: ['60 · tanpa drop replay', 'Otomatis 60/30', '30 · GPU ringan'],
    menu_ahead: ['Lancar · tanpa jeda menu', 'Ketat · asli (0 frame)'],
    pipeline_wait: [
      '0 ms · paling lancar (muncul bertahap)',
      '33 ms · cepat',
      '50 ms · seimbang',
      '100 ms · cegah lapangan kosong',
    ],
    aspect: ['16:9 asli', 'Layar penuh'],
    msaa: ['Mati', 'MSAA 2x', 'MSAA 4x'],
    fxaa: ['FXAA seperti konsol', 'Mati · lebih cepat'],
    upscale: [
      'Bilinear · paling ringan',
      'Bicubic · tajam',
      'FSR 1 Lite · ringan',
      'FSR 1 Full · EASU + RCAS',
      'MAKO Scaler · tajam',
    ],
    rcas: ['Mati', 'Halus (1.0)', 'Sedang (0.5)', 'Tajam (0.0)'],
    aniso: [
      'Bawaan game',
      '2x · ringan',
      '4x · seimbang',
      '8x · rumput HD',
      '16x · maksimal (berat)',
    ],
    aa_shader: ['Mati · paling cepat', 'FXAA · ringan', 'SMAA · kualitas tinggi (berat)'],
    cores: ['Hanya core cepat', 'Biar Android atur'],
    show_fps: ['Sembunyi', 'Tampil'],
    log: ['Normal', 'Detail', 'Mati'],
  },
  uiLangLabel: 'Bahasa antarmuka',
  preset845Row: 'Snapdragon 845 (720p asli)',
  preset845Action: 'Terapkan',
  preset845Toast: 'Preset SD845 aktif: 720p asli, replay otomatis, FXAA/MSAA mati. Jika berat, turun ke 480p.',
  btnPatch: 'Patch',
  btnControls: 'Kontrol',
  patchModalTitle: (folder) => `Patch · ${folder}`,
  patchHint: 'Aktifkan atau matikan folder patch .cpk tanpa mengubah file asli game.',
  patchCountLabel: (on, total) => `${on}/${total} aktif`,
  controlsModalTitle: 'Kontrol',
  showControlsLabel: 'Tampilkan tombol layar',
  sprintOnEdgeLabel: 'Lari di tepi stik',
  sprintOnEdgeDesc:
    'Geser melewati tepi stik dan tahan untuk lari (di dalam tepi tidak pernah lari, jadi menu tidak melompat). Mati = pakai tombol RB.',
  sprintOnEdgeShortOn: 'Nyala: lewat tepi = lari',
  sprintOnEdgeShortOff: 'Mati: pakai RB',
  touchWithGamepadLabel: 'Sentuh + stik bersamaan',
  touchWithGamepadDesc:
    'Mati = tombol hilang saat stik dipakai dan muncul lagi saat layar disentuh.',
  allButtonsOpacity: 'Transparansi semua tombol',
  editLayoutBtn: 'Atur kontrol',
  sprintEdgeBadge: 'LARI',
  navHome: 'Beranda',
  navSettings: 'Pengaturan',
  navControls: 'Kontrol',
  navPatch: 'Patch',
  navGameFiles: 'File game',
  navGpu: 'Driver GPU',
  navReport: 'Laporan',
  homeNoFolderTitle: 'Belum ada folder game',
  homeNoFolderSub: 'Ketuk untuk memilih folder pes18',
  homeReadyTitle: 'Folder game siap',
  homeConfigTitle: 'Profil aktif',
  homeMissingStatus: 'File game tidak ditemukan',
  homeReadyStatus: 'Siap dimainkan',
  colorPanelTitle: 'Warna gambar',
  colorDefaultBtn: 'BAWAAN',
  colorDoneBtn: 'SELESAI',
  colorBrightness: 'Kecerahan',
  colorContrast: 'Kontras',
  colorSaturation: 'Saturasi',
  colorOpenBtn: 'Warna gambar',
  patchesTitle: 'Patch',
  patchesSubtitle: 'Kelola patch terpasang dan update Patch 1.05.02',
  masterSwitchTitle: 'Saklar Utama Patch',
  masterSwitchDesc: 'Aktifkan atau matikan sementara semua patch terpasang tanpa menghapusnya.',
  patchEnabledBtn: 'Aktif',
  patchDisabledBtn: 'Mati',
  patch105Title: 'Game Patch 1.05.02',
  patch105Missing: 'Aktif: 1.00 — Impor file update untuk upgrade ke 1.05.02.',
  patch105FoundOn: 'Terdeteksi: file update 1.05 ditemukan di daftar patch.',
  patch105FoundOff: 'Patch 1.05 terdeteksi (dimatikan saklar utama).',
  patch105ManageBtn: 'Kelola Patch 1.05',
  importPatchTitle: 'Impor Patch Hasil Ekstrak',
  importPatchDesc:
    'Setelah ekstrak patch pakai ZArchiver, pilih file patch (.cpk, DpFileList.bin, EDIT, atau file Xbox) atau folder, lalu ketuk Tambah Patch.',
  addPatchFileBtn: 'Tambah File Patch',
  addPatchFolderBtn: 'Tambah Folder Patch',
  installedPatchesTitle: (count) => `Patch Terpasang (${count})`,
  installedPatchesEmpty:
    "Belum ada patch terpasang. Gunakan 'Tambah File Patch' untuk memilih patch hasil ekstrak.",
  installedPatchesSummary: (active, total, folder) => `${active} dari ${total} aktif · ${folder}`,
  managePatchesBtn: 'Kelola Patch',
  patchFileAddedToast: (name) => `Patch ditambahkan: ${name}`,
  controlsGuideBtn: 'Panduan Kontrol Lengkap — PES 2018',
  controlsGuideTitle: 'Panduan Kontrol Lengkap — PES 2018',
  controlsGuideClose: 'Mengerti — Tutup',
  controlsGuideItems: [
    { badge: 'A', color: '#10F0A0', title: 'Umpan / Tekan', desc: 'Umpan pendek saat menyerang · Tekan lawan' },
    { badge: 'B', color: '#FF4D6D', title: 'Umpan Silang / Tekel', desc: 'Umpan lambung & silang · Tekel luncur' },
    { badge: 'X', color: '#38BDF8', title: 'Tembak / Sapu', desc: 'Tendang ke gawang · Buang bola di belakang' },
    { badge: 'Y', color: '#FACC15', title: 'Umpan Terobosan', desc: 'Umpan ke ruang kosong · Majukan kiper' },
    { badge: 'LB', color: '#3B82F6', title: 'Ganti Pemain', desc: 'Ganti kursor cepat ke pemain terdekat' },
    { badge: 'RB', color: '#F43F5E', title: 'Lari Cepat', desc: 'Lari cepat (atau dorong stik kiri ke tepi)' },
    { badge: 'RT', color: '#22D3EE', title: 'Dribble Halus', desc: 'Kontrol bola dekat dengan stik kiri' },
    { badge: 'LT', color: '#60A5FA', title: 'Arah Manual', desc: 'Arah umpan & tembakan manual penuh' },
    { badge: 'R3', color: '#A78BFA', title: 'Trik Skill', desc: 'Skill & goce individu dengan stik kanan' },
    { badge: '▲▼', color: '#FBBF24', title: 'Mentalitas Tim', desc: 'Ganti cepat dari Bertahan ke Menyerang' },
  ],
};

export const I18N: Record<UiLang, TranslationStrings> = { es: ES, en: EN, id: ID };

export function getStrings(lang: UiLang): TranslationStrings {
  return I18N[lang];
}
