import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody, TextControl, ToggleControl } from '@wordpress/components';
import { useEffect, useRef } from '@wordpress/element';
import { keepClickInLabel } from '../shared/label-click';
import InvalidMessageControl from '../shared/invalid-message-control';

export default function Edit( {
	attributes,
	name: blockName,
	setAttributes,
	clientId,
} ) {
	const {
		label,
		name,
		value,
		checked,
		disabled,
		indeterminate,
		required,
		helperText,
		invalid,
		invalidText,
	} = attributes;
	const id = `awt-cb-${ clientId.slice( 0, 8 ) }`;

	// The partially-checked state has no HTML attribute — it is a property only —
	// so React cannot express it as a prop and the preview drew an indeterminate
	// checkbox as a plain empty one. Setting the property is what makes Carbon's
	// `:indeterminate` rule draw the dash. The front end does the same thing in
	// view.js.
	const inputRef = useRef( null );
	useEffect( () => {
		if ( inputRef.current ) {
			inputRef.current.indeterminate = !! indeterminate;
		}
	}, [ indeterminate ] );

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Checkbox', 'awt-blocks' ) }>
					<TextControl
						label={ __( 'Name', 'awt-blocks' ) }
						value={ name }
						onChange={ ( v ) => setAttributes( { name: v } ) }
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
						label={ __(
							'Indeterminate (partially checked)',
							'awt-blocks'
						) }
						checked={ indeterminate }
						onChange={ ( v ) =>
							setAttributes( { indeterminate: v } )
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
			<div
				{ ...useBlockProps( {
					className: 'cds--form-item cds--checkbox-wrapper',
				} ) }
			>
				{ /* Controlled `checked` (not `defaultChecked`): browsers ignore
				     `readOnly` on checkboxes, so an uncontrolled input lets a
				     canvas click toggle it. Controlled + no onChange makes React
				     revert the click, keeping the preview at the "Checked by
				     default" attribute. */ }
				<input
					ref={ inputRef }
					type="checkbox"
					id={ id }
					className="cds--checkbox"
					checked={ !! checked }
					disabled={ disabled }
					readOnly
					// A preview: out of the Tab order, so a new checkbox puts
					// the cursor in its label and Tab skips a box that does
					// nothing here.
					tabIndex={ -1 }
				/>
				{ /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- cancels the label's hand-off of a click to its input (src/shared/label-click.js); adds no behaviour of its own. */ }
				<label
					htmlFor={ id }
					className="cds--checkbox-label"
					onClick={ keepClickInLabel }
				>
					<RichText
						identifier="label"
						tagName="span"
						className="cds--checkbox-label-text"
						value={ label }
						onChange={ ( v ) => setAttributes( { label: v } ) }
						placeholder={ __( 'Checkbox label', 'awt-blocks' ) }
						allowedFormats={ [] }
						disableLineBreaks
					/>
				</label>
				{ helperText && (
					<div className="cds--form__helper-text">{ helperText }</div>
				) }
				{ invalid && invalidText && (
					<div className="cds--form-requirement">{ invalidText }</div>
				) }
			</div>
		</>
	);
}
