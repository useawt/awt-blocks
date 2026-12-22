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
					className: [
						'cds--form-item cds--checkbox-wrapper',
						invalid ? 'cds--checkbox-wrapper--invalid' : null,
					]
						.filter( Boolean )
						.join( ' ' ),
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
				{ /* Mirrors render.php: Carbon's validation message, with its
				     error icon, before the helper text. */ }
				{ invalid && (
					<div className="cds--checkbox__validation-msg">
						<svg
							className="cds--checkbox__invalid-icon"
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
			</div>
		</>
	);
}
