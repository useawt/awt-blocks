import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody, TextControl, ToggleControl } from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	ComponentNotes,
	hasComponentNotes,
} from '../shared/component-settings';

export default function Edit( { attributes, setAttributes } ) {
	const { label, value, disabled } = attributes;
	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out;
	// a panel with no control and no note left in it is left out.
	const shows = ( setting ) =>
		componentOptions(
			'content-switcher-item',
			setting,
			true,
			attributes
		) !== null;
	const showValue = shows( 'value' );
	const showDisabled = shows( 'disabled' );
	const showPanel =
		showValue ||
		showDisabled ||
		hasComponentNotes( 'content-switcher-item', attributes );

	// Mirror render.php: a single Carbon content-switcher button. The
	// `cds--content-switcher-btn` class gives the segmented styling; the
	// `__label` span keeps the text above Carbon's selected-state overlay. The
	// classes are the active design system's, as render.php asks
	// (src/shared/classes-for.js). The parent marks the selected segment.
	const blockProps = useBlockProps( {
		className:
			classesFor( 'content-switcher', { element: 'btn' } ) || undefined,
		role: 'tab',
		'aria-selected': 'false',
	} );

	// Another design system can change the element through
	// `awt.componentPreview`. Only a button has a type and can be disabled.
	const preview = applyFilters(
		'awt.componentPreview',
		{ tagName: 'button' },
		{ component: 'content-switcher-item', attributes }
	);
	const Root = ( preview && preview.tagName ) || 'button';
	const buttonProps = Root === 'button' ? { type: 'button', disabled } : {};

	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody
						title={ __( 'Segment', 'awt-blocks' ) }
						initialOpen={ true }
					>
						<ComponentNotes
							component="content-switcher-item"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
						{ showValue && (
							<TextControl
								label={ __( 'Value (optional)', 'awt-blocks' ) }
								help={ __(
									'Only needed if your own code has to know which segment was picked. Leave it empty for ordinary content switching.',
									'awt-blocks'
								) }
								value={ value }
								onChange={ ( v ) =>
									setAttributes( { value: v } )
								}
							/>
						) }
						{ showDisabled && (
							<ToggleControl
								label={ __( 'Disabled', 'awt-blocks' ) }
								checked={ disabled }
								onChange={ ( v ) =>
									setAttributes( { disabled: v } )
								}
							/>
						) }
					</PanelBody>
				) }
			</InspectorControls>
			<Root
				{ ...blockProps }
				{ ...buttonProps }
				onClick={ ( e ) => e.preventDefault() }
			>
				<RichText
					identifier="label"
					tagName="span"
					className={
						classesFor( 'content-switcher', {
							element: 'label',
						} ) || undefined
					}
					value={ label }
					onChange={ ( v ) => setAttributes( { label: v } ) }
					placeholder={ __( 'Segment label', 'awt-blocks' ) }
					allowedFormats={ [] }
				/>
			</Root>
		</>
	);
}
