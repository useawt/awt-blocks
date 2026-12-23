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
import { keepClickInLabel } from '../shared/label-click';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';

const SIZE_OPTIONS = [
	{ label: 'Small (sm)', value: 'sm' },
	{ label: 'Medium (md)', value: 'md' },
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const {
		label,
		name,
		size,
		toggled,
		disabled,
		readonly,
		labelA,
		labelB,
		hideLabel,
	} = attributes;
	const id = `awt-toggle-${ clientId.slice( 0, 8 ) }`;

	// The settings this sidebar shows, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves a control out, and
	// the State labels panel goes when both of its fields do.
	const sizeChoices = componentOptions(
		'toggle',
		'size',
		SIZE_OPTIONS,
		attributes
	);
	const showLabelA =
		componentOptions( 'toggle', 'labelA', true, attributes ) !== null;
	const showLabelB =
		componentOptions( 'toggle', 'labelB', true, attributes ) !== null;

	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js). An empty answer leaves
	// the class attribute out. Carbon's `--sm` modifier targets
	// `.cds--toggle__appearance--sm` (the inner span), NOT the wrapper; see
	// render.php for the longer story.
	const rootClass = classesFor( 'toggle', { disabled } ) || undefined;

	// The preview's parts, and free's own arrangement of them. Another design
	// system can arrange the same parts differently through
	// `awt.componentPreview`. `label` is the <label> holding `text` and
	// `switch`, so a layout can give it other children with cloneElement and
	// keep its click handling; `text` is the label's editable text alone;
	// `switch` the switch with its On or Off word.
	const text = (
		<RichText
			identifier="label"
			tagName="span"
			className={
				classesFor( 'toggle', {
					element: 'label-text',
					hide_label: hideLabel,
				} ) || undefined
			}
			value={ label }
			onChange={ ( v ) => setAttributes( { label: v } ) }
			placeholder={ __( 'Toggle label', 'awt-blocks' ) }
			allowedFormats={ [] }
			disableLineBreaks
		/>
	);
	const switchPart = (
		<span
			className={
				classesFor( 'toggle', { element: 'appearance', size } ) ||
				undefined
			}
		>
			<span
				className={
					classesFor( 'toggle', { element: 'switch', toggled } ) ||
					undefined
				}
			></span>
			<span
				className={
					classesFor( 'toggle', { element: 'text' } ) || undefined
				}
				aria-hidden="true"
			>
				{ toggled ? labelB : labelA }
			</span>
		</span>
	);
	const parts = {
		control: (
			<input
				type="checkbox"
				id={ id }
				className={
					classesFor( 'toggle', { element: 'button' } ) || undefined
				}
				role="switch"
				aria-checked={ toggled }
				defaultChecked={ toggled }
				disabled={ disabled }
				readOnly
				// A preview: out of the Tab order, so a new toggle puts
				// the cursor in its label and Tab skips a switch that
				// does nothing here.
				tabIndex={ -1 }
			/>
		),
		label: (
			// eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- cancels the label's hand-off of a click to its input (src/shared/label-click.js); adds no behaviour of its own.
			<label
				htmlFor={ id }
				className={
					classesFor( 'toggle', { element: 'label' } ) || undefined
				}
				onClick={ keepClickInLabel }
			>
				{ text }
				{ switchPart }
			</label>
		),
		text,
		switch: switchPart,
	};
	// Mirrors render.php: the input, then its label with the switch inside.
	const ownLayout = ( p ) => (
		<>
			{ p.control }
			{ p.label }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout },
		{ component: 'toggle', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Toggle', 'awt-blocks' ) }>
					<ComponentNotes
						component="toggle"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<TextControl
						label={ __( 'Name', 'awt-blocks' ) }
						value={ name }
						onChange={ ( v ) => setAttributes( { name: v } ) }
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
						label={ __( 'On by default', 'awt-blocks' ) }
						checked={ toggled }
						onChange={ ( v ) => setAttributes( { toggled: v } ) }
					/>
					<ToggleControl
						label={ __( 'Visually hide label', 'awt-blocks' ) }
						checked={ hideLabel }
						onChange={ ( v ) => setAttributes( { hideLabel: v } ) }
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
				</PanelBody>
				{ ( showLabelA || showLabelB ) && (
					<PanelBody
						title={ __( 'State labels', 'awt-blocks' ) }
						initialOpen={ false }
					>
						{ showLabelA && (
							<TextControl
								label={ __( 'Off state label', 'awt-blocks' ) }
								value={ labelA }
								onChange={ ( v ) =>
									setAttributes( { labelA: v } )
								}
							/>
						) }
						{ showLabelB && (
							<TextControl
								label={ __( 'On state label', 'awt-blocks' ) }
								value={ labelB }
								onChange={ ( v ) =>
									setAttributes( { labelB: v } )
								}
							/>
						) }
					</PanelBody>
				) }
			</InspectorControls>
			<div { ...useBlockProps( { className: 'awt-block-wrap' } ) }>
				<div className={ rootClass }>{ layout( parts ) }</div>
			</div>
		</>
	);
}
