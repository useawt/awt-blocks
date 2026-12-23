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
import { keepClickInLabel } from '../shared/label-click';
import InvalidMessageControl from '../shared/invalid-message-control';
import classesFor from '../shared/classes-for';
import defaultLabel from '../shared/default-label';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';
import { applyFilters } from '@wordpress/hooks';
import metadata from './block.json';

const SIZE_OPTIONS = [
	{ label: 'Small (sm)', value: 'sm' },
	{ label: 'Medium (md)', value: 'md' },
	{ label: 'Large (lg)', value: 'lg' },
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
		placeholder,
		helperText,
		invalid,
		invalidText,
		warn,
		warnText,
		disabled,
		required,
		size,
		hideLabel,
		showLabel,
		hidePasswordLabel,
		autocomplete,
		carbonDefault,
	} = attributes;
	const id = `awt-pi-${ clientId.slice( 0, 8 ) }`;
	// An emptied label keeps its default, as on the page.
	const showDefault = defaultLabel(
		metadata,
		'showLabel',
		__( 'Show password', 'awt-blocks' )
	);
	const hideDefault = defaultLabel(
		metadata,
		'hidePasswordLabel',
		__( 'Hide password', 'awt-blocks' )
	);

	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js).
	const wrapperClasses = [
		classesFor( 'password-input', { invalid, warn } ),
		fieldFrameClass( carbonDefault ),
	]
		.filter( Boolean )
		.join( ' ' );

	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out.
	const sizeChoices = componentOptions(
		'password-input',
		'size',
		SIZE_OPTIONS,
		attributes
	);
	const show = ( setting ) =>
		componentOptions( 'password-input', setting, true, attributes ) !==
		null;

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them. Another design system can arrange the same parts
	// differently through `awt.componentPreview`. Free draws no status icon
	// here, on the page or in the editor.
	let message = null;
	if ( invalid && invalidText ) {
		message = invalidText;
	} else if ( warn && ! invalid && warnText ) {
		message = warnText;
	}
	const parts = {
		label: (
			<RichText
				identifier="label"
				tagName="label"
				htmlFor={ id }
				onClick={ keepClickInLabel }
				className={ classesFor( 'password-input', {
					element: 'label',
					hideLabel,
				} ) }
				value={ label }
				onChange={ ( v ) => setAttributes( { label: v } ) }
				placeholder={ __( 'Label', 'awt-blocks' ) }
				allowedFormats={ [] }
			/>
		),
		control: (
			<input
				id={ id }
				type="password"
				className={ classesFor( 'password-input', {
					element: 'input',
					size,
					invalid,
					warn,
				} ) }
				placeholder={ placeholder }
				disabled={ disabled }
				readOnly
				aria-invalid={ invalid ? 'true' : undefined }
			/>
		),
		toggle: (
			<button
				type="button"
				className={ classesFor( 'password-input', {
					element: 'toggle',
				} ) }
				aria-label={ showLabel.trim() || showDefault }
				disabled={ disabled }
				onClick={ ( e ) => e.preventDefault() }
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 16 16"
					width="16"
					height="16"
					fill="currentColor"
					aria-hidden="true"
					focusable="false"
				>
					<path d="M8 3C4.5 3 1.7 5 .3 8 1.7 11 4.5 13 8 13c3.5 0 6.3-2 7.7-5C14.3 5 11.5 3 8 3zm0 8.5c-1.9 0-3.5-1.6-3.5-3.5S6.1 4.5 8 4.5s3.5 1.6 3.5 3.5S9.9 11.5 8 11.5z" />
					<circle cx="8" cy="8" r="2" />
				</svg>
			</button>
		),
		icon: null,
		message: message ? (
			<div
				className={ classesFor( 'password-input', {
					element: 'message',
				} ) }
			>
				{ message }
			</div>
		) : null,
		helper: helperText ? (
			<div
				className={ classesFor( 'password-input', {
					element: 'helper',
				} ) }
			>
				{ helperText }
			</div>
		) : null,
	};
	const ownLayout = ( p ) => (
		<>
			{ p.label }
			<div
				className={ classesFor( 'password-input', {
					element: 'outer-wrapper',
				} ) }
			>
				<div
					className={ classesFor( 'password-input', {
						element: 'field-wrapper',
						invalid,
						warn,
					} ) }
					// Carbon reveals the error message from `[data-invalid]`,
					// not from the `--invalid` class. Mirrors render.php; see
					// the note in text-input/edit.js.
					data-invalid={ invalid ? 'true' : undefined }
				>
					{ p.control }
					{ p.toggle }
					{ p.icon }
				</div>
				{ p.message }
			</div>
			{ p.helper }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout },
		{ component: 'password-input', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Password input', 'awt-blocks' ) }>
					<ComponentNotes
						component="password-input"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<TextControl
						label={ __( 'Name', 'awt-blocks' ) }
						value={ name }
						onChange={ ( v ) => setAttributes( { name: v } ) }
					/>
					<TextControl
						label={ __( 'Placeholder', 'awt-blocks' ) }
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
						label={ __( 'Required', 'awt-blocks' ) }
						checked={ required }
						onChange={ ( v ) => setAttributes( { required: v } ) }
					/>
					<ToggleControl
						label={ __( 'Disabled', 'awt-blocks' ) }
						checked={ disabled }
						onChange={ ( v ) => setAttributes( { disabled: v } ) }
					/>
					<ToggleControl
						label={ __( 'Visually hide label', 'awt-blocks' ) }
						checked={ hideLabel }
						onChange={ ( v ) => setAttributes( { hideLabel: v } ) }
					/>
					<TextControl
						label={ __( 'Autocomplete', 'awt-blocks' ) }
						value={ autocomplete }
						onChange={ ( v ) =>
							setAttributes( { autocomplete: v } )
						}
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
					title={ __( 'Toggle button labels', 'awt-blocks' ) }
					initialOpen={ false }
				>
					<TextControl
						label={ __( 'Show-password label', 'awt-blocks' ) }
						value={ showLabel }
						placeholder={ showDefault }
						onChange={ ( v ) => setAttributes( { showLabel: v } ) }
					/>
					<TextControl
						label={ __( 'Hide-password label', 'awt-blocks' ) }
						value={ hidePasswordLabel }
						placeholder={ hideDefault }
						onChange={ ( v ) =>
							setAttributes( { hidePasswordLabel: v } )
						}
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
					{ show( 'warn' ) && (
						<>
							<ToggleControl
								label={ __( 'Warning', 'awt-blocks' ) }
								checked={ warn }
								onChange={ ( v ) =>
									setAttributes( { warn: v } )
								}
							/>
							<TextControl
								label={ __( 'Warning message', 'awt-blocks' ) }
								value={ warnText }
								onChange={ ( v ) =>
									setAttributes( { warnText: v } )
								}
								disabled={ ! warn }
							/>
						</>
					) }
				</PanelBody>
			</InspectorControls>
			<div { ...useBlockProps( { className: wrapperClasses } ) }>
				{ layout( parts ) }
			</div>
		</>
	);
}
