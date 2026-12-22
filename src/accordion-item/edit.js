import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	RichText,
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

const TEMPLATE = [
	[
		'core/paragraph',
		{ content: 'Section content. Replace with anything.' },
	],
];

const LEVEL_OPTIONS = [
	{ value: '2', label: __( 'Heading 2', 'awt-blocks' ) },
	{ value: '3', label: __( 'Heading 3 (default)', 'awt-blocks' ) },
	{ value: '4', label: __( 'Heading 4', 'awt-blocks' ) },
	{ value: '5', label: __( 'Heading 5', 'awt-blocks' ) },
	{ value: '6', label: __( 'Heading 6', 'awt-blocks' ) },
];

export default function Edit( { attributes, setAttributes } ) {
	const { title, defaultExpanded, disabled, level } = attributes;
	const HeadingTag = `h${ level }`;
	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out.
	const levelChoices = componentOptions(
		'accordion-item',
		'level',
		LEVEL_OPTIONS,
		attributes
	);
	const shows = ( setting ) =>
		componentOptions( 'accordion-item', setting, true, attributes ) !==
		null;
	const showDefaultExpanded = shows( 'defaultExpanded' );
	const showDisabled = shows( 'disabled' );

	// A panel with no control and no note left in it is left out.
	const showPanel =
		levelChoices ||
		showDefaultExpanded ||
		showDisabled ||
		hasComponentNotes( 'accordion-item', attributes );

	// The preview asks the active design system for its classes, with the
	// variants render.php passes (src/shared/classes-for.js). A disabled item
	// now looks disabled here too, as on the page.
	const headingClass =
		classesFor( 'accordion', { element: 'heading' } ) || undefined;
	const titleClass =
		classesFor( 'accordion', { element: 'title' } ) || undefined;
	const contentClass =
		classesFor( 'accordion', { element: 'content' } ) || undefined;
	const arrowClass =
		classesFor( 'accordion', { element: 'arrow' } ) || undefined;
	const blockProps = useBlockProps( {
		className:
			classesFor( 'accordion', {
				element: 'item',
				defaultExpanded: !! defaultExpanded,
				disabled: !! disabled,
			} ) || undefined,
	} );
	const innerProps = useInnerBlocksProps(
		{ className: contentClass },
		{ template: TEMPLATE }
	);

	// The preview's parts and free's own arrangement of them, which mirrors
	// render.php so Carbon's CSS (.cds--accordion__heading, the rotating
	// .cds--accordion__arrow, the --active variant) styles it as on the page.
	// Another design system can change the root element and arrange the same
	// parts differently through `awt.componentPreview`.
	const parts = {
		title: (
			<RichText
				identifier="title"
				tagName="span"
				className={ titleClass }
				value={ title }
				onChange={ ( v ) => setAttributes( { title: v } ) }
				placeholder={ __( 'Section title', 'awt-blocks' ) }
				allowedFormats={ [] }
			/>
		),
		arrow: (
			<svg
				className={ arrowClass }
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 16 16"
				width="16"
				height="16"
				focusable="false"
				aria-hidden="true"
			>
				<path d="M11 8L6 13l-.7-.7L9.6 8 5.3 3.7 6 3z" />
			</svg>
		),
		content: <div { ...innerProps } />,
	};
	const ownLayout = ( p ) => (
		<>
			<HeadingTag
				className="awt-accordion-item__heading"
				style={ { margin: 0 } }
			>
				<button
					type="button"
					className={ headingClass }
					aria-expanded={ defaultExpanded ? 'true' : 'false' }
					disabled={ disabled }
				>
					{ p.arrow }
					{ p.title }
				</button>
			</HeadingTag>
			{ p.content }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ tagName: 'li', layout: ownLayout },
		{ component: 'accordion-item', attributes }
	);
	const Root = ( preview && preview.tagName ) || 'li';
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody title={ __( 'Accordion item', 'awt-blocks' ) }>
						<ComponentNotes
							component="accordion-item"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
						{ levelChoices && (
							<SelectControl
								label={ __(
									'Title heading level',
									'awt-blocks'
								) }
								help={ __(
									'The heading level for the section title.',
									'awt-blocks'
								) }
								value={ level }
								options={ withSavedValue(
									levelChoices,
									level,
									LEVEL_OPTIONS
								) }
								onChange={ ( v ) =>
									setAttributes( { level: v } )
								}
							/>
						) }
						{ showDefaultExpanded && (
							<ToggleControl
								label={ __( 'Open by default', 'awt-blocks' ) }
								checked={ defaultExpanded }
								onChange={ ( v ) =>
									setAttributes( { defaultExpanded: v } )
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
				) }
			</InspectorControls>
			<Root { ...blockProps }>{ layout( parts ) }</Root>
		</>
	);
}
