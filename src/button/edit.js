/**
 * AWT Button — Edit component.
 *
 * The author sees a Carbon-class-styled preview in the canvas; the inspector
 * exposes every semantic attribute defined in block.json.
 */

import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import {
	Notice,
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import IconPicker, { iconMaskImage } from '../shared/icon-picker';
import PremiumNotice from '../shared/premium-notice';
import looksLikeUrl from '../shared/looks-like-url';
import LinkField from '../shared/link-field';
import { useRowEnter } from '../shared/row-enter';
import classesFor from '../shared/classes-for';
import { applyFilters } from '@wordpress/hooks';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';

const KIND_OPTIONS = [
	{ label: 'Primary', value: 'primary' },
	{ label: 'Secondary', value: 'secondary' },
	{ label: 'Tertiary', value: 'tertiary' },
	{ label: 'Ghost', value: 'ghost' },
	{ label: 'Danger', value: 'danger' },
	{ label: 'Danger tertiary', value: 'danger--tertiary' },
	{ label: 'Danger ghost', value: 'danger--ghost' },
];

const SIZE_OPTIONS = [
	{ label: 'Small (sm)', value: 'sm' },
	{ label: 'Medium (md)', value: 'md' },
	{ label: 'Large (lg)', value: 'lg' },
	{ label: 'Extra large (xl)', value: 'xl' },
	{ label: '2x extra large (2xl)', value: '2xl' },
];

const TARGET_OPTIONS = [
	{ label: 'Same window', value: '' },
	{ label: 'New tab/window', value: '_blank' },
	{ label: 'Parent frame', value: '_parent' },
	{ label: 'Top frame', value: '_top' },
];

const ICON_POSITION_OPTIONS = [
	{ label: 'Leading', value: 'leading' },
	{ label: 'Trailing', value: 'trailing' },
];

export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	insertBlocksAfter,
	onRemove,
} ) {
	const enterProps = useRowEnter(
		clientId,
		'awt/button',
		{ text: '' },
		attributes.text,
		insertBlocksAfter
	);
	const {
		text,
		kind,
		size,
		type,
		href,
		target,
		rel,
		disabled,
		iconName,
		iconPosition,
		isExpressive,
		// onClickFunction stays in block.json for round-trip of Premium-authored
		// content, but the editor only shows the Premium upsell (no control).
	} = attributes;

	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out.
	const kindChoices = componentOptions(
		'button',
		'kind',
		KIND_OPTIONS,
		attributes
	);
	const sizeChoices = componentOptions(
		'button',
		'size',
		SIZE_OPTIONS,
		attributes
	);
	const showExpressive =
		componentOptions( 'button', 'isExpressive', true, attributes ) !== null;
	const showIcon =
		componentOptions( 'button', 'icon', true, attributes ) !== null;

	// The preview asks the active design system for its classes, with the
	// variants render.php passes, as the published page does
	// (src/shared/classes-for.js). Two differ in the editor: `icon_only` is
	// always false, because the preview always has a label to type into and an
	// empty one shows its placeholder, which an icon-only box squeezes; and
	// `disabled` is the preview's own, since the preview is never a disabled
	// element, so it can still be edited.
	const classes = classesFor( 'button', {
		kind,
		size,
		expressive: !! isExpressive,
		icon_only: false,
		disabled: !! disabled,
	} );
	const blockProps = useBlockProps( { className: classes } );

	const Tag = href ? 'a' : 'button';
	// Mirror render.php's icon: a masked <span> painted in the button's text
	// color (CSS mask + `background: currentColor`), the same technique
	// awt/icon and header-action use in the editor. `cds--btn__icon` supplies
	// the label↔icon gap. Always request the size-32 SVG (full Carbon
	// coverage) and scale it into the 16px box via `mask-size: contain`.
	const iconEl = iconName ? (
		<span
			className={ classesFor( 'button', { element: 'icon' } ) }
			aria-hidden="true"
			style={ {
				display: 'inline-block',
				inlineSize: '16px',
				blockSize: '16px',
				background: 'currentColor',
				WebkitMaskImage: iconMaskImage( iconName, [ 32 ] ),
				maskImage: iconMaskImage( iconName, [ 32 ] ),
				WebkitMaskRepeat: 'no-repeat',
				maskRepeat: 'no-repeat',
				WebkitMaskPosition: 'center',
				maskPosition: 'center',
				WebkitMaskSize: 'contain',
				maskSize: 'contain',
			} }
		/>
	) : null;

	// Parts of the preview another design system can change through the
	// `awt.componentPreview` filter: `icon` (null leaves it out) and `end`,
	// shown after the label.
	const parts = applyFilters(
		'awt.componentPreview',
		{ icon: iconEl, end: null },
		{ component: 'button', attributes }
	);
	const shownIcon = parts && 'icon' in parts ? parts.icon : iconEl;
	const end = parts ? parts.end : null;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Button', 'awt-blocks' ) } initialOpen>
					<ComponentNotes
						component="button"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					{ kindChoices && (
						<SelectControl
							label={ __( 'Kind', 'awt-blocks' ) }
							value={ kind }
							options={ withSavedValue(
								kindChoices,
								kind,
								KIND_OPTIONS
							) }
							onChange={ ( v ) => setAttributes( { kind: v } ) }
						/>
					) }
					{ sizeChoices && (
						<SelectControl
							label={ __( 'Size', 'awt-blocks' ) }
							value={ size }
							options={ withSavedValue(
								sizeChoices,
								size,
								SIZE_OPTIONS
							) }
							onChange={ ( v ) => setAttributes( { size: v } ) }
						/>
					) }
					{ showExpressive && (
						<ToggleControl
							label={ __( 'Expressive text size', 'awt-blocks' ) }
							help={ __(
								'Grows with the screen size. Good for landing pages.',
								'awt-blocks'
							) }
							checked={ isExpressive }
							onChange={ ( v ) =>
								setAttributes( { isExpressive: v } )
							}
						/>
					) }
					<ToggleControl
						label={ __( 'Submit the form', 'awt-blocks' ) }
						help={
							href
								? __(
										'Not available while a URL is set. A URL turns the button into a link.',
										'awt-blocks'
								  )
								: __(
										'Sends the form. The button must be inside a Form block.',
										'awt-blocks'
								  )
						}
						checked={ type === 'submit' && ! href }
						disabled={ !! href }
						onChange={ ( v ) =>
							setAttributes( { type: v ? 'submit' : 'button' } )
						}
					/>
					<ToggleControl
						label={ __( 'Disabled', 'awt-blocks' ) }
						checked={ disabled }
						onChange={ ( v ) => setAttributes( { disabled: v } ) }
					/>
				</PanelBody>
				<PanelBody
					title={ __( 'Link', 'awt-blocks' ) }
					initialOpen={ false }
				>
					<LinkField
						label={ __(
							'URL (turns the button into a link)',
							'awt-blocks'
						) }
						value={ href }
						onChange={ ( v ) => setAttributes( { href: v } ) }
					/>
					{ href && ! looksLikeUrl( href ) && (
						<Notice status="warning" isDismissible={ false }>
							{ __(
								"This is not a web address, so the link won't work. Use a full address or a path starting with /.",
								'awt-blocks'
							) }
						</Notice>
					) }
					<SelectControl
						label={ __( 'Target', 'awt-blocks' ) }
						value={ target }
						options={ TARGET_OPTIONS }
						onChange={ ( v ) => setAttributes( { target: v } ) }
						disabled={ ! href }
					/>
					<TextControl
						label={ __( 'Link relationship', 'awt-blocks' ) }
						value={ rel }
						onChange={ ( v ) => setAttributes( { rel: v } ) }
						help={ __(
							'Optional. Sets the rel attribute. New-tab links already get “noopener noreferrer”.',
							'awt-blocks'
						) }
						disabled={ ! href }
					/>
				</PanelBody>
				{ showIcon && (
					<PanelBody
						title={ __( 'Icon', 'awt-blocks' ) }
						initialOpen={ false }
					>
						<IconPicker
							label={ __( 'Icon', 'awt-blocks' ) }
							help={ __(
								'Search the Carbon icon library, or leave empty for none.',
								'awt-blocks'
							) }
							value={ iconName }
							onChange={ ( v ) =>
								setAttributes( { iconName: v } )
							}
						/>
						<SelectControl
							label={ __( 'Icon position', 'awt-blocks' ) }
							value={ iconPosition }
							options={ ICON_POSITION_OPTIONS }
							onChange={ ( v ) =>
								setAttributes( { iconPosition: v } )
							}
							disabled={ ! iconName }
						/>
					</PanelBody>
				) }
				<PanelBody
					title={ __( 'On click', 'awt-blocks' ) }
					initialOpen={ false }
				>
					<PremiumNotice
						feature="click-function"
						attributes={ attributes }
						setAttributes={ setAttributes }
						title={ __(
							'Run a JavaScript function',
							'awt-blocks'
						) }
						description={ __(
							'Call a JavaScript function by name when clicked.',
							'awt-blocks'
						) }
					/>
				</PanelBody>
			</InspectorControls>

			{ /* useBlockProps goes on the <a>/<button> itself (not a wrapping
			     <div>, which would be block-level and stack the buttons
			     vertically — Carbon buttons are inline-flex). The label is a
			     child RichText span + the icon span, matching render.php's
			     `<button><span>label</span><icon/></button>` so the editor icon
			     renders in the same leading/trailing slot as the front end. */ }
			<Tag
				{ ...blockProps }
				href={ href || undefined }
				type={ href ? undefined : 'button' }
				aria-disabled={ disabled || undefined }
				// In the editor a real href would navigate away on click, so the
				// author could never select/edit a linked button. Swallow the
				// anchor's default navigation here (editor preview only; the
				// front-end render.php emits a normal working link).
				onClick={ href ? ( e ) => e.preventDefault() : undefined }
			>
				{ iconPosition === 'leading' && shownIcon }
				<RichText
					identifier="text"
					tagName="span"
					value={ text }
					onChange={ ( v ) => setAttributes( { text: v } ) }
					placeholder={ __( 'Button label', 'awt-blocks' ) }
					allowedFormats={ [] }
					disableLineBreaks
					{ ...enterProps }
					onRemove={ onRemove }
				/>
				{ iconPosition !== 'leading' && shownIcon }
				{ end }
			</Tag>
		</>
	);
}
