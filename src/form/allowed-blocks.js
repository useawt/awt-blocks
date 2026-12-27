/**
 * What a Form may hold, and what a Details inside it may hold.
 */

import { addFilter } from '@wordpress/hooks';

// Every field block, the button, and a little text. Text area, Password
// input, Select and Dropdown were missing until 2026-12-22, Tile group until
// 2026-12-26, and Details and Toggletip, for help with a field, until
// 2026-12-27, so the editor refused to put them in a form.
export const ALLOWED = [
	'awt/text-input',
	'awt/text-area',
	'awt/password-input',
	'awt/select',
	'awt/dropdown',
	'awt/checkbox',
	'awt/radio-button-group',
	'awt/tile-group',
	'awt/toggle',
	'awt/button',
	'awt/toggletip',
	'core/details',
	'core/paragraph',
	'core/heading',
];

// Help text can also have these.
const ALSO_IN_DETAILS = [ 'awt/link', 'awt/list', 'core/list', 'core/image' ];

/**
 * WordPress's Details takes any block, so through it a Form could get what
 * its own list keeps out. The worst is another form (Form, Search, Log
 * in/out): the browser ends the outer form where the inner one ends, and the
 * fields and the button after it no longer belong to it.
 *
 * WordPress calls the filter unstable and uses it for its own blocks. Without
 * it, a Details in a Form would take any block again and nothing else changes.
 */
addFilter(
	'blockEditor.__unstableCanInsertBlockType',
	'awt/form-details',
	( canInsert, blockType, rootClientId, selectors ) => {
		if (
			! canInsert ||
			! rootClientId ||
			! selectors ||
			ALLOWED.includes( blockType.name ) ||
			ALSO_IN_DETAILS.includes( blockType.name ) ||
			selectors.getBlock( rootClientId )?.name !== 'core/details'
		) {
			return canInsert;
		}
		return (
			selectors.getBlockParentsByBlockName( rootClientId, 'awt/form' )
				.length === 0
		);
	}
);
