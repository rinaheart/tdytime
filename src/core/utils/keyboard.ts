/**
 * Keyboard Navigation Guards — TdyTime
 * Shared helpers to ensure global ArrowLeft/ArrowRight week shortcuts never hijack
 * typing, select controls, tablists, or open modal dialogs.
 */

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'OPTION']);
const NATIVE_ARROW_ROLES = new Set([
    'textbox',
    'slider',
    'spinbutton',
    'tablist',
    'tab',
    'menu',
    'menubar',
    'listbox',
    'combobox',
    'radiogroup',
]);

const isEditableOrInteractiveElement = (el: Element | null): boolean => {
    if (!el) return false;

    if (EDITABLE_TAGS.has(el.tagName)) return true;

    const htmlEl = el as HTMLElement;
    if (htmlEl.isContentEditable) return true;
    const contentEditableAttr = el.getAttribute?.('contenteditable');
    if (contentEditableAttr === '' || contentEditableAttr === 'true') return true;

    if (typeof el.closest === 'function') {
        if (el.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) {
            return true;
        }
        const roleAncestor = el.closest('[role]');
        if (roleAncestor) {
            const role = roleAncestor.getAttribute('role');
            if (role && NATIVE_ARROW_ROLES.has(role)) return true;
        }
    }

    return false;
};

export const isArrowWeekNavigationBlocked = (e: KeyboardEvent): boolean => {
    if (e.defaultPrevented || e.isComposing) return true;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return true;

    if (typeof document !== 'undefined') {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
            return true;
        }
        if (isEditableOrInteractiveElement(document.activeElement)) {
            return true;
        }
    }

    const targetEl = e.target instanceof Element ? e.target : null;
    if (isEditableOrInteractiveElement(targetEl)) {
        return true;
    }

    return false;
};
