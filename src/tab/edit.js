import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody, ToggleControl } from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	ComponentNotes,
	hasComponentNotes,
} from '../shared/component-settings';

export default function Edit( { attributes, setAttributes } ) {
	const { label, disabled } = attributes;
	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out;
	// a panel with no control and no note left in it is left out.
	const showDisabled =
		componentOptions( 'tab', 'disabled', true, attributes ) !== null;
	const showPanel = showDisabled || hasComponentNotes( 'tab', attributes );

	// Mirror render.php's `<li><button class="cds--tabs__nav-link"><span
	// class="cds--tabs__nav-item-label">…</span></button></li>`. The Carbon
	// CSS for `.cds--tabs__nav-link` provides padding, line-height, hover,
	// focus, and the active-state underline — no inline styles needed. The
	// classes are the active design system's, as render.php asks
	// (src/shared/classes-for.js).
	const blockProps = useBlockProps( {
		className:
			classesFor( 'tabs', {
				element: 'nav-item',
				disabled: !! disabled,
			} ) || undefined,
	} );
	const navLinkClass =
		classesFor( 'tabs', { element: 'nav-link' } ) || undefined;
	const labelClass =
		classesFor( 'tabs', { element: 'nav-item-label' } ) || undefined;

	// The preview's part and free's own arrangement of it. Another design
	// system can change the root element and arrange the part differently
	// through `awt.componentPreview`.
	const parts = {
		label: (
			<RichText
				identifier="label"
				tagName="span"
				className={ labelClass }
				value={ label }
				onChange={ ( v ) => setAttributes( { label: v } ) }
				placeholder={ __( 'Tab label', 'awt-blocks' ) }
				allowedFormats={ [] }
			/>
		),
	};
	const ownLayout = ( p ) => (
		<button
			className={ navLinkClass }
			type="button"
			role="tab"
			aria-selected="false"
			tabIndex={ -1 }
			disabled={ disabled }
			onClick={ ( e ) => e.preventDefault() }
		>
			{ p.label }
		</button>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ tagName: 'li', layout: ownLayout },
		{ component: 'tab', attributes }
	);
	const Root = ( preview && preview.tagName ) || 'li';
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody
						title={ __( 'Tab', 'awt-blocks' ) }
						initialOpen={ true }
					>
						<ComponentNotes
							component="tab"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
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
			<Root { ...blockProps } role="presentation">
				{ layout( parts ) }
			</Root>
		</>
	);
}
