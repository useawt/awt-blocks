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
import { applyFilters } from '@wordpress/hooks';
import CarbonDefaultToggle, {
	fieldFrameClass,
} from '../shared/carbon-default-toggle';
import OptionsField from '../shared/options-field';
import InvalidMessageControl from '../shared/invalid-message-control';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';

const SIZE_OPTIONS = [
	{ label: 'sm', value: 'sm' },
	{ label: 'md', value: 'md' },
	{ label: 'lg', value: 'lg' },
];

export default function Edit( { attributes, name: blockName, setAttributes } ) {
	const {
		label,
		placeholder,
		helperText,
		invalid,
		invalidText,
		disabled,
		required,
		size,
		name,
		options,
		carbonDefault,
	} = attributes;

	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out.
	const sizeChoices = componentOptions(
		'dropdown',
		'size',
		SIZE_OPTIONS,
		attributes
	);
	const showStyle =
		componentOptions( 'dropdown', 'carbonDefault', true, attributes ) !==
		null;

	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js). An empty answer leaves
	// the class attribute out.
	const wrapperClasses = [
		classesFor( 'dropdown' ),
		fieldFrameClass( carbonDefault ),
	]
		.filter( Boolean )
		.join( ' ' );

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them. Another design system can arrange the same parts
	// differently through `awt.componentPreview`. `control` is the closed
	// list box with its button, and Carbon's error icon when invalid.
	const parts = {
		label: (
			<RichText
				identifier="label"
				tagName="label"
				className={
					classesFor( 'dropdown', { element: 'label' } ) || undefined
				}
				value={ label }
				onChange={ ( v ) => setAttributes( { label: v } ) }
				allowedFormats={ [] }
				placeholder={ __( 'Label', 'awt-blocks' ) }
				disableLineBreaks
			/>
		),
		control: (
			<div
				className={
					classesFor( 'dropdown', {
						element: 'inner',
						size,
						invalid,
						disabled,
					} ) || undefined
				}
				data-invalid={ invalid ? '' : undefined }
			>
				{ /* Carbon's error icon — mirrors render.php's
				     `icon( 'warning--filled', 16, … )`. No `fill`
				     attribute: Carbon's CSS fills it from the list
				     box's `data-invalid`. */ }
				{ invalid && (
					<svg
						className="cds--list-box__invalid-icon"
						xmlns="http://www.w3.org/2000/svg"
						viewBox="0 0 16 16"
						width="16"
						height="16"
						aria-hidden="true"
						focusable="false"
					>
						<path d="M8,1C4.2,1,1,4.2,1,8s3.2,7,7,7s7-3.1,7-7S11.9,1,8,1z M7.5,4h1v5h-1C7.5,9,7.5,4,7.5,4z M8,12.2c-0.4,0-0.8-0.4-0.8-0.8s0.3-0.8,0.8-0.8c0.4,0,0.8,0.4,0.8,0.8S8.4,12.2,8,12.2z" />
					</svg>
				) }
				<button
					type="button"
					className={
						classesFor( 'dropdown', { element: 'trigger' } ) ||
						undefined
					}
					aria-haspopup="listbox"
					aria-expanded="false"
					disabled={ disabled }
					onClick={ ( e ) => e.preventDefault() }
				>
					<span
						className={
							classesFor( 'dropdown', {
								element: 'trigger-label',
							} ) || undefined
						}
					>
						{ placeholder }
					</span>
					<div
						className={
							classesFor( 'dropdown', {
								element: 'menu-icon',
							} ) || undefined
						}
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
							<path d="M8 11L3 6l.7-.7L8 9.6l4.3-4.3.7.7z" />
						</svg>
					</div>
				</button>
			</div>
		),
		message:
			invalid && invalidText ? (
				<div
					className={
						classesFor( 'dropdown', { element: 'error' } ) ||
						undefined
					}
				>
					{ invalidText }
				</div>
			) : null,
		helper: helperText ? (
			<div
				className={
					classesFor( 'dropdown', { element: 'helper' } ) || undefined
				}
			>
				{ helperText }
			</div>
		) : null,
	};
	// Mirrors render.php: the label, the list box, then the Invalid message
	// and the helper text.
	const ownLayout = ( p ) => (
		<>
			{ p.label }
			{ p.control }
			{ p.message }
			{ p.helper }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout },
		{ component: 'dropdown', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Dropdown', 'awt-blocks' ) }>
					<ComponentNotes
						component="dropdown"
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
						label={ __( 'Disabled', 'awt-blocks' ) }
						checked={ disabled }
						onChange={ ( v ) => setAttributes( { disabled: v } ) }
					/>
					<ToggleControl
						label={ __( 'Required', 'awt-blocks' ) }
						checked={ required }
						onChange={ ( v ) => setAttributes( { required: v } ) }
					/>
					<OptionsField
						options={ options }
						onChange={ ( v ) => setAttributes( { options: v } ) }
					/>
				</PanelBody>
				{ showStyle && (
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
			{ /* Mirror render.php structure: outer .cds--dropdown__wrapper, then
			     a .cds--dropdown.cds--list-box.cds--list-box--<size> root which
			     contains a .cds--list-box__field BUTTON. Carbon's CSS rules key
			     off these specific class chains — without them the editor preview
			     misses border, focus ring, and density sizing. No inline styles. */ }
			<div
				{ ...useBlockProps( {
					className: wrapperClasses || undefined,
				} ) }
			>
				{ layout( parts ) }
			</div>
		</>
	);
}
