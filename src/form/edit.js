import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
} from '@wordpress/block-editor';
import {
	PanelBody,
	TextControl,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import PremiumNotice from '../shared/premium-notice';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';

// The Legend's heading level. h2 by default; under a section with its own
// h2, the form's title belongs a level below it.
const LEVEL_OPTIONS = [
	{ value: '2', label: __( 'Heading 2 (default)', 'awt-blocks' ) },
	{ value: '3', label: __( 'Heading 3', 'awt-blocks' ) },
	{ value: '4', label: __( 'Heading 4', 'awt-blocks' ) },
	{ value: '5', label: __( 'Heading 5', 'awt-blocks' ) },
	{ value: '6', label: __( 'Heading 6', 'awt-blocks' ) },
];

const METHOD_OPTIONS = [
	{ label: 'POST', value: 'post' },
	{ label: 'GET', value: 'get' },
];

// Every field block, the button, and a little text. Text area, Password
// input, Select and Dropdown were missing until 2026-12-22, and Tile group
// until 2026-12-26, so the editor refused to put them in a form.
const ALLOWED = [
	'awt/text-input',
	'awt/text-area',
	'awt/password-input',
	'awt/select',
	'awt/dropdown',
	'awt/checkbox',
	'awt/radio-button-group',
	'awt/tile-group',
	'awt/toggle',
	'awt/button',
	'core/paragraph',
	'core/heading',
];

const TEMPLATE = [
	[
		'awt/text-input',
		{ label: 'Email', type: 'email', name: 'email', required: true },
	],
	[ 'awt/button', { text: 'Submit', kind: 'primary' } ],
];

export default function Edit( { attributes, setAttributes } ) {
	const {
		action,
		method,
		enctype,
		novalidate,
		ariaLabel,
		legend,
		description,
		level,
	} = attributes;
	// render.php prints h2 for any level it does not know.
	const TitleTag = /^[2-6]$/.test( String( level ) ) ? `h${ level }` : 'h2';
	const levelChoices = componentOptions(
		'form',
		'level',
		LEVEL_OPTIONS,
		attributes
	);
	// The classes are the active design system's, as render.php asks
	// `classes_for()` (src/shared/classes-for.js), with the block's
	// attributes. An empty answer leaves the class attribute out.
	const blockProps = useBlockProps( {
		className: classesFor( 'form', { attributes } ) || undefined,
	} );
	const headerClass =
		classesFor( 'form', { element: 'header', attributes } ) || undefined;
	const titleClass =
		classesFor( 'form', { element: 'title', attributes } ) || undefined;
	const descriptionClass =
		classesFor( 'form', { element: 'description', attributes } ) ||
		undefined;
	const innerProps = useInnerBlocksProps(
		{},
		{ allowedBlocks: ALLOWED, template: TEMPLATE, orientation: 'vertical' }
	);

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them: the header around the title and description when
	// there is one, then the fields. Another design system can arrange the
	// same parts differently through `awt.componentPreview`.
	const parts = {
		title: legend ? (
			<TitleTag className={ titleClass }>{ legend }</TitleTag>
		) : null,
		description: description ? (
			<p className={ descriptionClass }>{ description }</p>
		) : null,
		fields: <div { ...innerProps } />,
	};
	const ownLayout = ( p ) => (
		<>
			{ ( p.title || p.description ) && (
				<div className={ headerClass }>
					{ p.title }
					{ p.description }
				</div>
			) }
			{ p.fields }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout },
		{ component: 'form', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Form', 'awt-blocks' ) }>
					<ComponentNotes
						component="form"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<TextControl
						label={ __( 'Action URL', 'awt-blocks' ) }
						value={ action }
						onChange={ ( v ) => setAttributes( { action: v } ) }
					/>
					<SelectControl
						label={ __( 'Method', 'awt-blocks' ) }
						value={ method }
						options={ METHOD_OPTIONS }
						onChange={ ( v ) => setAttributes( { method: v } ) }
					/>
					<TextControl
						label={ __( 'Encoding (enctype)', 'awt-blocks' ) }
						value={ enctype }
						onChange={ ( v ) => setAttributes( { enctype: v } ) }
						help={ __(
							'Use multipart/form-data if the form uploads files.',
							'awt-blocks'
						) }
					/>
					<ToggleControl
						label={ __(
							'Skip browser validation (novalidate)',
							'awt-blocks'
						) }
						checked={ novalidate }
						onChange={ ( v ) => setAttributes( { novalidate: v } ) }
					/>
					<TextControl
						label={ __(
							'Accessible name (aria-label)',
							'awt-blocks'
						) }
						value={ ariaLabel }
						onChange={ ( v ) => setAttributes( { ariaLabel: v } ) }
					/>
					<PremiumNotice
						feature="form-checks"
						attributes={ attributes }
						setAttributes={ setAttributes }
						title={ __(
							'Check fields before sending',
							'awt-blocks'
						) }
						description={ __(
							'Check every field when someone sends the form, and show the Invalid message next to each field to fix.',
							'awt-blocks'
						) }
					/>
				</PanelBody>
				<PanelBody
					title={ __( 'Header', 'awt-blocks' ) }
					initialOpen={ false }
				>
					<TextControl
						label={ __( 'Legend', 'awt-blocks' ) }
						value={ legend }
						onChange={ ( v ) => setAttributes( { legend: v } ) }
						help={ __(
							'Shows as a heading at the top of the form.',
							'awt-blocks'
						) }
					/>
					{ levelChoices && (
						<SelectControl
							label={ __( 'Legend heading level', 'awt-blocks' ) }
							value={ level }
							options={ withSavedValue(
								levelChoices,
								level,
								LEVEL_OPTIONS
							) }
							onChange={ ( v ) => setAttributes( { level: v } ) }
						/>
					) }
					<TextControl
						label={ __( 'Description', 'awt-blocks' ) }
						value={ description }
						onChange={ ( v ) =>
							setAttributes( { description: v } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			<form { ...blockProps } onSubmit={ ( e ) => e.preventDefault() }>
				{ layout( parts ) }
			</form>
		</>
	);
}
