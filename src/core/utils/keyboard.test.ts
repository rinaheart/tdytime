import { describe, it, expect, afterEach } from 'vitest';
import { isArrowWeekNavigationBlocked } from './keyboard';

describe('isArrowWeekNavigationBlocked', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('allows plain ArrowLeft/ArrowRight when no input, tablist, or modal is active', () => {
        const event = new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true });
        expect(isArrowWeekNavigationBlocked(event)).toBe(false);
    });

    it('blocks when modifier keys, composing, or defaultPrevented are set', () => {
        expect(isArrowWeekNavigationBlocked(new KeyboardEvent('keydown', { key: 'ArrowLeft', ctrlKey: true }))).toBe(true);
        expect(isArrowWeekNavigationBlocked(new KeyboardEvent('keydown', { key: 'ArrowLeft', metaKey: true }))).toBe(true);
        expect(isArrowWeekNavigationBlocked(new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true }))).toBe(true);
        expect(isArrowWeekNavigationBlocked(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true }))).toBe(true);
        expect(isArrowWeekNavigationBlocked(new KeyboardEvent('keydown', { key: 'ArrowLeft', isComposing: true }))).toBe(true);

        const prevented = new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true });
        prevented.preventDefault();
        expect(isArrowWeekNavigationBlocked(prevented)).toBe(true);
    });

    it('blocks when focus or target is inside form inputs or contenteditable', () => {
        const input = document.createElement('input');
        document.body.appendChild(input);
        input.focus();
        expect(isArrowWeekNavigationBlocked(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))).toBe(true);

        const textarea = document.createElement('textarea');
        document.body.appendChild(textarea);
        textarea.focus();
        expect(isArrowWeekNavigationBlocked(new KeyboardEvent('keydown', { key: 'ArrowRight' }))).toBe(true);

        const select = document.createElement('select');
        document.body.appendChild(select);
        select.focus();
        expect(isArrowWeekNavigationBlocked(new KeyboardEvent('keydown', { key: 'ArrowRight' }))).toBe(true);

        const editable = document.createElement('div');
        editable.setAttribute('contenteditable', 'true');
        document.body.appendChild(editable);
        const editableEvent = new KeyboardEvent('keydown', { key: 'ArrowLeft' });
        Object.defineProperty(editableEvent, 'target', { value: editable });
        expect(isArrowWeekNavigationBlocked(editableEvent)).toBe(true);
    });

    it('blocks when focus is on WAI-ARIA arrow controls (tablist/tab/slider) or when an aria-modal dialog is open', () => {
        const tablist = document.createElement('div');
        tablist.setAttribute('role', 'tablist');
        const tab = document.createElement('button');
        tab.setAttribute('role', 'tab');
        tablist.appendChild(tab);
        document.body.appendChild(tablist);
        tab.focus();
        expect(isArrowWeekNavigationBlocked(new KeyboardEvent('keydown', { key: 'ArrowRight' }))).toBe(true);

        tab.blur();
        tablist.remove();

        const modal = document.createElement('div');
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        document.body.appendChild(modal);
        expect(isArrowWeekNavigationBlocked(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))).toBe(true);
    });
});
