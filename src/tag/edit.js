import { __, sprintf } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	ToggleControl,
	TextControl,
} from '@wordpress/components';
import LinkField from '../shared/link-field';
import { useRowEnter } from '../shared/row-enter';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
	hasComponentNotes,
} from '../shared/component-settings';

const TYPE_OPTIONS = [
	'red',
	'magenta',
	'purple',
	'blue',
	'cyan',
	'teal',
	'green',
	'gray',
	'cool-gray',
	'warm-gray',
	'outline',
	'high-contrast',
].map( ( t ) => ( { label: t, value: t } ) );

const SIZE_OPTIONS = [
	{ label: 'sm', value: 'sm' },
	{ label: 'md', value: 'md' },
	{ label: 'lg', value: 'lg' },
];

const TARGET_OPTIONS = [
	{ label: 'Same window', value: '' },
	{ label: 'New tab/window', value: '_blank' },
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
		'awt/tag',
		{ text: '' },
		attributes.text,
		insertBlocksAfter
	);
	const { text, type, size, filter, href, target, rel } = attributes;
	const isLink = !! href;
	// A linked tag renders as an <a>; a dismissible (filter) tag has a close
	// <button>. The two are mutually exclusive — a link wins.
	const showClose = filter && ! isLink;
	// Named as on the page, "Dismiss Region: us-east" (render.php).
	const box = document.createElement( 'textarea' );
	box.innerHTML = ( text || '' ).replace( /<[^>]*>/g, '' );
	const labelText = box.value.trim();
	const Wrapper = isLink ? 'a' : 'span';

	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out;
	// 'link' is the whole Link panel. A tag that already has a link or a
	// dismiss button keeps it either way.
	const typeChoices = componentOptions(
		'tag',
		'type',
		TYPE_OPTIONS,
		attributes
	);
	const sizeChoices = componentOptions(
		'tag',
		'size',
		SIZE_OPTIONS,
		attributes
	);
	const shows = ( setting ) =>
		componentOptions( 'tag', setting, true, attributes ) !== null;
	const showFilter = shows( 'filter' );
	const showLink = shows( 'link' );

	// A panel with no control and no note left in it is left out.
	const showPanel =
		typeChoices ||
		sizeChoices ||
		showFilter ||
		hasComponentNotes( 'tag', attributes );

	// The preview asks the active design system for its classes, with the
	// variants render.php passes (src/shared/classes-for.js).
	const rootClass =
		[
			classesFor( 'tag', { type, size, filter: showClose } ),
			isLink ? 'awt-tag--link' : null,
		]
			.filter( Boolean )
			.join( ' ' ) || undefined;
	const labelClass = classesFor( 'tag', { element: 'label' } ) || undefined;
	const closeClass =
		classesFor( 'tag', { element: 'close-icon' } ) || undefined;

	const blockProps = useBlockProps( {
		className: rootClass,
		// Real href would navigate away in the editor — prevent it so the block
		// stays selectable/editable. render.php emits a working link.
		...( isLink ? { href, onClick: ( e ) => e.preventDefault() } : {} ),
	} );
	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody title={ __( 'Tag', 'awt-blocks' ) }>
						<ComponentNotes
							component="tag"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
						{ typeChoices && (
							<SelectControl
								label={ __( 'Color', 'awt-blocks' ) }
								value={ type }
								options={ withSavedValue(
									typeChoices,
									type,
									TYPE_OPTIONS
								) }
								onChange={ ( v ) =>
									setAttributes( { type: v } )
								}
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
								onChange={ ( v ) =>
									setAttributes( { size: v } )
								}
							/>
						) }
						{ showFilter && (
							<ToggleControl
								label={ __(
									'Filter (dismissible)',
									'awt-blocks'
								) }
								help={
									isLink
										? __(
												'Not available when the tag is a link.',
												'awt-blocks'
										  )
										: undefined
								}
								checked={ filter }
								disabled={ isLink }
								onChange={ ( v ) =>
									setAttributes( { filter: v } )
								}
							/>
						) }
					</PanelBody>
				) }
				{ showLink && (
					<PanelBody
						title={ __( 'Link', 'awt-blocks' ) }
						initialOpen={ false }
					>
						<LinkField
							label={ __(
								'URL (makes the tag a link)',
								'awt-blocks'
							) }
							value={ href }
							onChange={ ( v ) => setAttributes( { href: v } ) }
						/>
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
				) }
			</InspectorControls>
			<Wrapper { ...blockProps }>
				<RichText
					identifier="text"
					tagName="span"
					className={ labelClass }
					value={ text }
					onChange={ ( v ) => setAttributes( { text: v } ) }
					placeholder={ __( 'Tag label', 'awt-blocks' ) }
					allowedFormats={ [] }
					disableLineBreaks
					{ ...enterProps }
					onRemove={ onRemove }
				/>
				{ showClose && (
					<button
						type="button"
						className={ closeClass }
						aria-label={
							labelText
								? sprintf(
										/* translators: %s: the tag's label, for example "Region: us-east". */
										__( 'Dismiss %s', 'awt-blocks' ),
										labelText
								  )
								: __( 'Dismiss', 'awt-blocks' )
						}
						tabIndex={ -1 }
						onClick={ ( e ) => e.preventDefault() }
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 32 32"
							width="16"
							height="16"
							fill="currentColor"
							aria-hidden="true"
							focusable="false"
						>
							<path d="M24 9.4L22.6 8 16 14.6 9.4 8 8 9.4 14.6 16 8 22.6 9.4 24 16 17.4 22.6 24 24 22.6 17.4 16z" />
						</svg>
					</button>
				) }
			</Wrapper>
		</>
	);
}
