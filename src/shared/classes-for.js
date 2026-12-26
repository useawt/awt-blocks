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
	switch ( v.element ) {
		case 'icon':
			return 'cds--btn__icon';
		default: {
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
	}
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

/**
 * Carbon's Skip link class, as `classes_skip_link()` in carbon.php.
 *
 * @return {string} Classes.
 */
function carbonSkipLink() {
	return 'cds--skip-to-content';
}

/**
 * Carbon's Header brand classes, as `classes_header_brand()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonHeaderBrand( v ) {
	switch ( v.element ) {
		case 'prefix':
			return 'cds--header__name--prefix';
		case 'name-text':
			return 'cds--header__name--text';
		case 'logo':
			return 'cds--header__logo';
		case 'logo-light':
			return 'cds--header__logo cds--header__logo--light';
		case 'logo-dark':
			return 'cds--header__logo cds--header__logo--dark';
		default:
			return 'cds--header__name';
	}
}

/**
 * Carbon's Header navigation classes, for the nav, its items and its
 * submenus, as `classes_header_nav()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonHeaderNav( v ) {
	switch ( v.element ) {
		case 'item':
			return '';
		case 'menu-bar':
			return 'cds--header__menu-bar';
		case 'menu-item':
			return (
				'cds--header__menu-item' +
				( v.isActive ? ' cds--header__menu-item--current' : '' )
			);
		case 'submenu':
			return 'cds--header__submenu';
		case 'menu-title':
			return 'cds--header__menu-item cds--header__menu-title';
		case 'menu':
			return 'cds--header__menu';
		case 'menu-arrow':
			return 'cds--header__menu-arrow';
		case 'trigger':
			return 'cds--header__action cds--header__menu-trigger cds--header__menu-toggle cds--header__menu-toggle__hidden';
		default:
			return 'cds--header__nav';
	}
}

/**
 * Carbon's Header global actions class, as `classes_header_global()`.
 *
 * @return {string} Classes.
 */
function carbonHeaderGlobal() {
	return 'cds--header__global';
}

/**
 * Carbon's Header action classes, as `classes_header_action()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonHeaderAction( v ) {
	switch ( v.element ) {
		case 'icon':
			return 'cds--header__action-icon';
		case 'label':
			return 'cds--header__action-label';
		default:
			return (
				'cds--header__action' +
				( v.with_label ? ' cds--header__action--with-label' : '' )
			);
	}
}

/**
 * Carbon's Footer classes, for sections and links, as `classes_footer()`.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonFooter( v ) {
	switch ( v.element ) {
		case 'link':
			return 'cds--footer__link';
		case 'anchor':
			return 'cds--link';
		case 'heading':
			return 'cds--footer__heading';
		case 'links':
			return 'cds--footer__links';
		default:
			return 'cds--footer__section';
	}
}

/**
 * Carbon's Link classes, as `classes_link()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonLink( v ) {
	if ( v.element === 'icon' ) {
		return 'cds--link__icon';
	}
	return [
		'cds--link',
		`cds--link--${ v.size ?? 'md' }`,
		v.inline ? 'cds--link--inline' : null,
		v.visited ? 'cds--link--visited' : null,
		v.disabled ? 'cds--link--disabled' : null,
	]
		.filter( Boolean )
		.join( ' ' );
}

/**
 * Carbon's List classes, as `classes_list()` in carbon.php: a type Carbon
 * does not have draws as bulleted.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonList( v ) {
	if ( v.element === 'item' ) {
		return 'cds--list__item';
	}
	let base = 'cds--list--unordered';
	if ( v.type === 'ordered-native' ) {
		base = 'cds--list--ordered--native';
	} else if ( v.type === 'ordered' ) {
		base = 'cds--list--ordered';
	}
	return [
		base,
		v.isExpressive ? 'cds--list--expressive' : null,
		v.nested ? 'cds--list--nested' : null,
	]
		.filter( Boolean )
		.join( ' ' );
}

/**
 * Carbon's Tag classes, as `classes_tag()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonTag( v ) {
	if ( v.element === 'label' ) {
		return 'cds--tag__label';
	}
	if ( v.element === 'close-icon' ) {
		return 'cds--tag__close-icon';
	}
	return [
		'cds--tag',
		`cds--tag--${ v.type ?? 'gray' }`,
		`cds--tag--${ v.size ?? 'md' }`,
		v.filter ? 'cds--tag--filter' : null,
	]
		.filter( Boolean )
		.join( ' ' );
}

/**
 * Carbon's Breadcrumb classes, as `classes_breadcrumb()` in carbon.php.
 * Breadcrumb item asks for `item` and `link`.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonBreadcrumb( v ) {
	switch ( v.element ) {
		case 'list':
			return 'cds--breadcrumb__list';
		case 'item':
			return 'cds--breadcrumb-item';
		case 'link':
			return 'cds--link';
		default:
			return v.noTrailingSlash
				? 'cds--breadcrumb cds--breadcrumb--no-trailing-slash'
				: 'cds--breadcrumb';
	}
}

const NOTIFICATION_PARTS = [
	'details',
	'icon',
	'text-wrapper',
	'title',
	'subtitle',
	'caption',
	'close-button',
];

/**
 * Carbon's Notification classes, as `classes_notification()` in carbon.php:
 * each part is `<base>__<part>`, for inline and toast alike.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonNotification( v ) {
	const base =
		v.variant === 'toast'
			? 'cds--toast-notification'
			: 'cds--inline-notification';
	if ( NOTIFICATION_PARTS.includes( v.element ) ) {
		return `${ base }__${ v.element }`;
	}
	return [
		base,
		v.kind ? `${ base }--${ v.kind }` : null,
		v.lowContrast ? `${ base }--low-contrast` : null,
	]
		.filter( Boolean )
		.join( ' ' );
}

/**
 * Carbon's Accordion classes, as `classes_accordion()` in carbon.php.
 * Accordion item and FAQ question ask for the parts.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonAccordion( v ) {
	switch ( v.element ) {
		case 'item':
			return [
				'cds--accordion__item',
				v.defaultExpanded ? 'cds--accordion__item--active' : null,
				v.disabled ? 'cds--accordion__item--disabled' : null,
			]
				.filter( Boolean )
				.join( ' ' );
		case 'heading':
			return 'cds--accordion__heading';
		case 'title':
			return 'cds--accordion__title';
		case 'content':
			return 'cds--accordion__content';
		case 'arrow':
			return 'cds--accordion__arrow';
		default:
			return [
				'cds--accordion',
				v.align ? `cds--accordion--${ v.align }` : null,
				v.size ? `cds--accordion--${ v.size }` : null,
			]
				.filter( Boolean )
				.join( ' ' );
	}
}

/**
 * Carbon's Tabs classes, as `classes_tabs()` in carbon.php. Tab and Tab panel
 * ask for the parts.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonTabs( v ) {
	switch ( v.element ) {
		case 'tab-list':
			return 'cds--tab--list';
		case 'overflow-btn-prev':
			return 'cds--tab--overflow-nav-button cds--tab--overflow-nav-button--previous cds--tab--overflow-nav-button--hidden';
		case 'overflow-btn-next':
			return 'cds--tab--overflow-nav-button cds--tab--overflow-nav-button--next cds--tab--overflow-nav-button--hidden';
		case 'nav-item':
			return v.disabled
				? 'cds--tabs__nav-item cds--tabs__nav-item--disabled'
				: 'cds--tabs__nav-item';
		case 'nav-link':
			return v.selected
				? 'cds--tabs__nav-link cds--tabs__nav-item--selected'
				: 'cds--tabs__nav-link';
		case 'nav-item-label':
			return 'cds--tabs__nav-item-label';
		case 'tab-content':
			return 'cds--tab-content';
		default:
			return `cds--tabs cds--tabs--${ v.orientation ?? 'horizontal' }`;
	}
}

/**
 * Carbon's Pagination classes, as `classes_pagination()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonPagination( v ) {
	switch ( v.element ) {
		case 'list':
			return 'cds--pagination-nav__list';
		case 'list-item':
			return 'cds--pagination-nav__list-item';
		case 'page':
			return [
				'cds--pagination-nav__page',
				v.disabled ? 'cds--pagination-nav__page--disabled' : null,
				v.current ? 'cds--pagination-nav__page--current' : null,
				v.ellipsis ? 'cds--pagination-nav__page--ellipsis' : null,
			]
				.filter( Boolean )
				.join( ' ' );
		case 'visually-hidden':
			return 'cds--visually-hidden';
		default:
			return 'cds--pagination-nav';
	}
}

/**
 * Carbon's Data table classes, as `classes_data_table()` in carbon.php. The
 * caption, head, row, header, body and cell get none from Carbon; another
 * design system can answer for them. Editor calls add `attributes`, and the
 * header and cell calls the column (`column`, the object from `headers`)
 * and its `index`; a header drawn as a row heading adds `rowHeading`.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonDataTable( v ) {
	switch ( v.element ) {
		case 'table':
			return [
				'cds--data-table',
				`cds--data-table--${ v.size ?? 'md' }`,
				v.zebra ? 'cds--data-table--zebra' : null,
				v.useStaticWidth ? 'cds--data-table--static' : null,
				v.sortable ? 'cds--data-table--sort' : null,
			]
				.filter( Boolean )
				.join( ' ' );
		case 'sort-btn':
			return 'cds--table-sort';
		case 'sort-flex':
			return 'cds--table-sort__flex';
		case 'header-label':
			return 'cds--table-header-label';
		case 'visually-hidden':
			return 'cds--visually-hidden';
		case 'caption':
		case 'head':
		case 'row':
		case 'header':
		case 'body':
		case 'cell':
			return '';
		default:
			return v.stickyHeader
				? 'cds--data-table-container cds--data-table-container--sticky-header'
				: 'cds--data-table-container';
	}
}

/**
 * Carbon's Form classes, as `classes_form()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonForm( v ) {
	switch ( v.element ) {
		case 'header':
			return 'cds--form__header';
		case 'title':
			return 'cds--form__title';
		case 'description':
			return 'cds--form__description';
		default:
			return 'cds--form';
	}
}

/**
 * Carbon's Dropdown classes, as `classes_dropdown()` in carbon.php. The menu
 * parts are the published page's open list; the preview draws it closed.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonDropdown( v ) {
	switch ( v.element ) {
		case 'inner': {
			const size = v.size ?? 'md';
			return [
				'cds--dropdown',
				'cds--list-box',
				`cds--list-box--${ size }`,
				v.invalid ? 'cds--dropdown--invalid' : null,
				v.disabled ? 'cds--dropdown--disabled' : null,
				[ 'sm', 'md', 'lg' ].includes( size )
					? `cds--layout--size-${ size }`
					: null,
			]
				.filter( Boolean )
				.join( ' ' );
		}
		case 'label':
			return 'cds--label';
		case 'trigger':
			return 'cds--list-box__field';
		case 'trigger-label':
			return 'cds--list-box__label';
		case 'menu-icon':
			return 'cds--list-box__menu-icon';
		case 'menu':
			return 'cds--list-box__menu';
		case 'menu-item':
			return 'cds--list-box__menu-item';
		case 'menu-item-option':
			return 'cds--list-box__menu-item__option';
		case 'error':
			return 'cds--form-requirement';
		case 'helper':
			return 'cds--form__helper-text';
		default:
			return 'cds--dropdown__wrapper';
	}
}

/**
 * Carbon's Toggle classes, as `classes_toggle()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonToggle( v ) {
	switch ( v.element ) {
		case 'button':
			return 'cds--toggle__button';
		case 'label':
			return 'cds--toggle__label';
		case 'label-text':
			return v.hide_label
				? 'cds--toggle__label-text cds--visually-hidden'
				: 'cds--toggle__label-text';
		case 'appearance':
			return ( v.size ?? 'md' ) === 'sm'
				? 'cds--toggle__appearance cds--toggle__appearance--sm'
				: 'cds--toggle__appearance';
		case 'switch':
			return v.toggled
				? 'cds--toggle__switch cds--toggle__switch--checked'
				: 'cds--toggle__switch';
		case 'text':
			return 'cds--toggle__text';
		default:
			return v.disabled
				? 'cds--toggle cds--toggle--disabled'
				: 'cds--toggle';
	}
}

/**
 * Carbon's Code snippet classes, as `classes_code_snippet()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonCodeSnippet( v ) {
	switch ( v.element ) {
		case 'copy-button':
			return 'cds--snippet-button cds--copy-btn';
		case 'copy-button-inline':
			return 'cds--snippet-button cds--copy-btn cds--snippet-button--inline';
		case 'container':
			return 'cds--snippet-container';
		default:
			return `cds--snippet cds--snippet--${ v.variant ?? 'single' }`;
	}
}

/**
 * Carbon's Content switcher classes, as `classes_content_switcher()` in
 * carbon.php. The segment asks for the parts. Carbon's layout-size class is
 * added by the callers, on both sides.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonContentSwitcher( v ) {
	switch ( v.element ) {
		case 'btn':
			return 'cds--content-switcher-btn';
		case 'btn-selected':
			return 'cds--content-switcher-btn cds--content-switcher--selected';
		case 'label':
			return 'cds--content-switcher__label';
		default:
			return v.size
				? `cds--content-switcher cds--content-switcher--${ v.size }`
				: 'cds--content-switcher';
	}
}

/**
 * Carbon's Menu button classes, as `classes_menu_button()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonMenuButton( v ) {
	switch ( v.element ) {
		case 'trigger': {
			// A kind or size Carbon does not have draws as the block's own
			// default, as in `carbonButton()`.
			const kind = BUTTON_KINDS.includes( v.kind ) ? v.kind : 'primary';
			const size = BUTTON_SIZES.includes( v.size ) ? v.size : 'lg';
			// The layout class is the one that sets the height, see render.php.
			return `cds--btn cds--btn--${ kind } cds--btn--${ size } cds--layout--size-${ size } cds--menu-button__trigger`;
		}
		case 'menu':
			return `cds--menu cds--menu--${ v.menuAlignment ?? 'bottom' }`;
		case 'menu-item':
			return 'cds--menu-item';
		case 'menu-item-button':
			return 'cds--menu-item__button';
		default:
			return 'cds--menu-button';
	}
}

/**
 * Carbon's Modal classes, as `classes_modal()` in carbon.php. Modal opener
 * asks for `opener`. The preview draws the dialog's parts in the page, not the
 * dialog itself.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonModal( v ) {
	switch ( v.element ) {
		case 'header-label':
			return 'cds--modal-header__label';
		case 'header-heading':
			return 'cds--modal-header__heading';
		case 'content':
			return 'cds--modal-content';
		case 'footer':
			return 'cds--modal-footer';
		case 'cancel-button':
			return 'cds--btn cds--btn--secondary cds--modal-cancel-button';
		case 'primary-button':
			return `cds--btn cds--btn--${
				v.danger ? 'danger' : 'primary'
			} cds--modal-primary-button`;
		case 'opener': {
			// A kind or size Carbon does not have draws as the block's own
			// default, as in `carbonButton()`.
			const kind = BUTTON_KINDS.includes( v.kind ) ? v.kind : 'primary';
			const size = BUTTON_SIZES.includes( v.size ) ? v.size : 'md';
			// The layout class is the one that sets the height, see render.php.
			return `cds--btn cds--btn--${ kind } cds--btn--${ size } cds--layout--size-${ size }`;
		}
		default:
			return '';
	}
}

/**
 * Carbon's Side nav classes, for the nav and its sections, links and dividers,
 * as `classes_side_nav()` in carbon.php. The preview leaves out the root's
 * `cds--side-nav--ux`, which docks the nav below the header on the page: the
 * canvas has no fixed panels, and theme.css places the preview itself.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonSideNav( v ) {
	switch ( v.element ) {
		case 'navigation':
			return 'cds--side-nav__navigation';
		case 'items':
			return 'cds--side-nav__items';
		case 'divider':
			return 'cds--side-nav__divider';
		case 'item':
			return 'cds--side-nav__item';
		case 'link':
			return (
				'cds--side-nav__link' +
				( v.isCurrent ? ' cds--side-nav__link--current' : '' )
			);
		case 'icon':
			return 'cds--side-nav__icon';
		case 'link-text':
			return 'cds--side-nav__link-text';
		case 'section':
			return 'cds--side-nav__section';
		case 'heading':
			return 'cds--side-nav__heading';
		case 'menu':
			return 'cds--side-nav__menu';
		default:
			return (
				'cds--side-nav' +
				( v.mode ? ` cds--side-nav--${ v.mode }` : '' )
			);
	}
}

/**
 * Carbon's Tile classes, as `classes_tile()` in carbon.php. Tile group asks for
 * `group` and `group-label`. Editor only: `link`, true when the tile is a link
 * on the page, which Carbon's classes do not tell.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonTile( v ) {
	switch ( v.element ) {
		case 'summary':
			return 'cds--tile__summary';
		case 'summary-text':
			return 'cds--tile__summary-text';
		case 'chevron':
			return 'cds--tile__chevron';
		case 'content':
			return 'cds--tile__content';
		case 'selectable-content':
			// One dash, not the two underscores above: Carbon has both.
			return 'cds--tile-content';
		case 'checkmark':
			return 'cds--tile__checkmark';
		case 'checkmark-persistent':
			return 'cds--tile__checkmark cds--tile__checkmark--persistent';
		case 'group':
			return 'cds--tile-group';
		case 'group-label':
			return 'cds--label';
		default:
			return [
				'cds--tile',
				v.variant === 'clickable' && 'cds--tile--clickable',
				v.variant === 'selectable' && 'cds--tile--selectable',
				v.variant === 'selectable' && v.radio && 'cds--tile--radio',
				v.variant === 'expandable' && 'cds--tile--expandable',
			]
				.filter( Boolean )
				.join( ' ' );
	}
}

/**
 * Carbon's Toggletip classes, as `classes_toggletip()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonToggletip( v ) {
	switch ( v.element ) {
		case 'label':
			return 'cds--toggletip-label';
		case 'button':
			return 'cds--toggletip-button';
		case 'popover':
			return 'cds--popover';
		case 'popover-content':
			return 'cds--popover-content';
		case 'content':
			return 'cds--toggletip-content';
		case 'caret':
			return 'cds--popover-caret';
		default:
			return [
				'cds--popover-container',
				'cds--popover--caret',
				'cds--popover--high-contrast',
				`cds--popover--${ v.align ?? 'bottom' }`,
				'cds--toggletip',
			].join( ' ' );
	}
}

/**
 * Carbon's Tooltip classes, as `classes_tooltip()` in carbon.php.
 *
 * @param {Object} v Variants.
 * @return {string} Classes.
 */
function carbonTooltip( v ) {
	switch ( v.element ) {
		case 'trigger':
			return 'cds--definition-term';
		case 'content':
			return 'cds--tooltip__content';
		default:
			return [ 'cds--tooltip', v.align && `cds--tooltip--${ v.align }` ]
				.filter( Boolean )
				.join( ' ' );
	}
}

const CARBON = {
	accordion: carbonAccordion,
	breadcrumb: carbonBreadcrumb,
	'code-snippet': carbonCodeSnippet,
	'content-switcher': carbonContentSwitcher,
	'data-table': carbonDataTable,
	dropdown: carbonDropdown,
	form: carbonForm,
	notification: carbonNotification,
	pagination: carbonPagination,
	button: carbonButton,
	link: carbonLink,
	list: carbonList,
	'menu-button': carbonMenuButton,
	modal: carbonModal,
	tabs: carbonTabs,
	tag: carbonTag,
	toggle: carbonToggle,
	'text-input': carbonTextInput,
	'text-area': carbonTextArea,
	select: carbonSelect,
	'password-input': carbonPasswordInput,
	checkbox: carbonCheckbox,
	radio: carbonRadio,
	'skip-link': carbonSkipLink,
	'header-brand': carbonHeaderBrand,
	'header-nav': carbonHeaderNav,
	'header-global': carbonHeaderGlobal,
	'header-action': carbonHeaderAction,
	footer: carbonFooter,
	'side-nav': carbonSideNav,
	tile: carbonTile,
	toggletip: carbonToggletip,
	tooltip: carbonTooltip,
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
