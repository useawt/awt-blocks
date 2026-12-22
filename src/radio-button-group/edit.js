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
import InvalidMessageControl from '../shared/invalid-message-control';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';
import { applyFilters } from '@wordpress/hooks';

const TEMPLATE = [
	[
		'awt/radio-button',
		{ label: 'Option one', value: 'one', checked: true },
	],
	[ 'awt/radio-button', { label: 'Option two', value: 'two' } ],
];

const ORIENTATION = [
	{ label: 'Horizontal', value: 'horizontal' },
	{ label: 'Vertical', value: 'vertical' },
];

const LABEL_POSITION = [
	{ label: 'Left', value: 'left' },
	{ label: 'Right', value: 'right' },
];

export default function Edit( { attributes, name: blockName, setAttributes } ) {
	const {
		name,
		legend,
		orientation,
		labelPosition,
		helperText,
		invalid,
		invalidText,
		required,
	} = attributes;
	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js).
	const classes = classesFor( 'radio', {
		element: 'group-root',
		orientation,
		label_position: labelPosition,
		invalid,
	} );

	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out.
	const orientationChoices = componentOptions(
		'radio-button-group',
		'orientation',
		ORIENTATION,
		attributes
	);
	const labelPositionChoices = componentOptions(
		'radio-button-group',
		'labelPosition',
		LABEL_POSITION,
		attributes
	);

	const blockProps = useBlockProps( { className: classes } );
	const innerProps = useInnerBlocksProps(
		{},
		{
			template: TEMPLATE,
			allowedBlocks: [ 'awt/radio-button' ],
			orientation: orientation === 'vertical' ? 'vertical' : 'horizontal',
		}
	);

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them. Another design system can arrange the same parts
	// differently through `awt.componentPreview`. `items` holds the radio
	// buttons, `message` Carbon's validation message: the error icon and the
	// Invalid message.
	const parts = {
		legend: (
			<legend
				className={ classesFor( 'radio', { element: 'group-legend' } ) }
			>
				{ legend }
			</legend>
		),
		items: <div { ...innerProps } />,
		message: invalid ? (
			<div
				className={ classesFor( 'radio', {
					element: 'group-validation',
				} ) }
			>
				<svg
					className={ classesFor( 'radio', {
						element: 'group-icon',
					} ) }
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 16 16"
					width="16"
					height="16"
					aria-hidden="true"
					focusable="false"
				>
					<path d="M8,1C4.2,1,1,4.2,1,8s3.2,7,7,7s7-3.1,7-7S11.9,1,8,1z M7.5,4h1v5h-1C7.5,9,7.5,4,7.5,4z M8,12.2c-0.4,0-0.8-0.4-0.8-0.8s0.3-0.8,0.8-0.8c0.4,0,0.8,0.4,0.8,0.8S8.4,12.2,8,12.2z" />
				</svg>
				{ invalidText && (
					<div
						className={ classesFor( 'radio', {
							element: 'group-error',
						} ) }
					>
						{ invalidText }
					</div>
				) }
			</div>
		) : null,
		helper: helperText ? (
			<div
				className={ classesFor( 'radio', { element: 'group-helper' } ) }
			>
				{ helperText }
			</div>
		) : null,
	};
	// Mirrors render.php: the legend, the buttons, Carbon's validation
	// message, then the helper text.
	const ownLayout = ( p ) => (
		<>
			{ p.legend }
			{ p.items }
			{ p.message }
			{ p.helper }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout },
		{ component: 'radio-button-group', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Group', 'awt-blocks' ) }>
					<ComponentNotes
						component="radio-button-group"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<TextControl
						label={ __( 'Group name', 'awt-blocks' ) }
						help={ __(
							'Radio buttons with the same name let people pick only one.',
							'awt-blocks'
						) }
						value={ name }
						onChange={ ( v ) => setAttributes( { name: v } ) }
					/>
					<TextControl
						label={ __( 'Legend', 'awt-blocks' ) }
						value={ legend }
						onChange={ ( v ) => setAttributes( { legend: v } ) }
					/>
					{ orientationChoices && (
						<SelectControl
							label={ __( 'Orientation', 'awt-blocks' ) }
							value={ orientation }
							options={ withSavedValue(
								orientationChoices,
								orientation,
								ORIENTATION
							) }
							onChange={ ( v ) =>
								setAttributes( { orientation: v } )
							}
						/>
					) }
					{ labelPositionChoices && (
						<SelectControl
							label={ __( 'Label position', 'awt-blocks' ) }
							value={ labelPosition }
							options={ withSavedValue(
								labelPositionChoices,
								labelPosition,
								LABEL_POSITION
							) }
							onChange={ ( v ) =>
								setAttributes( { labelPosition: v } )
							}
						/>
					) }
					<ToggleControl
						label={ __( 'Required', 'awt-blocks' ) }
						checked={ required }
						onChange={ ( v ) => setAttributes( { required: v } ) }
					/>
				</PanelBody>
				<PanelBody
					title={ __( 'Help & validation', 'awt-blocks' ) }
					initialOpen={ false }
				>
					<TextControl
						label={ __( 'Helper text', 'awt-blocks' ) }
						value={ helperText }
						onChange={ ( v ) => setAttributes( { helperText: v } ) }
					/>
					<ToggleControl
						label={ __( 'Invalid', 'awt-blocks' ) }
						checked={ invalid }
						onChange={ ( v ) => setAttributes( { invalid: v } ) }
					/>
					<InvalidMessageControl
						name={ blockName }
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
				</PanelBody>
			</InspectorControls>
			<fieldset { ...blockProps }>{ layout( parts ) }</fieldset>
		</>
	);
}
