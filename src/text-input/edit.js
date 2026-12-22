import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
	ExternalLink,
} from '@wordpress/components';
import { iconMaskImage } from '../shared/icon-picker';
import CarbonDefaultToggle, {
	fieldFrameClass,
} from '../shared/carbon-default-toggle';
import { keepClickInLabel } from '../shared/label-click';
import InvalidMessageControl from '../shared/invalid-message-control';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';
import { applyFilters } from '@wordpress/hooks';

// Status icon — mirrors render.php's `icon( 'warning--filled', 16, ... )` call.
// `warning--filled` for invalid (red triangle with !); `warning--alt--filled`
// for warning (yellow triangle with !). Both come from the Carbon icon set so
// the editor preview uses the same SVG file the front-end inlines.
const StatusIcon = ( { variant } ) => {
	const slug =
		variant === 'invalid' ? 'warning--filled' : 'warning--alt--filled';
	const cls = classesFor( 'text-input', {
		element: 'icon',
		invalid: variant === 'invalid',
		warn: variant === 'warning',
	} );
	return (
		<span className={ cls } aria-hidden="true">
			<span
				style={ {
					display: 'inline-block',
					width: '1rem',
					height: '1rem',
					background:
						variant === 'invalid'
							? 'var(--cds-support-error, #da1e28)'
							: 'var(--cds-support-warning, #f1c21b)',
					WebkitMaskImage: iconMaskImage( slug, [ 32 ] ),
					maskImage: iconMaskImage( slug, [ 32 ] ),
					WebkitMaskRepeat: 'no-repeat',
					maskRepeat: 'no-repeat',
					WebkitMaskPosition: 'center',
					maskPosition: 'center',
					WebkitMaskSize: 'contain',
					maskSize: 'contain',
				} }
			/>
		</span>
	);
};

const TYPE_OPTIONS = [
	{ label: 'Text', value: 'text' },
	{ label: 'Email', value: 'email' },
	{ label: 'Password', value: 'password' },
	{ label: 'Tel', value: 'tel' },
	{ label: 'URL', value: 'url' },
	{ label: 'Search', value: 'search' },
	{ label: 'Number', value: 'number' },
];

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
		type,
		placeholder,
		value,
		helperText,
		invalid,
		invalidText,
		warn,
		warnText,
		disabled,
		readonly,
		required,
		size,
		hideLabel,
		inline,
		fluid,
		maxlength,
		pattern,
		autocomplete,
		carbonDefault,
	} = attributes;
	const id = `awt-ti-${ clientId.slice( 0, 8 ) }`;

	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js).
	const wrapperClasses = [
		classesFor( 'text-input', {
			inline,
			readonly,
			fluid,
			invalid,
			warn,
		} ),
		fieldFrameClass( carbonDefault ),
	]
		.filter( Boolean )
		.join( ' ' );

	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out.
	const sizeChoices = componentOptions(
		'text-input',
		'size',
		SIZE_OPTIONS,
		attributes
	);
	const show = ( setting ) =>
		componentOptions( 'text-input', setting, true, attributes ) !== null;
	const usageDoc = applyFilters(
		'awt.componentDocs',
		{
			label: __( 'Carbon usage guidelines', 'awt-blocks' ),
			url: 'https://carbondesignsystem.com/components/text-input/usage/',
		},
		{ block: blockName, setting: 'inline' }
	);

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them. Another design system can arrange the same parts
	// differently through `awt.componentPreview`.
	let message = null;
	if ( invalid && invalidText ) {
		message = invalidText;
	} else if ( warn && ! invalid && warnText ) {
		message = warnText;
	}
	let statusIcon = null;
	if ( invalid ) {
		statusIcon = <StatusIcon variant="invalid" />;
	} else if ( warn ) {
		statusIcon = <StatusIcon variant="warning" />;
	}
	const parts = {
		label: (
			<RichText
				identifier="label"
				tagName="label"
				htmlFor={ id }
				onClick={ keepClickInLabel }
				className={ classesFor( 'text-input', {
					element: 'label',
					inline,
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
			<input
				id={ id }
				type={ type }
				className={ classesFor( 'text-input', {
					element: 'input',
					size,
					invalid,
					warn,
				} ) }
				placeholder={ placeholder }
				defaultValue={ value }
				disabled={ disabled }
				readOnly={ readonly || true /* keep stable in editor */ }
			/>
		),
		icon: statusIcon,
		message: message ? (
			<div
				className={ classesFor( 'text-input', { element: 'message' } ) }
			>
				{ message }
			</div>
		) : null,
		helper: helperText ? (
			<div
				className={ classesFor( 'text-input', { element: 'helper' } ) }
			>
				{ helperText }
			</div>
		) : null,
	};
	const ownLayout = ( p ) => (
		<>
			{ p.label }
			<div
				className={ classesFor( 'text-input', {
					element: 'outer-wrapper',
				} ) }
			>
				<div
					className={ classesFor( 'text-input', {
						element: 'field-wrapper',
						invalid,
						warn,
					} ) }
					// Carbon reveals the error message from `[data-invalid]`
					// on this element, not from the `--invalid` class (which
					// is ours, and which Carbon styles nowhere). Without it
					// the message stays `display: none`. Mirrors render.php.
					data-invalid={ invalid ? 'true' : undefined }
				>
					{ p.control }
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
		{ component: 'text-input', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Field', 'awt-blocks' ) }>
					<ComponentNotes
						component="text-input"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<TextControl
						label={ __( 'Name', 'awt-blocks' ) }
						value={ name }
						onChange={ ( v ) => setAttributes( { name: v } ) }
					/>
					<SelectControl
						label={ __( 'Type', 'awt-blocks' ) }
						value={ type }
						options={ TYPE_OPTIONS }
						onChange={ ( v ) => setAttributes( { type: v } ) }
						help={ __(
							'Sets the phone keyboard, autofill and browser checks. Most types look the same on desktop.',
							'awt-blocks'
						) }
					/>
					<TextControl
						label={ __( 'Placeholder', 'awt-blocks' ) }
						value={ placeholder }
						onChange={ ( v ) =>
							setAttributes( { placeholder: v } )
						}
					/>
					<TextControl
						label={ __( 'Default value', 'awt-blocks' ) }
						value={ value }
						onChange={ ( v ) => setAttributes( { value: v } ) }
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
						label={ __( 'Read-only', 'awt-blocks' ) }
						checked={ readonly }
						onChange={ ( v ) => setAttributes( { readonly: v } ) }
					/>
					<ToggleControl
						label={ __( 'Visually hide label', 'awt-blocks' ) }
						checked={ hideLabel }
						onChange={ ( v ) => setAttributes( { hideLabel: v } ) }
					/>
					{ show( 'inline' ) && (
						<ToggleControl
							label={ __( 'Inline layout', 'awt-blocks' ) }
							help={ __(
								'Puts the label beside the field.',
								'awt-blocks'
							) }
							checked={ inline }
							onChange={ ( v ) => setAttributes( { inline: v } ) }
						/>
					) }
					{ usageDoc && usageDoc.url && usageDoc.label && (
						<p
							style={ {
								margin: '-4px 0 12px',
								fontSize: '0.8125rem',
							} }
						>
							<ExternalLink href={ usageDoc.url }>
								{ usageDoc.label }
							</ExternalLink>
						</p>
					) }
					{ show( 'fluid' ) && (
						<ToggleControl
							label={ __( 'Fluid layout', 'awt-blocks' ) }
							help={ __(
								'Puts the label inside the field. Suited to data-entry forms.',
								'awt-blocks'
							) }
							checked={ fluid }
							onChange={ ( v ) => setAttributes( { fluid: v } ) }
						/>
					) }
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
				<PanelBody
					title={ __( 'Constraints', 'awt-blocks' ) }
					initialOpen={ false }
				>
					<TextControl
						label={ __( 'Max length', 'awt-blocks' ) }
						type="number"
						value={ maxlength }
						onChange={ ( v ) =>
							setAttributes( { maxlength: Number( v ) || 0 } )
						}
					/>
					<TextControl
						label={ __(
							'Pattern (regular expression)',
							'awt-blocks'
						) }
						value={ pattern }
						onChange={ ( v ) => setAttributes( { pattern: v } ) }
					/>
					<TextControl
						label={ __( 'Autocomplete', 'awt-blocks' ) }
						value={ autocomplete }
						onChange={ ( v ) =>
							setAttributes( { autocomplete: v } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			<div { ...useBlockProps( { className: wrapperClasses } ) }>
				{ layout( parts ) }
			</div>
		</>
	);
}
