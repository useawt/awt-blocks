/**
 * §4 Part 2 — per-block Accessibility panel.
 *
 * Adds an "Accessibility" inspector panel to every awt/* block with: the
 * block's computed accessible name (read-only, with a plain-language caption),
 * aria-label, aria-describedby + aria-labelledby (typed element IDs), a role
 * override restricted to roles valid for the block's element, and an element
 * lang (BCP-47) selector. Stored as ariaLabel / ariaDescribedby / ariaLabelledby
 * / awtRole / awtLang (registered + emitted server-side in global-controls.php).
 *
 * It also adds a Language-only control to core text blocks (paragraph, heading,
 * list item) so authors can mark a passage's language there too.
 */

import { __ } from '@wordpress/i18n';
import { addFilter, applyFilters } from '@wordpress/hooks';
import { createHigherOrderComponent } from '@wordpress/compose';
import { select } from '@wordpress/data';
import { Fragment, useState } from '@wordpress/element';
import { InspectorControls } from '@wordpress/block-editor';
import {
	PanelBody,
	TextControl,
	SelectControl,
	ComboboxControl,
} from '@wordpress/components';
import { LANGUAGE_OPTIONS } from './shared/language-tags';
import plain from './shared/plain-text';
import toggletipButtonName from './toggletip/button-name';

const PREFIX = 'awt/';

// Core text blocks that get a Language control (but not the full a11y panel).
const LANG_CORE_BLOCKS = [ 'core/paragraph', 'core/heading', 'core/list-item' ];

// The roles the panel offers: those HTML allows on the element a block prints,
// and that leave the block working. Until 2026-12-27 many blocks had the
// general list, so a Modal opener could become a "region" and was no longer
// announced as a button (found by the AWT Premium session with axe's
// aria-allowed-role). An empty list leaves the setting out: the block works
// through a role it has already, such as a tab, a dialog or a link.
//
// A function gets the block's attributes, and `{ inAccordion }`. The page
// ignores a saved role its element cannot have (ELEMENT_ROLES in
// shared/global-controls.php). role-setting.spec.js holds the two together.
const GENERIC = [ 'group', 'region', 'note', 'complementary', 'presentation' ];
const REGION = [ 'region', 'group', 'complementary', 'note', 'presentation' ];
const NOT_OFFERED = [];
const ROLES = {
	'awt/notification': [ 'status', 'alert', 'note' ],
	'awt/hero': REGION,
	'awt/feature-grid': REGION,
	'awt/stat': REGION,
	'awt/inline-set': REGION,
	// A <section> with a name is a region already, and without one is none.
	'awt/section': ( { tagName } ) =>
		( {
			article: [ 'region', 'presentation' ],
			aside: [ 'region', 'note', 'presentation' ],
			div: REGION,
		} )[ tagName ] ?? [ 'group', 'complementary', 'note', 'presentation' ],
	'awt/tile': ( { variant } ) =>
		( {
			clickable: NOT_OFFERED,
			selectable: NOT_OFFERED,
			expandable: [ 'group' ],
		} )[ variant ] ?? REGION,
	// Their items are list items, so another role leaves those without a list.
	'awt/list': [ 'list', 'presentation' ],
	'awt/accordion': [ 'presentation' ],
	'awt/form': [ 'search' ],
	'awt/radio-button-group': [ 'radiogroup' ],
	'awt/tile-group': [ 'radiogroup' ],
	// A <button> may announce as a link if it navigates, and a link as a button
	// if it triggers an action.
	'awt/button': ( { href } ) => ( href ? [ 'button' ] : [ 'link' ] ),
	'awt/link': ( { disabled } ) => ( disabled ? NOT_OFFERED : [ 'button' ] ),
	'awt/tag': ( { href } ) => ( href ? NOT_OFFERED : GENERIC ),
	// Named by its caption, the scrolling box around the table is a group.
	'awt/data-table': ( { caption } ) => ( caption ? NOT_OFFERED : GENERIC ),
	'awt/faq-item': ( attributes, { inAccordion } ) =>
		inAccordion ? NOT_OFFERED : GENERIC,
	'awt/accordion-item': NOT_OFFERED,
	'awt/breadcrumb': NOT_OFFERED,
	'awt/breadcrumb-item': NOT_OFFERED,
	'awt/color-scheme-toggle': NOT_OFFERED,
	'awt/content-switcher-item': NOT_OFFERED,
	'awt/content-switcher-panel': NOT_OFFERED,
	'awt/footer-link': NOT_OFFERED,
	'awt/header-action': NOT_OFFERED,
	'awt/header-brand': NOT_OFFERED,
	'awt/header-menu': NOT_OFFERED,
	'awt/header-nav': NOT_OFFERED,
	'awt/header-nav-item': NOT_OFFERED,
	'awt/list-item': NOT_OFFERED,
	'awt/modal': NOT_OFFERED,
	'awt/modal-opener': NOT_OFFERED,
	'awt/pagination': NOT_OFFERED,
	'awt/side-nav': NOT_OFFERED,
	'awt/side-nav-divider': NOT_OFFERED,
	'awt/side-nav-link': NOT_OFFERED,
	'awt/side-nav-section': NOT_OFFERED,
	'awt/skip-link': NOT_OFFERED,
	'awt/tab': NOT_OFFERED,
	'awt/tab-panel': NOT_OFFERED,
	// A figure with a caption, its source: HTML allows it no other role, which
	// axe does not check.
	'awt/testimonial': NOT_OFFERED,
};

/**
 * The Role setting for a block, or null to leave it out.
 *
 * Another design system can print a block with another element, or announce it
 * differently: `awt.roleSetting` receives `{ options, help }`, or null, and
 * `{ block, attributes, clientId }`, and returns the same.
 *
 * @param {string}  block      Block name.
 * @param {Object}  attributes The block's attributes.
 * @param {string}  clientId   The block in the editor.
 * @param {boolean} keep       Show it even with nothing to offer.
 * @return {?{options: Array, help: string}} What the control shows.
 */
function roleSetting( block, attributes, clientId, keep ) {
	const { getBlockName, getBlockRootClientId } =
		select( 'core/block-editor' );
	const offered = ROLES[ block ] ?? GENERIC;
	const values =
		typeof offered === 'function'
			? offered( attributes, {
					inAccordion:
						getBlockName( getBlockRootClientId( clientId ) ) ===
						'awt/accordion',
			  } )
			: offered;
	const isNotification = block === 'awt/notification';
	const own = values.length
		? {
				options: [
					{
						value: '',
						// A notification always has a role.
						label: isNotification
							? __( 'Automatic', 'awt-blocks' )
							: __( 'None', 'awt-blocks' ),
					},
					...values.map( ( value ) => ( { value, label: value } ) ),
				],
				help: isNotification
					? __(
							'Automatic makes an error an alert and every other kind a status. When a notification appears, screen readers read an alert at once and a status when they pause. They do not announce a note.',
							'awt-blocks'
					  )
					: __(
							'Only roles that suit this block’s element are listed.',
							'awt-blocks'
					  ),
		  }
		: null;
	const result = applyFilters( 'awt.roleSetting', own, {
		block,
		attributes,
		clientId,
	} );
	const setting =
		result === null || Array.isArray( result?.options ) ? result : own;

	const { awtRole } = attributes;
	const known =
		! awtRole ||
		setting?.options.some( ( { value } ) => value === awtRole );
	if ( known && ( setting || ! keep ) ) {
		return setting;
	}
	// A role saved before it was left out still shows, so it can be cleared.
	const options = setting?.options ?? [
		{ value: '', label: __( 'None', 'awt-blocks' ) },
	];
	return {
		options: known
			? options
			: [ ...options, { value: awtRole, label: awtRole } ],
		help: known
			? ''
			: __(
					'This role does not suit this block. Choose something else to remove it.',
					'awt-blocks'
			  ),
	};
}

// Help for a leftover name on a block that writes none (see nameNote()).
const UNUSED_HELP = __(
	'This block does not use this name. Clear it to remove it.',
	'awt-blocks'
);
const LANG_HELP = __(
	'Search and pick the content’s language so screen readers pronounce it correctly. Leave blank to inherit the page language.',
	'awt-blocks'
);
const LANG_PLACEHOLDER = __( 'Search languages…', 'awt-blocks' );

// Simplified per-block-type accessible-name computation (spec §4 precedence).
// The name is the one the panel's own fields replace: a field's, a button's or
// a link's, so each case reads the attribute that names that element.
function computeAccessibleName( name, attrs ) {
	if ( name === 'awt/icon' && attrs.decorative ) {
		return '';
	}
	// The button adds the label to its default name. With no description there
	// is no button, only the label.
	if ( name === 'awt/toggletip' ) {
		return ( attrs.description || '' ).trim()
			? toggletipButtonName( attrs.ariaLabel, attrs.label )
			: plain( attrs.label );
	}
	const aria = ( attrs.ariaLabel || '' ).trim();
	if ( aria ) {
		return aria;
	}
	switch ( name ) {
		case 'awt/button':
		case 'awt/link':
		case 'awt/header-nav-item':
		case 'awt/side-nav-link':
		case 'awt/breadcrumb-item':
		case 'awt/modal-opener':
		case 'awt/footer-link':
		case 'awt/tag':
		case 'awt/header-menu':
			return plain( attrs.text );
		case 'awt/header-action':
		case 'awt/text-input':
		case 'awt/password-input':
		case 'awt/text-area':
		case 'awt/select':
		case 'awt/dropdown':
		case 'awt/checkbox':
		case 'awt/radio-button':
		case 'awt/toggle':
		case 'awt/menu-button':
		case 'awt/tab':
		case 'awt/content-switcher-item':
		case 'awt/tile-group':
		case 'awt/icon':
			return plain( attrs.label );
		case 'awt/accordion-item':
		case 'awt/side-nav-section':
			return plain( attrs.title );
		case 'awt/faq-item':
			return plain( attrs.question );
		case 'awt/modal':
			return plain( attrs.heading );
		case 'awt/data-table':
			return plain( attrs.caption );
		case 'awt/radio-button-group':
			return plain( attrs.legend );
		case 'awt/tooltip':
			return plain( attrs.triggerText );
		case 'awt/tile':
			return attrs.variant === 'expandable' ? plain( attrs.summary ) : '';
		case 'awt/header-brand':
			return [ attrs.siteTitle || '', attrs.prefix || '' ]
				.map( ( s ) => s.trim() )
				.filter( Boolean )
				.join( ' ' );
		default:
			return '';
	}
}

// The name the panel shows. Another design system can name a block's element
// differently: `awt.accessibleName` receives the name above and
// `{ block, attributes }`, and returns the one its page has.
function accessibleName( block, attributes ) {
	const own = computeAccessibleName( block, attributes );
	const result = applyFilters( 'awt.accessibleName', own, {
		block,
		attributes,
	} );
	return typeof result === 'string' ? result : own;
}

// Blocks with nothing a name could go on, or whose name comes from elsewhere
// by design. The server writes no aria-label or aria-labelledby for them
// (NAME_TARGETS in shared/global-controls.php, `none`), so the panel says why
// instead of offering fields that would do nothing.
function nameNote( name, attrs ) {
	switch ( name ) {
		case 'awt/tab-panel':
			return __(
				'A tab panel takes its name from its tab. To change it, change the tab’s label.',
				'awt-blocks'
			);
		case 'awt/content-switcher-panel':
			return __(
				'A switcher panel takes its name from its switcher segment. To change it, change the segment’s label.',
				'awt-blocks'
			);
		case 'awt/side-nav-divider':
			return __(
				'A divider is decorative, so it has no name.',
				'awt-blocks'
			);
		case 'awt/icon':
			return __(
				'Name the icon in its Icon settings: turn off Decorative and fill in Accessible name.',
				'awt-blocks'
			);
		case 'awt/tag':
			return ! attrs.href && ! attrs.filter
				? __(
						'Screen readers read the tag’s text. To change what they hear, change the text.',
						'awt-blocks'
				  )
				: '';
		default:
			return '';
	}
}

// Register the element-lang attribute on the core text blocks so setAttributes
// persists it and the PHP render_block filter can emit it onto the tag.
addFilter(
	'blocks.registerBlockType',
	'awt/lang-attr-on-core-text',
	( settings, name ) => {
		if ( LANG_CORE_BLOCKS.indexOf( name ) === -1 ) {
			return settings;
		}
		return {
			...settings,
			attributes: {
				...settings.attributes,
				awtLang: { type: 'string', default: '' },
			},
		};
	}
);

const withAccessibilityPanel = createHigherOrderComponent( ( BlockEdit ) => {
	return ( props ) => {
		const { name, attributes, setAttributes, clientId } = props;
		// On a block that writes no name, a leftover value keeps its field so
		// it can be cleared. Decided once, so the field does not vanish (and
		// take keyboard focus with it) as the last character goes.
		const [ keepLabel ] = useState( () => !! attributes.ariaLabel );
		const [ keepLabelledby ] = useState(
			() => !! attributes.ariaLabelledby
		);
		const [ keepRole ] = useState( () => !! attributes.awtRole );
		const isAwt = name && name.indexOf( PREFIX ) === 0;
		const isLangCore = LANG_CORE_BLOCKS.indexOf( name ) !== -1;

		if ( ! isAwt && ! isLangCore ) {
			return <BlockEdit { ...props } />;
		}

		// Core text blocks: a Language control only.
		if ( ! isAwt ) {
			const { awtLang = '' } = attributes;
			return (
				<Fragment>
					<BlockEdit { ...props } />
					<InspectorControls>
						<PanelBody
							title={ __( 'Accessibility', 'awt-blocks' ) }
							initialOpen={ false }
						>
							<ComboboxControl
								label={ __( 'Language (lang)', 'awt-blocks' ) }
								value={ awtLang }
								options={ LANGUAGE_OPTIONS }
								onChange={ ( v ) =>
									setAttributes( { awtLang: v || '' } )
								}
								placeholder={ LANG_PLACEHOLDER }
								allowReset
								help={ LANG_HELP }
							/>
						</PanelBody>
					</InspectorControls>
				</Fragment>
			);
		}

		const {
			ariaLabel = '',
			ariaDescribedby = '',
			ariaLabelledby = '',
			awtRole = '',
			awtLang = '',
		} = attributes;
		const computed = accessibleName( name, attributes );
		const labelledByActive = !! ariaLabelledby;
		const note = nameNote( name, attributes );
		const role = roleSetting( name, attributes, clientId, keepRole );

		let accessibleNameNode;
		if ( labelledByActive ) {
			accessibleNameNode = (
				<em>{ `(${ __(
					'from the aria-labelledby element',
					'awt-blocks'
				) }: #${ ariaLabelledby })` }</em>
			);
		} else if ( computed ) {
			accessibleNameNode = <code>{ computed }</code>;
		} else {
			accessibleNameNode = (
				<em>
					{ __(
						'(none: screen readers may have nothing to read out)',
						'awt-blocks'
					) }
				</em>
			);
		}

		return (
			<Fragment>
				<BlockEdit { ...props } />
				<InspectorControls>
					<PanelBody
						title={ __( 'Accessibility', 'awt-blocks' ) }
						initialOpen={ false }
					>
						{ note ? (
							<p
								style={ {
									margin: '0 0 12px',
									fontSize: '0.8125rem',
								} }
							>
								{ note }
							</p>
						) : (
							<>
								<p
									style={ {
										margin: '0 0 4px',
										fontSize: '0.8125rem',
									} }
								>
									<strong>
										{ __(
											'Accessible name:',
											'awt-blocks'
										) }
									</strong>
									{ accessibleNameNode }
								</p>
								<p
									style={ {
										margin: '0 0 12px',
										fontSize: '0.75rem',
										color: '#757575',
									} }
								>
									{ __(
										'What screen readers will most likely read out. Only change it below if you have a clear reason.',
										'awt-blocks'
									) }
								</p>
							</>
						) }

						{ ( ! note || keepLabel ) && (
							<TextControl
								label={ __(
									'Accessible name (aria-label)',
									'awt-blocks'
								) }
								value={ ariaLabel }
								onChange={ ( v ) =>
									setAttributes( { ariaLabel: v } )
								}
								help={
									note
										? UNUSED_HELP
										: __(
												'Replaces the name above. Leave blank to keep it.',
												'awt-blocks'
										  )
								}
							/>
						) }
						<TextControl
							label={ __(
								'Described by (aria-describedby)',
								'awt-blocks'
							) }
							value={ ariaDescribedby }
							onChange={ ( v ) =>
								setAttributes( { ariaDescribedby: v } )
							}
							help={ __(
								'Type the ID of another element on the page whose text adds a longer description (without the “#”).',
								'awt-blocks'
							) }
						/>
						{ ( ! note || keepLabelledby ) && (
							<TextControl
								label={ __(
									'Labelled by (aria-labelledby)',
									'awt-blocks'
								) }
								value={ ariaLabelledby }
								onChange={ ( v ) =>
									setAttributes( { ariaLabelledby: v } )
								}
								help={
									note
										? UNUSED_HELP
										: __(
												'Type the ID of another element whose text should be this block’s accessible name (without the “#”).',
												'awt-blocks'
										  )
								}
							/>
						) }
						{ role && (
							<SelectControl
								label={ __( 'Role', 'awt-blocks' ) }
								value={ awtRole }
								options={ role.options }
								onChange={ ( v ) =>
									setAttributes( { awtRole: v } )
								}
								help={ role.help }
							/>
						) }
						<ComboboxControl
							label={ __( 'Language (lang)', 'awt-blocks' ) }
							value={ awtLang }
							options={ LANGUAGE_OPTIONS }
							onChange={ ( v ) =>
								setAttributes( { awtLang: v || '' } )
							}
							placeholder={ LANG_PLACEHOLDER }
							allowReset
							help={ LANG_HELP }
						/>
					</PanelBody>
				</InspectorControls>
			</Fragment>
		);
	};
}, 'withAwtAccessibilityPanel' );

addFilter(
	'editor.BlockEdit',
	'awt/accessibility-panel',
	withAccessibilityPanel
);
