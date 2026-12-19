/**
 * Keep a click on an editable form label in the label.
 *
 * The form field blocks draw their label in the editor the way the page does:
 * a `<label for>` tied to the field's input, so the preview input has its
 * accessible name. A browser hands a click on a label to the control it labels,
 * though, and the label text is also what the author edits. So clicking a Text
 * input's "Label" or a Checkbox's text to change it put the caret in the
 * preview input (or ticked the box) and the typing went nowhere. Found
 * 2026-12-19 by clicking into every AWT text field; WordPress 7.1 and 7.2 both
 * did it, in Chromium and WebKit. Earlier tests moved the caret with a script,
 * which never clicks, so nothing caught it.
 *
 * Cancelling the click stops only that hand-off. The caret is placed on mouse
 * down, before the click, so it lands in the text where the author clicked,
 * and the `for` link stays for screen readers.
 *
 * @param {MouseEvent} event The click on the label or on the text inside it.
 */
export function keepClickInLabel( event ) {
	event.preventDefault();
}
