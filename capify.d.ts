// Type definitions for Capify.js v1.2
// phloxcz/capify

export as namespace Capify;

/** Built-in theme names. Custom themes registered via registerTheme() use string. */
export type ThemeName = 'default' | 'bootstrap' | 'tailwind' | (string & {});

/** Dark mode strategy. */
export type DarkMode = 'auto' | 'light' | 'dark';

/** Dialog variant. */
export type Variant = 'dialog' | 'popover';

/** Popover placement — vertical axis + horizontal alignment. */
export type Placement = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/**
 * CSS class overrides — keys are slot names defined by each theme.
 * Use `getThemeClasses(name)` to discover available slots.
 */
export type ClassOverrides = Record<string, string>;

/** Global configuration options (passed to `config()`). */
export interface CapifyConfig {
  /** Theme to use. @default 'default' */
  theme?: ThemeName;
  /** Show as modal with blur backdrop. @default true */
  modal?: boolean;
  /** Dark mode strategy. @default 'auto' */
  darkMode?: DarkMode;
  /** OK button label. @default 'OK' */
  okText?: string;
  /** Cancel button label. @default 'Cancel' */
  cancelText?: string;
  /** Animation duration in ms. @default 200 */
  animationDuration?: number;
  /** CSS z-index. @default 10000 */
  zIndex?: number;
  /** Close when clicking on overlay. @default true */
  closeOnOverlay?: boolean;
  /** Close when pressing Escape. @default true */
  closeOnEscape?: boolean;
  /** CSS class overrides for theme slots. */
  classes?: ClassOverrides;
  /** Backdrop blur amount in px. 0 = no blur. @default 6 */
  overlayBlur?: number;
  /**
   * Custom overlay background color.
   * @example 'rgba(0,0,0,.7)' — darker overlay
   * @example 'rgba(255,255,255,.3)' — light frosted overlay
   */
  overlayBg?: string | null;
  /**
   * Custom CSS backdrop-filter value. Overrides overlayBlur when set.
   * @example 'blur(10px) brightness(.8)' — blur + darken
   * @example 'blur(2px) saturate(0.5)' — blur + desaturate
   * @example 'none' — no filter
   */
  overlayFilter?: string | null;
  /** Display variant. @default 'dialog' */
  variant?: Variant;
  /** Anchor element for popover variant. */
  anchor?: HTMLElement | null;
  /** Popover placement relative to anchor. @default 'bottom-left' */
  placement?: Placement;
  /**
   * When true, title/message are inserted as raw HTML instead of being escaped.
   * Only enable for trusted content — this is an XSS risk with untrusted input.
   * @default false
   */
  html?: boolean;
}

/** Per-call options — extends global config with a dialog title. */
export interface DialogOptions extends CapifyConfig {
  /** Dialog title (shown above the message). */
  title?: string;
}

/**
 * Custom theme renderer.
 * Implement this interface and pass to `registerTheme()`.
 */
export interface ThemeRenderer {
  /** Default CSS classes for each named slot. */
  classes: Record<string, string>;
  /** CSS class(es) applied to the `.cap-dialog` wrapper element. */
  dialogClass?: string;
  /** Called on the overlay element — add classes, attributes, etc. */
  wrap(overlayEl: HTMLElement): void;
  /**
   * Return the inner HTML of the dialog.
   * @param title   - Title string (escaped unless `html` is true; may be empty)
   * @param message - Message string (escaped unless `html` is true)
   * @param type    - Dialog type
   * @param cls     - Class resolver: `cls('slotName')` → resolved class string
   * @param html    - When true, `title`/`message` are raw HTML and must not be re-escaped
   */
  dialog(
    title: string,
    message: string,
    type: 'alert' | 'confirm' | 'prompt',
    cls: (slot: string) => string,
    html?: boolean
  ): string;
  /**
   * Return the inner HTML of the loading dialog (no title, no buttons).
   * @param content - Content string (raw HTML unless `html` is false)
   * @param cls     - Class resolver: `cls('slotName')` → resolved class string
   * @param html    - When true (the default for `loading()`), `content` is raw HTML and must not be re-escaped
   */
  loading?(
    content: string,
    cls: (slot: string) => string,
    html?: boolean
  ): string;
}

/** Options for `loading()`. */
export interface LoadingOptions extends Omit<CapifyConfig, 'closeOnOverlay' | 'closeOnEscape' | 'html'> {
  /** Close when clicking on overlay. @default false */
  closeOnOverlay?: boolean;
  /** Close when pressing Escape. @default false */
  closeOnEscape?: boolean;
  /**
   * When true (the default), content is inserted as raw HTML instead of being escaped —
   * loading dialogs exist to show custom markup (spinners, progress bars, ...).
   * Set to `false` to escape untrusted content.
   * @default true
   */
  html?: boolean;
}

/** Handle returned by `loading()` for programmatic control. */
export interface LoadingHandle {
  /** Close the loading dialog immediately. */
  close(): void;
  /** Replace the dialog's content. */
  update(content: string): void;
}

/** Notification position. */
export type NotifyPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

/** Notification type (affects accent color). */
export type NotifyType = 'info' | 'success' | 'warning' | 'error';

/** Options for `notify()`. */
export interface NotifyOptions {
  /** Position on screen. @default 'top-right' */
  position?: NotifyPosition;
  /** Auto-dismiss after ms. 0 = manual close only. @default 4000 */
  duration?: number;
  /** Notification type — sets accent color. @default 'info' */
  type?: NotifyType;
  /** Optional title (bold, above message). */
  title?: string;
  /** Show close button. @default true */
  closable?: boolean;
  /** Max width in px. @default 380 */
  maxWidth?: number;
  /** Show progress bar for auto-dismiss timer. @default true */
  showProgress?: boolean;
  /** Theme override. @default uses global config theme */
  theme?: ThemeName;
  /** Dark mode override. */
  darkMode?: DarkMode;
  /** Animation duration in ms. */
  animationDuration?: number;
  /** CSS z-index. */
  zIndex?: number;
  /** CSS class overrides for notify slots. */
  classes?: ClassOverrides;
  /**
   * When true, title/message are inserted as raw HTML instead of being escaped.
   * Only enable for trusted content — this is an XSS risk with untrusted input.
   * @default false
   */
  html?: boolean;
}

/** Handle returned by `notify()` for programmatic control. */
export interface NotifyHandle {
  /** Close the notification immediately. */
  close(): void;
}

/**
 * Show a notification toast.
 * Notifications stack automatically per position.
 */
export function notify(message: string, options?: NotifyOptions): NotifyHandle;

/**
 * Show an alert dialog.
 * Resolves when the user clicks OK.
 */
export function alert(message: string, options?: DialogOptions): Promise<true>;

/**
 * Show a confirm dialog.
 * Resolves with `true` (OK) or `false` (Cancel).
 */
export function confirm(message: string, options?: DialogOptions): Promise<boolean>;

/**
 * Show a prompt dialog.
 * Resolves with the input string (OK) or `null` (Cancel).
 */
export function prompt(message: string, options?: DialogOptions): Promise<string | null>;

/**
 * Show a loading dialog — same visual style as alert/confirm/prompt, but
 * with no buttons and no input. Displays arbitrary HTML content and must
 * be closed programmatically via the returned handle's `close()`.
 */
export function loading(content: string, options?: LoadingOptions): LoadingHandle;

/**
 * Set global configuration defaults.
 */
export function config(options: CapifyConfig): void;

/**
 * Register a custom theme.
 */
export function registerTheme(name: string, renderer: ThemeRenderer): void;

/**
 * Get the default CSS class map for a built-in or registered theme.
 * Returns `null` if the theme doesn't exist.
 */
export function getThemeClasses(name: ThemeName): Record<string, string> | null;

/**
 * Reset all configuration to factory defaults.
 */
export function reset(): void;
