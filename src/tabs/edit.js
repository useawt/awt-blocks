import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl, TextControl } from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
	hasComponentNotes,
} from '../shared/component-settings';

const ALLOWED = [ 'awt/tab', 'awt/tab-panel' ];
const TEMPLATE = [
	[ 'awt/tab', { label: 'Tab 1' } ],
	[ 'awt/tab', { label: 'Tab 2' } ],
	[
		'awt/tab-panel',
		{},
		[ [ 'core/paragraph', { content: 'First tab panel content.' } ] ],
	],
	[
		'awt/tab-panel',
		{},
		[ [ 'core/paragraph', { content: 'Second tab panel content.' } ] ],
	],
];

const ORIENTATION_OPTIONS = [
	{ label: __( 'Horizontal', 'awt-blocks' ), value: 'horizontal' },
	{ label: __( 'Vertical', 'awt-blocks' ), value: 'vertical' },
];

export default function Edit( { attributes, setAttributes } ) {
	const { orientation, ariaLabel } = attributes;
	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out;
	// a panel with no control and no note left in it is left out.
	const orientationChoices = componentOptions(
		'tabs',
		'orientation',
		ORIENTATION_OPTIONS,
		attributes
	);
	const showAriaLabel =
		componentOptions( 'tabs', 'ariaLabel', true, attributes ) !== null;
	const showPanel =
		orientationChoices ||
		showAriaLabel ||
		hasComponentNotes( 'tabs', attributes );

	// Pass blockProps to useInnerBlocksProps so our `cds--tabs` classes survive
	// the merge with Gutenberg's own block-list wrapper class.
	//
	// The published page nests a tab list inside this wrapper and keeps the panels
	// as its siblings. Reproducing that here would mean splitting tab vs tab-panel
	// children into two outputs, which InnerBlocks can't do — so the children stay
	// flat under this one wrapper and theme.css places them by block class.
	//
	// That also rules out putting the tab list's own class on this element: every
	// rule keyed on it expects the list to be a separate element inside
	// `.cds--tabs`, so here it would match nothing, and on a real inner element it
	// would treat the panels as tabs — laying them out beside the buttons in one
	// scrolling row, or inside the vertical layout's narrow first column. The
	// class-parity check records that as a deliberate difference.
	//
	// The classes are the active design system's, with the variants
	// render.php passes (src/shared/classes-for.js).
	const blockProps = useBlockProps( {
		className: classesFor( 'tabs', { orientation } ) || undefined,
	} );
	const { children, ...innerProps } = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED,
		template: TEMPLATE,
	} );

	// What another design system can change through `awt.componentPreview`:
	// the root element, and something drawn inside it before the tabs.
	const preview = applyFilters(
		'awt.componentPreview',
		{ tagName: 'div', start: null },
		{ component: 'tabs', attributes }
	);
	const Root = ( preview && preview.tagName ) || 'div';
	const start = preview ? preview.start : null;
	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody
						title={ __( 'Tabs', 'awt-blocks' ) }
						initialOpen={ true }
					>
						<ComponentNotes
							component="tabs"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
						{ orientationChoices && (
							<SelectControl
								label={ __( 'Orientation', 'awt-blocks' ) }
								value={ orientation }
								options={ withSavedValue(
									orientationChoices,
									orientation,
									ORIENTATION_OPTIONS
								) }
								onChange={ ( v ) =>
									setAttributes( { orientation: v } )
								}
							/>
						) }
						{ showAriaLabel && (
							<TextControl
								label={ __(
									'Accessible name (aria-label)',
									'awt-blocks'
								) }
								value={ ariaLabel }
								onChange={ ( v ) =>
									setAttributes( { ariaLabel: v } )
								}
							/>
						) }
					</PanelBody>
				) }
			</InspectorControls>
			<Root { ...innerProps }>
				{ start }
				{ children }
			</Root>
		</>
	);
}
