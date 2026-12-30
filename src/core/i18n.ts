import type { OptionKey } from './gameOptions';

export type UiLang = 'es' | 'en';

const UI_LANG_KEY = 'pes18_ui_lang';

export function loadUiLang(): UiLang {
  try {
    const v = localStorage.getItem(UI_LANG_KEY);
    return v === 'en' ? 'en' : 'es';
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
    a: 'PASE',
    b: 'CENTRO',
    x: 'TIRO',
    y: 'HUECO',
    rb: 'CORRER',
    lb: 'CAMBIAR',
    rs: 'REGATE',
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
    aspect: 'Imagen',
    msaa: 'Suavizado extra',
    fxaa: 'Suavizado del juego',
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
      '480p · rápida',
      '540p',
      '720p · la original',
      '1080p · la más nítida',
    ],
    fps: ['Hasta 60', '30 · menos calor y batería'],
    replay_fps: ['60 · sin bajón en replay', 'Automático 60/30', '30 · GPU lenta'],
    aspect: ['16:9 original', 'Toda la pantalla'],
    msaa: ['Desactivado', 'MSAA 2x', 'MSAA 4x'],
    fxaa: ['FXAA, como en la consola', 'Desactivado · más rápido'],
    cores: ['Solo los rápidos', 'Los que decida Android'],
    show_fps: ['Oculto', 'Visible'],
    log: ['Normal', 'Detallado', 'Desactivado'],
  },
  uiLangLabel: 'Idioma de la interfaz',
  preset845Row: 'Snapdragon 845 (1080p 60)',
  preset845Action: 'Aplicar',
  preset845Toast: 'Ajustes Snapdragon 845 aplicados: 1080p, 60 FPS, FXAA/MSAA off, Turnip y replay 60',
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
    a: 'PASS',
    b: 'CROSS',
    x: 'SHOOT',
    y: 'THROUGH',
    rb: 'SPRINT',
    lb: 'SWITCH',
    rs: 'DRIBBLE',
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
    aspect: 'Aspect ratio',
    msaa: 'Extra anti-aliasing',
    fxaa: 'In-game anti-aliasing',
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
      '480p · fast',
      '540p',
      '720p · original',
      '1080p · sharpest',
    ],
    fps: ['Up to 60', '30 · less heat and battery'],
    replay_fps: ['60 · no replay drop', 'Auto 60/30', '30 · slower GPU'],
    aspect: ['Original 16:9', 'Full screen'],
    msaa: ['Off', 'MSAA 2x', 'MSAA 4x'],
    fxaa: ['FXAA, like console', 'Off · faster'],
    cores: ['Fast cores only', 'Let Android decide'],
    show_fps: ['Hidden', 'Visible'],
    log: ['Normal', 'Verbose', 'Off'],
  },
  uiLangLabel: 'Interface language',
  preset845Row: 'Snapdragon 845 (1080p 60)',
  preset845Action: 'Apply',
  preset845Toast: 'Snapdragon 845 preset applied: 1080p, 60 FPS, FXAA/MSAA off, Turnip, replay 60',
};

export const I18N: Record<UiLang, TranslationStrings> = { es: ES, en: EN };

export function getStrings(lang: UiLang): TranslationStrings {
  return I18N[lang];
}
