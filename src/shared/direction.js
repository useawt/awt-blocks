/**
 * Reading direction, for the blocks' view scripts.
 */

/**
 * Whether an element is laid out from right to left: what comes next is on its
 * left, and "start" is its right side.
 *
 * @param {HTMLElement} el Any element of the page.
 * @return {boolean} True inside a right-to-left page or part of a page.
 */
export function isRightToLeft( el ) {
	return (
		el.ownerDocument.defaultView.getComputedStyle( el ).direction === 'rtl'
	);
}
