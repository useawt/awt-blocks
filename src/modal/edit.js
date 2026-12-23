import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import {
	PanelBody,
	TextControl,
	SelectControl,
	ToggleControl,
	Notice,
} from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import PremiumNotice from '../shared/premium-notice';
import LinkField from '../shared/link-field';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';

const TEMPLATE = [ [ 'core/paragraph', { content: 'Modal body content.' } ] ];

const TARGET_OPTIONS = [
	{ label: 'Same window', value: '' },
	{ label: 'New tab/window', value: '_blank' },
	{ label: 'Parent frame', value: '_parent' },
	{ label: 'Top frame', value: '_top' },
];

const SIZE_OPTIONS = [
	{ label: 'sm', value: 'sm' },
	{ label: 'md', value: 'md' },
	{ label: 'lg', value: 'lg' },
	{ label: 'xs', value: 'xs' },
];

// The front-end modal is display:none until opened, so the editor draws a
// dashed "preview frame" where authors can see + edit its content.
const OWN_STYLE = {
	border: '1px dashed var(--cds-border-strong, #8d8d8d)',
	padding: 'var(--cds-spacing-05, 1rem)',
	background: 'var(--cds-layer-01, #f4f4f4)',
};

export default function Edit( { attributes, setAttributes } ) {
	// onClickFunction stays in block.json for round-trip of Premium-authored
	// content, but the editor only shows the Premium upsell (no control).
	const {
		id,
		heading,
		label,
		size,
		primaryAction,
		secondaryAction,
		danger,
		primaryHref,
		primaryTarget,
		primaryRel,
	} = attributes;

	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out.
	const sizeChoices = componentOptions(
		'modal',
		'size',
		SIZE_OPTIONS,
		attributes
	);
	const shows = ( setting ) =>
		componentOptions( 'modal', setting, true, attributes ) !== null;

	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js). An empty answer leaves
	// the class attribute out.
	const classOf = ( element, variants ) =>
		classesFor( 'modal', { element, ...variants } ) || undefined;

	const innerProps = useInnerBlocksProps(
		{ className: classOf( 'content' ) },
		{ template: TEMPLATE }
	);

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them. Another design system can arrange the same parts
	// differently through `awt.componentPreview`, and change the frame around
	// them: its style (null for none) and a class added to it.
	const primaryClass = classOf( 'primary-button', { danger: !! danger } );
	let primary = null;
	// Blank label means no primary button, the same as the secondary below and
	// the same as render.php. Without this the editor drew an empty blue
	// rectangle for a modal whose content carries its own submit button.
	if ( primaryAction.trim() ) {
		primary = primaryHref ? (
			<a
				href={ primaryHref }
				className={ primaryClass }
				onClick={ ( e ) => e.preventDefault() }
			>
				{ primaryAction }
			</a>
		) : (
			<button type="button" className={ primaryClass }>
				{ primaryAction }
			</button>
		);
	}
	const parts = {
		notice: (
			<Notice status="info" isDismissible={ false }>
				{ __(
					'Editing preview. On your site, the modal stays hidden until a visitor opens it.',
					'awt-blocks'
				) }
			</Notice>
		),
		label: label ? (
			<p className={ classOf( 'header-label' ) }>{ label }</p>
		) : null,
		heading: (
			<RichText
				identifier="heading"
				tagName="h2"
				className={ classOf( 'header-heading' ) }
				value={ heading }
				onChange={ ( v ) => setAttributes( { heading: v } ) }
				placeholder={ __( 'Modal heading', 'awt-blocks' ) }
				allowedFormats={ [] }
				disableLineBreaks
			/>
		),
		content: <div { ...innerProps } />,
		secondary: secondaryAction.trim() ? (
			<button type="button" className={ classOf( 'cancel-button' ) }>
				{ secondaryAction }
			</button>
		) : null,
		primary,
	};
	const ownLayout = ( p ) => (
		<>
			{ p.notice }
			{ p.label }
			{ p.heading }
			{ p.content }
			{ /* No labels, no footer: render.php leaves it out too. */ }
			{ ( p.secondary || p.primary ) && (
				<div className={ classOf( 'footer' ) }>
					{ p.secondary }
					{ p.primary }
				</div>
			) }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout, style: OWN_STYLE, className: '' },
		{ component: 'modal', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;
	const style = preview && 'style' in preview ? preview.style : OWN_STYLE;
	const blockProps = useBlockProps( {
		className: [ 'awt-modal-preview', preview?.className ]
			.filter( Boolean )
			.join( ' ' ),
		style: style || undefined,
	} );

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Modal', 'awt-blocks' ) }
					initialOpen={ true }
				>
					<ComponentNotes
						component="modal"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<TextControl
						label={ __( 'Modal ID', 'awt-blocks' ) }
						help={ __(
							'Enter this ID in a Modal opener block to open the modal. A link to the page that ends in # and this ID opens it when the page loads.',
							'awt-blocks'
						) }
						value={ id }
						onChange={ ( v ) => setAttributes( { id: v } ) }
					/>
					{ shows( 'label' ) && (
						<TextControl
							label={ __(
								'Optional label (above heading)',
								'awt-blocks'
							) }
							value={ label }
							onChange={ ( v ) => setAttributes( { label: v } ) }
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
					{ shows( 'primaryAction' ) && (
						<TextControl
							label={ __( 'Primary action label', 'awt-blocks' ) }
							value={ primaryAction }
							onChange={ ( v ) =>
								setAttributes( { primaryAction: v } )
							}
						/>
					) }
					{ shows( 'secondaryAction' ) && (
						<TextControl
							label={ __(
								'Secondary action label',
								'awt-blocks'
							) }
							help={ __(
								'Leave empty for a modal with only one button.',
								'awt-blocks'
							) }
							value={ secondaryAction }
							onChange={ ( v ) =>
								setAttributes( { secondaryAction: v } )
							}
						/>
					) }
					{ shows( 'danger' ) && (
						<ToggleControl
							label={ __( 'Danger styling', 'awt-blocks' ) }
							checked={ danger }
							onChange={ ( v ) => setAttributes( { danger: v } ) }
						/>
					) }
				</PanelBody>
				<PanelBody
					title={ __( 'Primary action link', 'awt-blocks' ) }
					initialOpen={ false }
				>
					<LinkField
						label={ __(
							'URL (turns the primary button into a link)',
							'awt-blocks'
						) }
						value={ primaryHref }
						onChange={ ( v ) =>
							setAttributes( { primaryHref: v } )
						}
					/>
					<SelectControl
						label={ __( 'Target', 'awt-blocks' ) }
						value={ primaryTarget }
						options={ TARGET_OPTIONS }
						onChange={ ( v ) =>
							setAttributes( { primaryTarget: v } )
						}
						disabled={ ! primaryHref }
					/>
					<TextControl
						label={ __( 'Link relationship', 'awt-blocks' ) }
						value={ primaryRel }
						onChange={ ( v ) => setAttributes( { primaryRel: v } ) }
						help={ __(
							'Optional. Sets the rel attribute. New-tab links already get “noopener noreferrer”.',
							'awt-blocks'
						) }
						disabled={ ! primaryHref }
					/>
				</PanelBody>
				<PanelBody
					title={ __(
						'When the primary button is clicked',
						'awt-blocks'
					) }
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
			<div { ...blockProps }>{ layout( parts ) }</div>
		</>
	);
}
