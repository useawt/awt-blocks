import { __ } from '@wordpress/i18n';
import CarbonDefaultToggle, {
	tileFrameClass,
} from '../shared/carbon-default-toggle';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import {
	Notice,
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { applyFilters } from '@wordpress/hooks';
import looksLikeUrl from '../shared/looks-like-url';
import LinkField from '../shared/link-field';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';
import containsLink, { containsControl } from './contains-link';

const VARIANT_OPTIONS = [
	{ value: 'default', label: __( 'Plain', 'awt-blocks' ) },
	{ value: 'clickable', label: __( 'Clickable (a link)', 'awt-blocks' ) },
	{
		value: 'selectable',
		label: __( 'Selectable (people pick it)', 'awt-blocks' ),
	},
	{
		value: 'expandable',
		label: __( 'Expandable (opens and closes)', 'awt-blocks' ),
	},
];

const TEMPLATE = [
	[ 'core/heading', { level: 3, content: 'Tile heading' } ],
	[
		'core/paragraph',
		{ content: 'Tile body text. Describe what this tile represents.' },
	],
];

// The icons render.php prints. The chevron of an expandable tile; Carbon's
// filled checkmark for a tile that is one of several; and Carbon's empty
// checkbox for a tile on its own, which starts unselected.
const svg = ( size, d ) => (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		viewBox={ `0 0 ${ size } ${ size }` }
		width="16"
		height="16"
		fill="currentColor"
		focusable="false"
	>
		<path d={ d } />
	</svg>
);
const CHEVRON = svg( 16, 'M8 11L3 6l.7-.7L8 9.6l4.3-4.3.7.7z' );
const CHECKMARK = svg(
	16,
	'M8,1C4.1,1,1,4.1,1,8c0,3.9,3.1,7,7,7s7-3.1,7-7C15,4.1,11.9,1,8,1z M7,11L4.3,8.3l0.9-0.8L7,9.3l4-3.9l0.9,0.8L7,11z'
);
const CHECKBOX = svg(
	32,
	'M26,4H6A2,2,0,0,0,4,6V26a2,2,0,0,0,2,2H26a2,2,0,0,0,2-2V6A2,2,0,0,0,26,4ZM6,26V6H26V26Z'
);

export default function Edit( { attributes, setAttributes, clientId } ) {
	const {
		variant,
		href,
		groupName,
		value,
		summary,
		defaultOpen,
		carbonDefault,
	} = attributes;

	const hasInnerLink = useSelect(
		( select ) =>
			variant === 'clickable' &&
			containsLink( select( blockEditorStore ).getBlocks( clientId ) ),
		[ clientId, variant ]
	);
	// A selectable tile with no group name is a checkbox as a whole.
	const hasInnerControl = useSelect(
		( select ) =>
			variant === 'selectable' &&
			! groupName &&
			containsControl( select( blockEditorStore ).getBlocks( clientId ) ),
		[ clientId, variant, groupName ]
	);
	// What the page draws. A clickable tile with no address, or with a link in
	// it, is a plain tile there (render.php).
	const link =
		variant === 'clickable' && ! hasInnerLink && looksLikeUrl( href );
	const drawn = variant === 'clickable' && ! link ? 'default' : variant;
	const radio = drawn === 'selectable' && !! groupName;

	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out.
	const variantChoices = componentOptions(
		'tile',
		'variant',
		VARIANT_OPTIONS,
		attributes
	);
	const shows = ( setting ) =>
		componentOptions( 'tile', setting, true, attributes ) !== null;
	const showCarbonDefault = shows( 'carbonDefault' );

	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js), and `link`: whether the
	// tile is a link on the page. An empty answer leaves the attribute out.
	const classes = [
		classesFor( 'tile', { variant: drawn, radio, link } ),
		// Mirrors tile_frame_class() on the server: an interactive tile gets a
		// border you can see at rest unless the author asks for Carbon's own
		// look. It goes with its setting: a design system that leaves that out
		// has no frame.
		showCarbonDefault && tileFrameClass( { carbonDefault }, drawn ),
	]
		.filter( Boolean )
		.join( ' ' );
	const blockProps = useBlockProps( {
		className: classes || undefined,
		// The tile is no link here, so this tells theme.css that a phone number
		// in it reads from left to right on a right-to-left site too.
		'data-awt-tel': link && /^\s*tel:/i.test( href ) ? '' : undefined,
	} );
	const innerProps = useInnerBlocksProps( {}, { template: TEMPLATE } );

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them, which mirrors render.php for each variant. Another
	// design system can arrange the same parts differently, in a root of its
	// own, through `awt.componentPreview`.
	const isExpandable = drawn === 'expandable';
	const isSelectable = drawn === 'selectable';
	let checkmark = null;
	if ( isSelectable ) {
		// Decoration, as on the page: the radio or aria-checked has the state.
		checkmark = radio ? (
			<span
				className={
					classesFor( 'tile', { element: 'checkmark' } ) || undefined
				}
				aria-hidden="true"
			>
				{ CHECKMARK }
			</span>
		) : (
			<span
				className={
					classesFor( 'tile', { element: 'checkmark-persistent' } ) ||
					undefined
				}
				aria-hidden="true"
			>
				{ CHECKBOX }
			</span>
		);
	}
	const parts = {
		content: isSelectable ? (
			<span { ...innerProps } />
		) : (
			<div { ...innerProps } />
		),
		summary: isExpandable ? summary : null,
		chevron: isExpandable ? (
			<span
				className={
					classesFor( 'tile', { element: 'chevron' } ) || undefined
				}
				aria-hidden="true"
			>
				{ CHEVRON }
			</span>
		) : null,
		checkmark,
	};
	const ownLayout = ( p ) => {
		if ( isExpandable ) {
			return (
				<>
					<summary
						className={
							classesFor( 'tile', { element: 'summary' } ) ||
							undefined
						}
					>
						<span className="cds--tile__summary-row">
							<span
								className={
									classesFor( 'tile', {
										element: 'summary-text',
									} ) || undefined
								}
							>
								{ p.summary }
							</span>
							{ p.chevron }
						</span>
					</summary>
					<div
						className={
							classesFor( 'tile', { element: 'content' } ) ||
							undefined
						}
					>
						{ p.content }
					</div>
				</>
			);
		}
		if ( isSelectable ) {
			return (
				<>
					{ p.checkmark }
					<span
						className={
							classesFor( 'tile', {
								element: 'selectable-content',
							} ) || undefined
						}
					>
						{ p.content }
					</span>
				</>
			);
		}
		return p.content;
	};
	const own = {
		tagName: isExpandable ? 'details' : 'div',
		layout: ownLayout,
	};
	const preview = applyFilters( 'awt.componentPreview', own, {
		component: 'tile',
		attributes,
		link,
		hasInnerLink,
	} );
	const Root = preview?.tagName || own.tagName;
	const layout =
		typeof preview?.layout === 'function' ? preview.layout : ownLayout;

	// What free's own arrangement needs on the root. A tile on its own is
	// `role="checkbox"`, as on the page and in Carbon. One of a group is a
	// plain <div> with the radio classes, not a <label> and not role="radio":
	// the page pairs a real radio button with a label, and the canvas has
	// neither the button nor a group around it, so a <label> would label
	// nothing and a lone role="radio" would announce a radio button that
	// belongs to no group.
	const rootProps =
		layout === ownLayout && isSelectable && ! radio
			? { role: 'checkbox', 'aria-checked': 'false', tabIndex: 0 }
			: {};
	if ( Root === 'details' ) {
		rootProps.open = defaultOpen;
	}

	const inspector = (
		<InspectorControls>
			<PanelBody title={ __( 'Tile', 'awt-blocks' ) }>
				<ComponentNotes
					component="tile"
					attributes={ attributes }
					setAttributes={ setAttributes }
				/>
				{ variantChoices && (
					<SelectControl
						label={ __( 'Variant', 'awt-blocks' ) }
						value={ variant }
						options={ withSavedValue(
							variantChoices,
							variant,
							VARIANT_OPTIONS
						) }
						onChange={ ( v ) => setAttributes( { variant: v } ) }
					/>
				) }
				{ hasInnerLink && (
					<Notice status="warning" isDismissible={ false }>
						{ __(
							"This tile contains a link, so it can't be a link too. Remove the inner link to make the whole tile clickable.",
							'awt-blocks'
						) }
					</Notice>
				) }
				{ variant === 'clickable' && shows( 'href' ) && (
					<>
						<LinkField
							label={ __( 'Link URL', 'awt-blocks' ) }
							help={ __(
								'The address this tile links to. Without one, the tile is plain.',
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
					</>
				) }
				{ hasInnerControl && layout === ownLayout && (
					<Notice status="warning" isDismissible={ false }>
						{ __(
							"This tile contains a link or a button. The whole tile is a checkbox, so screen readers can't reach anything inside it. Move the link or button out of the tile.",
							'awt-blocks'
						) }
					</Notice>
				) }
				{ variant === 'selectable' && (
					<>
						{ shows( 'groupName' ) && (
							<TextControl
								label={ __( 'Group name', 'awt-blocks' ) }
								help={ __(
									'Tiles with the same group name let people pick only one. Leave it empty for a tile that switches on and off by itself. Use a Tile group block to add a heading.',
									'awt-blocks'
								) }
								value={ groupName }
								onChange={ ( v ) =>
									setAttributes( { groupName: v } )
								}
							/>
						) }
						{ groupName && shows( 'value' ) && (
							<TextControl
								label={ __( 'Value', 'awt-blocks' ) }
								help={ __(
									'What this tile sends with a form, such as "large". Only needed in a form.',
									'awt-blocks'
								) }
								value={ value }
								onChange={ ( v ) =>
									setAttributes( { value: v } )
								}
							/>
						) }
					</>
				) }
				{ variant === 'expandable' && (
					<>
						{ shows( 'summary' ) && (
							<TextControl
								label={ __(
									'Summary (visible header)',
									'awt-blocks'
								) }
								value={ summary }
								onChange={ ( v ) =>
									setAttributes( { summary: v } )
								}
							/>
						) }
						{ shows( 'defaultOpen' ) && (
							<ToggleControl
								label={ __( 'Open by default', 'awt-blocks' ) }
								checked={ defaultOpen }
								onChange={ ( v ) =>
									setAttributes( { defaultOpen: v } )
								}
							/>
						) }
					</>
				) }
				{ showCarbonDefault &&
					( variant === 'selectable' || variant === 'clickable' ) && (
						<CarbonDefaultToggle
							value={ carbonDefault }
							onChange={ ( v ) =>
								setAttributes( { carbonDefault: v } )
							}
							help={ __(
								'Turn on for Carbon’s shaded panel with no border on selectable and clickable tiles. The default border is easier to see.',
								'awt-blocks'
							) }
						/>
					) }
			</PanelBody>
		</InspectorControls>
	);

	return (
		<>
			{ inspector }
			<Root { ...blockProps } { ...rootProps }>
				{ layout( parts ) }
			</Root>
		</>
	);
}
