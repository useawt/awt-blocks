import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl, ToggleControl } from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
	hasComponentNotes,
} from '../shared/component-settings';

// A FAQ question is an accordion item that keeps its question in a heading,
// and renders the same <li> when it sits in here. The theme's FAQ pattern
// ships that nesting, so leaving it off this list only stopped an author
// adding, duplicating or dragging one in by hand.
const ALLOWED = [ 'awt/accordion-item', 'awt/faq-item' ];
const TEMPLATE = [
	[ 'awt/accordion-item', { title: 'First section' } ],
	[ 'awt/accordion-item', { title: 'Second section' } ],
];

const ALIGN_OPTIONS = [
	{ value: 'end', label: __( 'End', 'awt-blocks' ) },
	{ value: 'start', label: __( 'Start', 'awt-blocks' ) },
];

const SIZE_OPTIONS = [
	{ value: 'sm', label: 'sm' },
	{ value: 'md', label: 'md' },
	{ value: 'lg', label: 'lg' },
];

export default function Edit( { attributes, setAttributes } ) {
	const { align, size, singleOpen } = attributes;
	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out.
	const alignChoices = componentOptions(
		'accordion',
		'align',
		ALIGN_OPTIONS,
		attributes
	);
	const sizeChoices = componentOptions(
		'accordion',
		'size',
		SIZE_OPTIONS,
		attributes
	);
	const showSingleOpen =
		componentOptions( 'accordion', 'singleOpen', true, attributes ) !==
		null;

	// A panel with no control and no note left in it is left out.
	const showPanel =
		alignChoices ||
		sizeChoices ||
		showSingleOpen ||
		hasComponentNotes( 'accordion', attributes );

	// The preview asks the active design system for its classes, with the
	// variants render.php passes (src/shared/classes-for.js).
	const blockProps = useBlockProps( {
		className: classesFor( 'accordion', { align, size } ) || undefined,
	} );
	// Merge blockProps so the accordion's classes survive (previous
	// `{ ...blockProps } { ...innerProps }` spread dropped them).
	const { children, ...innerProps } = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED,
		template: TEMPLATE,
		orientation: 'vertical',
	} );

	// What another design system can change through `awt.componentPreview`:
	// the root element, and something drawn inside it before the items.
	const preview = applyFilters(
		'awt.componentPreview',
		{ tagName: 'ul', start: null },
		{ component: 'accordion', attributes }
	);
	const Root = ( preview && preview.tagName ) || 'ul';
	const start = preview ? preview.start : null;
	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody title={ __( 'Accordion', 'awt-blocks' ) }>
						<ComponentNotes
							component="accordion"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
						{ alignChoices && (
							<SelectControl
								label={ __( 'Arrow position', 'awt-blocks' ) }
								value={ align }
								options={ withSavedValue(
									alignChoices,
									align,
									ALIGN_OPTIONS
								) }
								onChange={ ( v ) =>
									setAttributes( { align: v } )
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
						{ showSingleOpen && (
							<ToggleControl
								label={ __(
									'Open one section at a time',
									'awt-blocks'
								) }
								help={ __(
									'Only one item can be open at a time. Opening one closes the others.',
									'awt-blocks'
								) }
								checked={ singleOpen }
								onChange={ ( v ) =>
									setAttributes( { singleOpen: v } )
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
