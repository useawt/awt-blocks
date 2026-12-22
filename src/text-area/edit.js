import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody, TextControl, ToggleControl } from '@wordpress/components';
import CarbonDefaultToggle, {
	fieldFrameClass,
} from '../shared/carbon-default-toggle';
import { keepClickInLabel } from '../shared/label-click';
import InvalidMessageControl from '../shared/invalid-message-control';
import classesFor from '../shared/classes-for';
import { componentOptions, ComponentNotes } from '../shared/component-settings';
import { applyFilters } from '@wordpress/hooks';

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
		value,
		rows,
		cols,
		helperText,
		invalid,
		invalidText,
		warn,
		warnText,
		disabled,
		readonly,
		required,
		maxlength,
		hideLabel,
		carbonDefault,
	} = attributes;
	const id = `awt-ta-${ clientId.slice( 0, 8 ) }`;

	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js).
	const wrapperClasses = [
		classesFor( 'text-area', { readonly, invalid, warn } ),
		fieldFrameClass( carbonDefault ),
	]
		.filter( Boolean )
		.join( ' ' );

	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out.
	const show = ( setting ) =>
		componentOptions( 'text-area', setting, true, attributes ) !== null;

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them. Another design system can arrange the same parts
	// differently through `awt.componentPreview`. Free draws no counter.
	let message = null;
	if ( invalid && invalidText ) {
		message = invalidText;
	} else if ( warn && ! invalid && warnText ) {
		message = warnText;
	}
	let statusIcon = null;
	if ( invalid ) {
		statusIcon = (
			<svg
				focusable="false"
				preserveAspectRatio="xMidYMid meet"
				fill="currentColor"
				width="16"
				height="16"
				viewBox="0 0 16 16"
				aria-hidden="true"
				className={ classesFor( 'text-area', {
					element: 'icon',
					invalid: true,
				} ) }
				xmlns="http://www.w3.org/2000/svg"
			>
				<path d="M8,1C4.2,1,1,4.2,1,8s3.2,7,7,7s7-3.1,7-7S11.9,1,8,1z M7.5,4h1v5h-1V4z M8,12.2 c-0.4,0-0.8-0.4-0.8-0.8s0.3-0.8,0.8-0.8c0.4,0,0.8,0.4,0.8,0.8S8.4,12.2,8,12.2z" />
			</svg>
		);
	} else if ( warn ) {
		statusIcon = (
			<svg
				focusable="false"
				preserveAspectRatio="xMidYMid meet"
				fill="currentColor"
				width="16"
				height="16"
				viewBox="0 0 32 32"
				aria-hidden="true"
				className={ classesFor( 'text-area', {
					element: 'icon',
					warn: true,
				} ) }
				xmlns="http://www.w3.org/2000/svg"
			>
				<path
					fill="none"
					d="M16,26a1.5,1.5,0,1,1,1.5-1.5A1.5,1.5,0,0,1,16,26Zm-1.125-5h2.25V12h-2.25Z"
					data-icon-path="inner-path"
				/>
				<path d="M16.002,6.1714h-.004L4.6487,27.9966,4.6506,28H27.3494l.0019-.0034ZM14.875,12h2.25v9h-2.25ZM16,26a1.5,1.5,0,1,1,1.5-1.5A1.5,1.5,0,0,1,16,26Z" />
				<path d="M29,30H3a1,1,0,0,1-.8872-1.4614l13-25a1,1,0,0,1,1.7744,0l13,25A1,1,0,0,1,29,30ZM4.6507,28H27.3493l.0019-.0034L16.002,6.1714h-.004L4.6487,27.9966Z" />
			</svg>
		);
	}
	const parts = {
		label: (
			<RichText
				identifier="label"
				tagName="label"
				htmlFor={ id }
				onClick={ keepClickInLabel }
				className={ classesFor( 'text-area', {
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
			<textarea
				id={ id }
				className={ classesFor( 'text-area', {
					element: 'textarea',
					invalid,
					warn,
				} ) }
				placeholder={ placeholder }
				defaultValue={ value }
				rows={ rows }
				cols={ cols || undefined }
				disabled={ disabled }
				readOnly={ readonly || true }
			/>
		),
		icon: statusIcon,
		counter: null,
		message: message ? (
			<div
				className={ classesFor( 'text-area', { element: 'message' } ) }
			>
				{ message }
			</div>
		) : null,
		helper: helperText ? (
			<div className={ classesFor( 'text-area', { element: 'helper' } ) }>
				{ helperText }
			</div>
		) : null,
	};
	const ownLayout = ( p ) => (
		<>
			{ p.label }
			<div
				className={ classesFor( 'text-area', {
					element: 'inner-wrapper',
					invalid,
					warn,
				} ) }
				{ ...( invalid && { 'data-invalid': 'true' } ) }
				{ ...( ! invalid && warn && { 'data-warn': 'true' } ) }
			>
				{ p.control }
				{ p.icon }
			</div>
			{ p.counter }
			{ p.message }
			{ p.helper }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout },
		{ component: 'text-area', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Text area', 'awt-blocks' ) }>
					<ComponentNotes
						component="text-area"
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
					<TextControl
						label={ __( 'Default value', 'awt-blocks' ) }
						value={ value }
						onChange={ ( v ) => setAttributes( { value: v } ) }
					/>
					<TextControl
						label={ __( 'Rows', 'awt-blocks' ) }
						type="number"
						value={ rows }
						onChange={ ( v ) =>
							setAttributes( { rows: Number( v ) || 4 } )
						}
					/>
					<TextControl
						label={ __( 'Columns (0 = auto)', 'awt-blocks' ) }
						type="number"
						value={ cols }
						onChange={ ( v ) =>
							setAttributes( { cols: Number( v ) || 0 } )
						}
					/>
					<TextControl
						label={ __( 'Max length', 'awt-blocks' ) }
						type="number"
						value={ maxlength }
						onChange={ ( v ) =>
							setAttributes( { maxlength: Number( v ) || 0 } )
						}
					/>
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
			</InspectorControls>
			<div { ...useBlockProps( { className: wrapperClasses } ) }>
				{ layout( parts ) }
			</div>
		</>
	);
}
