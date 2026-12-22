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
import PremiumNotice from '../shared/premium-notice';

const METHOD_OPTIONS = [
	{ label: 'POST', value: 'post' },
	{ label: 'GET', value: 'get' },
];

// Every field block, the button, and a little text. Text area, Password
// input, Select and Dropdown were missing until 2026-12-22, so the editor
// refused to put them in a form.
const ALLOWED = [
	'awt/text-input',
	'awt/text-area',
	'awt/password-input',
	'awt/select',
	'awt/dropdown',
	'awt/checkbox',
	'awt/radio-button-group',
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
	} = attributes;
	const blockProps = useBlockProps( { className: 'cds--form' } );
	const innerProps = useInnerBlocksProps(
		{},
		{ allowedBlocks: ALLOWED, template: TEMPLATE, orientation: 'vertical' }
	);

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Form', 'awt-blocks' ) }>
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
				{ ( legend || description ) && (
					<div className="cds--form__header">
						{ legend && (
							<h2 className="cds--form__title">{ legend }</h2>
						) }
						{ description && (
							<p className="cds--form__description">
								{ description }
							</p>
						) }
					</div>
				) }
				<div { ...innerProps } />
			</form>
		</>
	);
}
