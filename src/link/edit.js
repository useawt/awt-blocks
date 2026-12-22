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

const SIZE_OPTIONS = [
	{ label: 'Small (sm)', value: 'sm' },
	{ label: 'Medium (md)', value: 'md' },
	{ label: 'Large (lg)', value: 'lg' },
];

const TARGET_OPTIONS = [
	{ label: 'Same window', value: '' },
	{ label: 'New tab/window', value: '_blank' },
	{ label: 'Parent frame', value: '_parent' },
	{ label: 'Top frame', value: '_top' },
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
		'awt/link',
		{ text: '' },
		attributes.text,
		insertBlocksAfter
	);
	const {
		text,
		href,
		target,
		rel,
		size,
		inline,
		visited,
		disabled,
		iconName,
	} = attributes;
	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out.
	const sizeChoices = componentOptions(
		'link',
		'size',
		SIZE_OPTIONS,
		attributes
	);
	const shows = ( setting ) =>
		componentOptions( 'link', setting, true, attributes ) !== null;
	const showInline = shows( 'inline' );
	const showVisited = shows( 'visited' );
	const showDisabled = shows( 'disabled' );
	const showIcon = shows( 'icon' );

	// The preview asks the active design system for its classes, with the
	// variants render.php passes (src/shared/classes-for.js). In Carbon,
	// `visited` is the opt-in `cds--link--visited` modifier: without it a link
	// stays blue after the visitor clicks it. The browser paints :visited only
	// after the address is visited, so the preview shows no change.
	const classes = classesFor( 'link', {
		size,
		inline: !! inline,
		visited: !! visited,
		disabled: !! disabled,
	} );

	// Mirror render.php's trailing icon: a masked <span> painted in the link's
	// text color, inside the design system's icon wrapper.
	const iconEl = iconName ? (
		<span
			className={ classesFor( 'link', { element: 'icon' } ) }
			aria-hidden="true"
		>
			<span
				style={ {
					display: 'inline-block',
					width: '1rem',
					height: '1rem',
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
		</span>
	) : null;

	// Parts of the preview another design system can change through the
	// `awt.componentPreview` filter: `icon` (null leaves it out) and `end`,
	// shown after the text.
	const parts = applyFilters(
		'awt.componentPreview',
		{ icon: iconEl, end: null },
		{ component: 'link', attributes }
	);
	const shownIcon = parts && 'icon' in parts ? parts.icon : iconEl;
	const end = parts ? parts.end : null;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Link', 'awt-blocks' ) }>
					<ComponentNotes
						component="link"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<LinkField
						label={ __( 'URL', 'awt-blocks' ) }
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
					{ showInline && (
						<ToggleControl
							label={ __( 'Inline style', 'awt-blocks' ) }
							checked={ inline }
							onChange={ ( v ) => setAttributes( { inline: v } ) }
						/>
					) }
					{ showVisited && (
						<ToggleControl
							label={ __( 'Show visited state', 'awt-blocks' ) }
							checked={ visited }
							onChange={ ( v ) =>
								setAttributes( { visited: v } )
							}
						/>
					) }
					{ showDisabled && (
						<ToggleControl
							label={ __( 'Disabled', 'awt-blocks' ) }
							checked={ disabled }
							onChange={ ( v ) =>
								setAttributes( { disabled: v } )
							}
						/>
					) }
				</PanelBody>
				<PanelBody
					title={
						showIcon
							? __( 'Target & icon', 'awt-blocks' )
							: __( 'Target', 'awt-blocks' )
					}
					initialOpen={ false }
				>
					<SelectControl
						label={ __( 'Target', 'awt-blocks' ) }
						value={ target }
						options={ TARGET_OPTIONS }
						onChange={ ( v ) => setAttributes( { target: v } ) }
					/>
					<TextControl
						label={ __( 'Link relationship', 'awt-blocks' ) }
						value={ rel }
						onChange={ ( v ) => setAttributes( { rel: v } ) }
						help={ __(
							'Optional. Sets the rel attribute. New-tab links already get “noopener noreferrer”.',
							'awt-blocks'
						) }
					/>
					{ showIcon && (
						<IconPicker
							label={ __( 'Trailing icon', 'awt-blocks' ) }
							help={ __(
								'Search the Carbon icon library, or leave empty for none.',
								'awt-blocks'
							) }
							value={ iconName }
							onChange={ ( v ) =>
								setAttributes( { iconName: v } )
							}
						/>
					) }
				</PanelBody>
			</InspectorControls>

			{ /* Mirror render.php's `<a>{text}<span class="…icon">{svg}</span></a>`
			     structure. RichText holds the text as a <span> inside the outer
			     <a>; the trailing icon then sits as the next child inside the
			     anchor so editor matches published exactly when iconName is set. */ }
			<a
				{ ...useBlockProps( { className: classes } ) }
				href={ href || undefined }
				onClick={ ( e ) => e.preventDefault() }
			>
				<RichText
					identifier="text"
					tagName="span"
					value={ text }
					onChange={ ( v ) => setAttributes( { text: v } ) }
					placeholder={ __( 'Link text', 'awt-blocks' ) }
					allowedFormats={ [] }
					disableLineBreaks
					{ ...enterProps }
					onRemove={ onRemove }
				/>
				{ shownIcon }
				{ end }
			</a>
		</>
	);
}
