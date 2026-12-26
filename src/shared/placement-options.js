/**
 * Where a Tooltip or a Toggletip opens beside its trigger. "Start" and "end"
 * follow the reading direction.
 */

import { __ } from '@wordpress/i18n';

export const PLACEMENT_OPTIONS = [
	{ label: __( 'Top', 'awt-blocks' ), value: 'top' },
	{ label: __( 'Top start', 'awt-blocks' ), value: 'top-start' },
	{ label: __( 'Top end', 'awt-blocks' ), value: 'top-end' },
	{ label: __( 'Bottom', 'awt-blocks' ), value: 'bottom' },
	{ label: __( 'Bottom start', 'awt-blocks' ), value: 'bottom-start' },
	{ label: __( 'Bottom end', 'awt-blocks' ), value: 'bottom-end' },
	{ label: __( 'Left', 'awt-blocks' ), value: 'left' },
	{ label: __( 'Right', 'awt-blocks' ), value: 'right' },
];
