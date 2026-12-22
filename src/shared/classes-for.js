/**
 * The classes a block's editor preview puts on its markup, asked of the
 * active design system the way render.php asks `classes_for()`.
 *
 * `classesFor( component, variants )` answers with Carbon's classes, the same
 * ones the theme's `inc/design-system/carbon.php` gives the published page,
 * then passes them through the `awt.classesFor` filter (`@wordpress/hooks`)
 * with the component and the variants, so another design system can answer
 * instead. The variants are the ones render.php passes; a preview may add
 * editor-only ones, named in each mapper below.
 *
 * Each Carbon mapper is a function named `carbon` + the component in
 * PascalCase: the class parity check (scripts/check-class-parity.js) reads
 * that function as the editor side of the component, as it reads
 * `classes_<component>()` in carbon.php for the page side.
 */

import { applyFilters } from '@wordpress/hooks';

const BUTTON_KINDS = [
	'primary',
	'secondary',
	'tertiary',
	'ghost',
	'danger',
	'danger--tertiary',
	'danger--ghost',
];
const BUTTON_SIZES = [ 'sm', 'md', 'lg', 'xl', '2xl' ];

/**
 * Carbon's Button classes, as `classes_button()` in carbon.php: a kind or
 * size Carbon does not have draws as primary and large. Editor only:
 * `disabled`, since the preview is never a disabled element.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonButton( v ) {
	if ( v.element === 'icon' ) {
		return 'cds--btn__icon';
	}
	const kind = BUTTON_KINDS.includes( v.kind ) ? v.kind : 'primary';
	const size = BUTTON_SIZES.includes( v.size ) ? v.size : 'lg';
	return [
		'cds--btn',
		`cds--btn--${ kind }`,
		`cds--btn--${ size }`,
		v.expressive ? 'cds--btn--expressive' : null,
		v.icon_only ? 'cds--btn--icon-only' : null,
		`cds--layout--size-${ size }`,
		v.disabled ? 'cds--btn--disabled' : null,
	]
		.filter( Boolean )
		.join( ' ' );
}

const CARBON = {
	button: carbonButton,
};

/**
 * Classes for one element of a component's preview.
 *
 * @param {string} component Component name, such as 'button'.
 * @param {Object} variants  Variants, as render.php passes them.
 * @return {string} Space-separated classes.
 */
export default function classesFor( component, variants = {} ) {
	const own = CARBON[ component ] ? CARBON[ component ]( variants ) : '';
	const result = applyFilters( 'awt.classesFor', own, component, variants );
	return typeof result === 'string' ? result : own;
}
