import { __ } from '@wordpress/i18n';
import { useBlockProps, InspectorControls } from '@wordpress/block-editor';
import { PanelBody, TextControl, SelectControl } from '@wordpress/components';
import IconPicker, { iconMaskImage } from '../shared/icon-picker';
import LinkField from '../shared/link-field';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
} from '../shared/component-settings';

const KIND_OPTIONS = [
	{ value: 'icon-only', label: __( 'Icon only', 'awt-blocks' ) },
	{ value: 'with-label', label: __( 'Icon with label', 'awt-blocks' ) },
];

export default function Edit( { attributes, setAttributes } ) {
	const { iconName, label, href, panelId, kind } = attributes;
	// Mirror render.php structure: <a> when href is set and no panel; <button>
	// otherwise. Sizing/spacing comes from `.cds--header__action` in theme.css
	// (same CSS for editor + published) — no inline styles here.
	const hasLabel = kind === 'with-label' && !! label;
	const blockProps = useBlockProps( {
		className: classesFor( 'header-action', { with_label: hasLabel } ),
	} );
	// The kinds this sidebar offers, after `awt.componentOptions`
	// (src/shared/component-settings.js); `null` leaves the control out.
	const kindChoices = componentOptions(
		'header-action',
		'kind',
		KIND_OPTIONS,
		attributes
	);

	const iconNode = iconName && (
		<span
			aria-hidden="true"
			className={ classesFor( 'header-action', { element: 'icon' } ) }
			style={ {
				display: 'inline-block',
				width: '1.25rem',
				height: '1.25rem',
				background: 'currentColor',
				WebkitMaskImage: iconMaskImage( iconName, [ 32 ] ),
				maskImage: iconMaskImage( iconName, [ 32 ] ),
				WebkitMaskRepeat: 'no-repeat',
				maskRepeat: 'no-repeat',
				WebkitMaskPosition: 'center',
				maskPosition: 'center',
				WebkitMaskSize: 'contain',
				maskSize: 'contain',
			} }
		/>
	);

	const inner = (
		<>
			{ iconNode }
			{ hasLabel && (
				<span
					className={ classesFor( 'header-action', {
						element: 'label',
					} ) }
				>
					{ label }
				</span>
			) }
		</>
	);

	const isAnchor = href && ! panelId;

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Header action', 'awt-blocks' ) }
					initialOpen={ true }
				>
					<ComponentNotes
						component="header-action"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<IconPicker
						label={ __( 'Icon', 'awt-blocks' ) }
						value={ iconName }
						onChange={ ( value ) =>
							setAttributes( { iconName: value } )
						}
					/>
					<TextControl
						label={ __( 'Accessible name', 'awt-blocks' ) }
						help={ __(
							'Required. Read by screen readers. Shown only when kind is “Icon with label”.',
							'awt-blocks'
						) }
						value={ label }
						onChange={ ( value ) =>
							setAttributes( { label: value } )
						}
					/>
					{ kindChoices && (
						<SelectControl
							label={ __( 'Kind', 'awt-blocks' ) }
							value={ kind }
							options={ withSavedValue(
								kindChoices,
								kind,
								KIND_OPTIONS
							) }
							onChange={ ( value ) =>
								setAttributes( { kind: value } )
							}
						/>
					) }
					<LinkField
						label={ __( 'Link URL', 'awt-blocks' ) }
						help={ __(
							'Add a URL to make this a link. Leave it blank for a button.',
							'awt-blocks'
						) }
						value={ href }
						onChange={ ( value ) =>
							setAttributes( { href: value } )
						}
					/>
					<TextControl
						label={ __( 'Panel ID', 'awt-blocks' ) }
						help={ __(
							'ID of the modal or side navigation this button opens.',
							'awt-blocks'
						) }
						value={ panelId }
						onChange={ ( value ) =>
							setAttributes( { panelId: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			{ isAnchor ? (
				<a
					{ ...blockProps }
					href={ href }
					aria-label={ label }
					onClick={ ( e ) => e.preventDefault() }
				>
					{ inner }
				</a>
			) : (
				<button
					{ ...blockProps }
					type="button"
					aria-label={ label }
					onClick={ ( e ) => e.preventDefault() }
				>
					{ inner }
				</button>
			) }
		</>
	);
}
