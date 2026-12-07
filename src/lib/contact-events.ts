export const OPEN_CONTACT_EVENT = 'openContact';

/**
 * Decouples the many "문의하기" triggers from the drawer instance without
 * threading a callback through every section. Safe to call from event
 * handlers only (it touches `window`).
 */
export function openContactDrawer(): void {
  window.dispatchEvent(new Event(OPEN_CONTACT_EVENT));
}
