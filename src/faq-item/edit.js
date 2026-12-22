import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody, ToggleControl, SelectControl } from '@wordpress/components';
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
		{
			content:
				'Write the answer here. You can use paragraphs, lists, code and links.',
		},
	],
];

const LEVEL_OPTIONS = [
	{ value: '2', label: __( 'Heading 2', 'awt-blocks' ) },
	{ value: '3', label: __( 'Heading 3 (default)', 'awt-blocks' ) },
	{ value: '4', label: __( 'Heading 4', 'awt-blocks' ) },
	{ value: '5', label: __( 'Heading 5', 'awt-blocks' ) },
	{ value: '6', label: __( 'Heading 6', 'awt-blocks' ) },
];

// Classes for one part: the design system's, then the FAQ question's own.
const withOwn = ( classes, own ) =>
	[ classes, own ].filter( Boolean ).join( ' ' ) || undefined;

export default function Edit( { attributes, setAttributes, context } ) {
	const { question, defaultExpanded, level } = attributes;
	const HeadingTag = `h${ level }`;
	const inAccordion = !! context?.[ 'awt/accordion/size' ];

	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out.
	// They also hear whether the question sits in an Accordion
	// (`inAccordion`): another design system may draw a lone question with
	// no heading, where the heading level does nothing.
	const where = { inAccordion };
	const levelChoices = componentOptions(
		'faq-item',
		'level',
		LEVEL_OPTIONS,
		attributes,
		where
	);
	const showDefaultExpanded =
		componentOptions(
			'faq-item',
			'defaultExpanded',
			true,
			attributes,
			where
		) !== null;
	// A panel with no control and no note left in it is left out.
	const showPanel =
		levelChoices ||
		showDefaultExpanded ||
		hasComponentNotes( 'faq-item', attributes, where );

	// The preview asks the active design system for the accordion's classes,
	// as render.php does (src/shared/classes-for.js), and keeps the FAQ
	// question's own awt-faq-item* classes beside them.
	const headingClass = classesFor( 'accordion', { element: 'heading' } );
	const titleClass = classesFor( 'accordion', { element: 'title' } );
	const contentClass = classesFor( 'accordion', { element: 'content' } );
	const arrowClass = classesFor( 'accordion', { element: 'arrow' } );
	const blockProps = useBlockProps( {
		className: withOwn(
			'awt-faq-item',
			classesFor( 'accordion', {
				element: 'item',
				defaultExpanded: !! defaultExpanded,
			} )
		),
	} );
	const innerProps = useInnerBlocksProps(
		{ className: withOwn( contentClass, 'awt-faq-item__answer' ) },
		{ template: TEMPLATE }
	);

	// The preview's parts and free's own arrangement of them, which mirrors
	// render.php. Another design system can change the root element and
	// arrange the same parts differently through `awt.componentPreview`.
	const parts = {
		title: (
			<RichText
				identifier="question"
				tagName="span"
				className={ withOwn( titleClass, 'awt-faq-item__question' ) }
				value={ question }
				onChange={ ( v ) => setAttributes( { question: v } ) }
				placeholder={ __( 'Question?', 'awt-blocks' ) }
				allowedFormats={ [] }
			/>
		),
		arrow: (
			<svg
				className={ arrowClass || undefined }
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
				className="awt-faq-item__question-heading"
				style={ { margin: 0 } }
			>
				<button
					type="button"
					className={ withOwn(
						headingClass,
						'awt-faq-item__trigger'
					) }
					aria-expanded={ defaultExpanded ? 'true' : 'false' }
					style={ {
						background: 'transparent',
						border: 0,
						borderBlockEnd:
							'1px solid var(--cds-border-subtle, #e0e0e0)',
						padding: '0.75rem 0',
						inlineSize: '100%',
						textAlign: 'start',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						font: 'inherit',
						color: 'inherit',
						cursor: 'pointer',
					} }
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
		{ tagName: inAccordion ? 'li' : 'div', layout: ownLayout },
		{ component: 'faq-item', attributes, inAccordion }
	);
	// Mirrors render.php: <li> only when an awt/accordion is above us (it
	// renders the <ul>), <div> when this question stands on its own, because a
	// lone <li> outside a list is an invalid list structure.
	const RootTag =
		( preview && preview.tagName ) || ( inAccordion ? 'li' : 'div' );
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody title={ __( 'FAQ question', 'awt-blocks' ) }>
						<ComponentNotes
							component="faq-item"
							attributes={ attributes }
							setAttributes={ setAttributes }
							context={ where }
						/>
						{ levelChoices && (
							<SelectControl
								label={ __(
									'Question heading level',
									'awt-blocks'
								) }
								help={ __(
									'The heading level for the question.',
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
					</PanelBody>
				) }
			</InspectorControls>
			<RootTag { ...blockProps }>{ layout( parts ) }</RootTag>
		</>
	);
}
