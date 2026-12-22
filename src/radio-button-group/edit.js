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
	const classes = [
		'cds--radio-button-group',
		`cds--radio-button-group--${ orientation }`,
		`cds--radio-button-group--label-${ labelPosition }`,
		invalid ? 'cds--radio-button-group--invalid' : null,
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( { className: classes } );
	const innerProps = useInnerBlocksProps(
		{},
		{
			template: TEMPLATE,
			allowedBlocks: [ 'awt/radio-button' ],
			orientation: orientation === 'vertical' ? 'vertical' : 'horizontal',
		}
	);

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Group', 'awt-blocks' ) }>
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
					<SelectControl
						label={ __( 'Orientation', 'awt-blocks' ) }
						value={ orientation }
						options={ ORIENTATION }
						onChange={ ( v ) =>
							setAttributes( { orientation: v } )
						}
					/>
					<SelectControl
						label={ __( 'Label position', 'awt-blocks' ) }
						value={ labelPosition }
						options={ LABEL_POSITION }
						onChange={ ( v ) =>
							setAttributes( { labelPosition: v } )
						}
					/>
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
			<fieldset { ...blockProps }>
				<legend className="cds--label">{ legend }</legend>
				<div { ...innerProps } />
				{ /* Mirrors render.php: Carbon's validation message, with its
				     error icon, before the helper text. */ }
				{ invalid && (
					<div className="cds--radio-button__validation-msg">
						<svg
							className="cds--radio-button__invalid-icon"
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
							<div className="cds--form-requirement">
								{ invalidText }
							</div>
						) }
					</div>
				) }
				{ helperText && (
					<div className="cds--form__helper-text">{ helperText }</div>
				) }
			</fieldset>
		</>
	);
}
