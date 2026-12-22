import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	RichText,
	InspectorControls,
} from '@wordpress/block-editor';
import { PanelBody, TextControl, ToggleControl } from '@wordpress/components';
import { keepClickInLabel } from '../shared/label-click';
import classesFor from '../shared/classes-for';
import { ComponentNotes } from '../shared/component-settings';
import { applyFilters } from '@wordpress/hooks';

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { label, value, checked, disabled } = attributes;
	const id = `awt-rb-${ clientId.slice( 0, 8 ) }`;

	// The preview's parts and free's own arrangement of them, which another
	// design system can change through `awt.componentPreview`. Every class
	// comes from the active design system (src/shared/classes-for.js).
	const parts = {
		control: (
			<>
				{ /* Controlled `checked` (not `defaultChecked`): browsers ignore
			     `readOnly` on radios/checkboxes, so an uncontrolled input lets
			     a canvas click toggle the selection. A controlled value with
			     no onChange makes React revert the click, so the preview only
			     reflects the "Checked by default" attribute. */ }
				<input
					type="radio"
					id={ id }
					className={ classesFor( 'radio', {
						element: 'button-input',
					} ) }
					checked={ !! checked }
					disabled={ disabled }
					readOnly
				/>
			</>
		),
		label: (
			<>
				{ /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- cancels the label's hand-off of a click to its input (src/shared/label-click.js); adds no behaviour of its own. */ }
				<label
					htmlFor={ id }
					className={ classesFor( 'radio', {
						element: 'button-label',
					} ) }
					onClick={ keepClickInLabel }
				>
					<span
						className={ classesFor( 'radio', {
							element: 'button-appearance',
						} ) }
					></span>
					<RichText
						identifier="label"
						tagName="span"
						className={ classesFor( 'radio', {
							element: 'button-label-text',
						} ) }
						value={ label }
						onChange={ ( v ) => setAttributes( { label: v } ) }
						placeholder={ __( 'Option', 'awt-blocks' ) }
						allowedFormats={ [] }
					/>
				</label>
			</>
		),
	};
	const ownLayout = ( p ) => (
		<>
			{ p.control }
			{ p.label }
		</>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout },
		{ component: 'radio-button', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Radio button', 'awt-blocks' ) }>
					<ComponentNotes
						component="radio-button"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<TextControl
						label={ __( 'Value', 'awt-blocks' ) }
						value={ value }
						onChange={ ( v ) => setAttributes( { value: v } ) }
					/>
					<ToggleControl
						label={ __( 'Checked by default', 'awt-blocks' ) }
						checked={ checked }
						onChange={ ( v ) => setAttributes( { checked: v } ) }
					/>
					<ToggleControl
						label={ __( 'Disabled', 'awt-blocks' ) }
						checked={ disabled }
						onChange={ ( v ) => setAttributes( { disabled: v } ) }
					/>
				</PanelBody>
			</InspectorControls>
			<div
				{ ...useBlockProps( {
					className: classesFor( 'radio', {
						element: 'button-wrapper',
					} ),
				} ) }
			>
				{ layout( parts ) }
			</div>
		</>
	);
}
