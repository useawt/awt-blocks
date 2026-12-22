import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import {
	PanelBody,
	TextControl,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import CarbonDefaultToggle, {
	fieldFrameClass,
} from '../shared/carbon-default-toggle';
import OptionsField from '../shared/options-field';
import { keepClickInLabel } from '../shared/label-click';
import InvalidMessageControl from '../shared/invalid-message-control';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';
import { applyFilters } from '@wordpress/hooks';

const SIZE_OPTIONS = [
	{ label: 'sm', value: 'sm' },
	{ label: 'md', value: 'md' },
	{ label: 'lg', value: 'lg' },
];

export default function Edit( {
	attributes,
	name: blockName,
	setAttributes,
	clientId,
} ) {
	const {
		label,
		name,
		helperText,
		invalid,
		invalidText,
		disabled,
		required,
		size,
		hideLabel,
		placeholder,
		options,
		carbonDefault,
	} = attributes;
	const id = `awt-select-${ clientId.slice( 0, 8 ) }`;

	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js).
	const wrapperClasses = [
		classesFor( 'select', { invalid } ),
		fieldFrameClass( carbonDefault ),
	]
		.filter( Boolean )
		.join( ' ' );

	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out.
	const sizeChoices = componentOptions(
		'select',
		'size',
		SIZE_OPTIONS,
		attributes
	);
	const show = ( setting ) =>
		componentOptions( 'select', setting, true, attributes ) !== null;

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them. Another design system can arrange the same parts
	// differently through `awt.componentPreview`. `icon` is the chevron,
	// `status` the error icon.
	const parts = {
		label: (
			<RichText
				identifier="label"
				tagName="label"
				htmlFor={ id }
				onClick={ keepClickInLabel }
				className={ classesFor( 'select', {
					element: 'label',
					hideLabel,
				} ) }
				value={ label }
				onChange={ ( v ) => setAttributes( { label: v } ) }
				placeholder={ __( 'Label', 'awt-blocks' ) }
				allowedFormats={ [] }
				disableLineBreaks
			/>
		),
		control: (
			<select
				id={ id }
				className={ classesFor( 'select', {
					element: 'input',
					size,
					invalid,
				} ) }
				disabled={ disabled }
				defaultValue=""
			>
				{ /* Visible + disabled, never `hidden`: see render.php. */ }
				{ !! placeholder && (
					<option value="" disabled>
						{ placeholder }
					</option>
				) }
				{ ( options || [] ).map( ( o ) => (
					<option key={ o.value } value={ o.value }>
						{ o.label }
					</option>
				) ) }
			</select>
		),
		icon: (
			<svg
				className={ classesFor( 'select', { element: 'chevron' } ) }
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 16 16"
				width="16"
				height="16"
				fill="currentColor"
				aria-hidden="true"
				focusable="false"
			>
				<path d="M8 11L3 6l.7-.7L8 9.6l4.3-4.3.7.7z" />
			</svg>
		),
		// Carbon's error icon, as render.php's `icon( 'warning--filled', 16,
		// … )`. No `fill` attribute: Carbon's CSS fills it from the
		// wrapper's `data-invalid`.
		status: invalid ? (
			<svg
				className={ classesFor( 'select', { element: 'icon' } ) }
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 16 16"
				width="16"
				height="16"
				aria-hidden="true"
				focusable="false"
			>
				<path d="M8,1C4.2,1,1,4.2,1,8s3.2,7,7,7s7-3.1,7-7S11.9,1,8,1z M7.5,4h1v5h-1C7.5,9,7.5,4,7.5,4z M8,12.2c-0.4,0-0.8-0.4-0.8-0.8s0.3-0.8,0.8-0.8c0.4,0,0.8,0.4,0.8,0.8S8.4,12.2,8,12.2z" />
			</svg>
		) : null,
		message:
			invalid && invalidText ? (
				<div
					className={ classesFor( 'select', { element: 'message' } ) }
				>
					{ invalidText }
				</div>
			) : null,
		helper: helperText ? (
			<div className={ classesFor( 'select', { element: 'helper' } ) }>
				{ helperText }
			</div>
		) : null,
	};
	const ownLayout = ( p ) => (
		<>
			{ p.label }
			<div
				className={ classesFor( 'select', {
					element: 'inner-wrapper',
				} ) }
				data-invalid={ invalid ? '' : undefined }
			>
				{ p.control }
				{ p.icon }
				{ p.status }
			</div>
			{ p.message }
			{ p.helper }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout },
		{ component: 'select', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Select', 'awt-blocks' ) }>
					<ComponentNotes
						component="select"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<TextControl
						label={ __( 'Name', 'awt-blocks' ) }
						value={ name }
						onChange={ ( v ) => setAttributes( { name: v } ) }
					/>
					<TextControl
						label={ __(
							'Placeholder (first option)',
							'awt-blocks'
						) }
						value={ placeholder }
						onChange={ ( v ) =>
							setAttributes( { placeholder: v } )
						}
					/>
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
					<ToggleControl
						label={ __( 'Disabled', 'awt-blocks' ) }
						checked={ disabled }
						onChange={ ( v ) => setAttributes( { disabled: v } ) }
					/>
					<ToggleControl
						label={ __( 'Required', 'awt-blocks' ) }
						checked={ required }
						onChange={ ( v ) => setAttributes( { required: v } ) }
					/>
					<ToggleControl
						label={ __( 'Visually hide label', 'awt-blocks' ) }
						checked={ hideLabel }
						onChange={ ( v ) => setAttributes( { hideLabel: v } ) }
					/>
					<OptionsField
						options={ options }
						onChange={ ( v ) => setAttributes( { options: v } ) }
					/>
				</PanelBody>
				{ show( 'carbonDefault' ) && (
					<PanelBody
						title={ __( 'Style', 'awt-blocks' ) }
						initialOpen={ false }
					>
						<CarbonDefaultToggle
							value={ carbonDefault }
							onChange={ ( v ) =>
								setAttributes( { carbonDefault: v } )
							}
						/>
					</PanelBody>
				) }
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
			<div { ...useBlockProps( { className: wrapperClasses } ) }>
				{ layout( parts ) }
			</div>
		</>
	);
}
