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

/**
 * Carbon's Text input classes, as `classes_text_input()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonTextInput( v ) {
	const join = ( list ) => list.filter( Boolean ).join( ' ' );
	switch ( v.element ) {
		case 'outer-wrapper':
			return 'cds--text-input__field-outer-wrapper';
		case 'icon':
			return ! v.invalid && v.warn
				? 'cds--text-input__invalid-icon cds--text-input__invalid-icon--warning'
				: 'cds--text-input__invalid-icon';
		case 'message':
			return 'cds--form-requirement';
		case 'helper':
			return 'cds--form__helper-text';
		case 'field-wrapper':
			return join( [
				'cds--text-input__field-wrapper',
				v.invalid && 'cds--text-input__field-wrapper--invalid',
				v.warn && 'cds--text-input__field-wrapper--warning',
			] );
		case 'input': {
			const size = String( v.size ?? 'md' );
			return join( [
				'cds--text-input',
				size !== '' && `cds--text-input--${ size }`,
				v.invalid && 'cds--text-input--invalid',
				v.warn && 'cds--text-input--warning',
				[ 'sm', 'md', 'lg' ].includes( size ) &&
					`cds--layout--size-${ size }`,
			] );
		}
		case 'label':
			return join( [
				'cds--label',
				v.inline && 'cds--label--inline',
				v.hideLabel && 'cds--visually-hidden',
			] );
		default:
			return join( [
				'cds--form-item cds--text-input-wrapper',
				v.inline && 'cds--text-input-wrapper--inline',
				v.readonly && 'cds--text-input-wrapper--readonly',
				v.fluid && 'cds--text-input--fluid',
			] );
	}
}

/**
 * Carbon's Text area classes, as `classes_text_area()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonTextArea( v ) {
	const join = ( list ) => list.filter( Boolean ).join( ' ' );
	switch ( v.element ) {
		case 'icon':
			return ! v.invalid && v.warn
				? 'cds--text-area__invalid-icon cds--text-area__invalid-icon--warning'
				: 'cds--text-area__invalid-icon';
		case 'message':
			return 'cds--form-requirement';
		case 'helper':
			return 'cds--form__helper-text';
		case 'inner-wrapper':
			return join( [
				'cds--text-area__wrapper',
				v.invalid && 'cds--text-area__wrapper--invalid',
				v.warn && 'cds--text-area__wrapper--warn',
			] );
		case 'textarea':
			return join( [
				'cds--text-area',
				v.invalid && 'cds--text-area--invalid',
				v.warn && 'cds--text-area--warn',
			] );
		case 'label':
			return join( [
				'cds--label',
				v.hideLabel && 'cds--visually-hidden',
			] );
		default:
			return join( [
				'cds--form-item cds--text-area-wrapper',
				v.readonly && 'cds--text-area-wrapper--readonly',
			] );
	}
}

/**
 * Carbon's Select classes, as `classes_select()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonSelect( v ) {
	const join = ( list ) => list.filter( Boolean ).join( ' ' );
	switch ( v.element ) {
		case 'inner-wrapper':
			return 'cds--select-input__wrapper';
		case 'chevron':
			return 'cds--select__arrow';
		case 'icon':
			return 'cds--select__invalid-icon';
		case 'message':
			return 'cds--form-requirement';
		case 'helper':
			return 'cds--form__helper-text';
		case 'input': {
			const size = String( v.size ?? 'md' );
			return join( [
				`cds--select-input cds--select-input--${ size }`,
				v.invalid && 'cds--select-input--invalid',
				[ 'sm', 'md', 'lg' ].includes( size ) &&
					`cds--layout--size-${ size }`,
			] );
		}
		case 'label':
			return join( [
				'cds--label',
				v.hideLabel && 'cds--visually-hidden',
			] );
		default:
			return join( [
				'cds--form-item cds--select',
				v.invalid && 'cds--select--invalid',
			] );
	}
}

/**
 * Carbon's Password input classes, as `classes_password_input()` in
 * carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonPasswordInput( v ) {
	const join = ( list ) => list.filter( Boolean ).join( ' ' );
	switch ( v.element ) {
		case 'outer-wrapper':
			return 'cds--text-input__field-outer-wrapper';
		case 'toggle':
			return 'cds--text-input--password__visibility__toggle';
		case 'message':
			return 'cds--form-requirement';
		case 'helper':
			return 'cds--form__helper-text';
		case 'field-wrapper':
			return join( [
				'cds--text-input__field-wrapper',
				v.invalid && 'cds--text-input__field-wrapper--invalid',
				v.warn && 'cds--text-input__field-wrapper--warning',
			] );
		case 'input': {
			const size = String( v.size ?? 'md' );
			return join( [
				'cds--text-input',
				size !== '' && `cds--text-input--${ size }`,
				v.invalid && 'cds--text-input--invalid',
				v.warn && 'cds--text-input--warning',
				'cds--password-input',
				[ 'sm', 'md', 'lg' ].includes( size ) &&
					`cds--layout--size-${ size }`,
			] );
		}
		case 'label':
			return join( [
				'cds--label',
				v.hideLabel && 'cds--visually-hidden',
			] );
		default:
			return 'cds--form-item cds--text-input-wrapper cds--password-input-wrapper';
	}
}

/**
 * Carbon's Checkbox classes, as `classes_checkbox()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonCheckbox( v ) {
	switch ( v.element ) {
		case 'input':
			return 'cds--checkbox';
		case 'label':
			return 'cds--checkbox-label';
		case 'label-text':
			return 'cds--checkbox-label-text';
		case 'helper-text':
			return 'cds--form__helper-text';
		case 'requirement':
			return 'cds--form-requirement';
		case 'validation':
			return 'cds--checkbox__validation-msg';
		case 'icon':
			return 'cds--checkbox__invalid-icon';
		default:
			return (
				'cds--form-item cds--checkbox-wrapper' +
				( v.invalid ? ' cds--checkbox-wrapper--invalid' : '' )
			);
	}
}

/**
 * Carbon's Radio button classes, for both the group and its buttons, as
 * `classes_radio()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonRadio( v ) {
	switch ( v.element ) {
		case 'group-root': {
			const orientation = v.orientation ?? 'horizontal';
			const labelPosition = v.label_position ?? 'right';
			return (
				'cds--radio-button-group' +
				` cds--radio-button-group--${ orientation }` +
				` cds--radio-button-group--label-${ labelPosition }` +
				( v.invalid ? ' cds--radio-button-group--invalid' : '' )
			);
		}
		case 'group-legend':
			return 'cds--label';
		case 'group-helper':
			return 'cds--form__helper-text';
		case 'group-error':
			return 'cds--form-requirement';
		case 'group-validation':
			return 'cds--radio-button__validation-msg';
		case 'group-icon':
			return 'cds--radio-button__invalid-icon';
		case 'button-wrapper':
			return 'cds--radio-button-wrapper';
		case 'button-input':
			return 'cds--radio-button';
		case 'button-label':
			return 'cds--radio-button__label';
		case 'button-appearance':
			return 'cds--radio-button__appearance';
		case 'button-label-text':
			return 'cds--radio-button__label-text';
		default:
			return 'cds--radio-button-group';
	}
}

const CARBON = {
	button: carbonButton,
	'text-input': carbonTextInput,
	'text-area': carbonTextArea,
	select: carbonSelect,
	'password-input': carbonPasswordInput,
	checkbox: carbonCheckbox,
	radio: carbonRadio,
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
