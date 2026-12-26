import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl, ToggleControl } from '@wordpress/components';
import IconPicker, { iconMaskImage } from '../shared/icon-picker';
import LinkField from '../shared/link-field';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import { componentOptions, ComponentNotes } from '../shared/component-settings';

export default function Edit( { attributes, setAttributes } ) {
	const { text, href, iconName, isCurrent, matchMode } = attributes;
	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js); an empty answer leaves the
	// class attribute out. The editor cannot tell which page a visitor is on, so
	// only the "Always mark as the current page" setting counts here.
	const blockProps = useBlockProps( {
		className: classesFor( 'side-nav', { element: 'item' } ) || undefined,
	} );
	// `null` from `awt.componentOptions` leaves the icon setting out
	// (src/shared/component-settings.js).
	const showIcon =
		componentOptions( 'side-nav-link', 'iconName', true, attributes ) !==
		null;

	// Mirror render.php, which prints the icon's SVG: the editor has only its
	// address, so it is a mask painted in the text color, as in awt/icon. The
	// spacing comes from the icon's class. Another design system can draw its
	// own, or none, through `awt.componentPreview`.
	const ownIcon = iconName ? (
		<span
			className={
				classesFor( 'side-nav', { element: 'icon' } ) || undefined
			}
			aria-hidden="true"
		>
			<span
				style={ {
					display: 'inline-block',
					width: '1rem',
					height: '1rem',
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
		</span>
	) : null;
	const preview = applyFilters(
		'awt.componentPreview',
		{ icon: ownIcon },
		{ component: 'side-nav-link', attributes }
	);
	const icon = preview && 'icon' in preview ? preview.icon : ownIcon;

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Side nav link', 'awt-blocks' ) }
					initialOpen={ true }
				>
					<ComponentNotes
						component="side-nav-link"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<LinkField
						label={ __( 'Link URL', 'awt-blocks' ) }
						value={ href }
						onChange={ ( value ) =>
							setAttributes( { href: value } )
						}
					/>
					{ showIcon && (
						<IconPicker
							label={ __( 'Icon', 'awt-blocks' ) }
							value={ iconName }
							onChange={ ( value ) =>
								setAttributes( { iconName: value } )
							}
						/>
					) }
					<SelectControl
						label={ __( 'Highlight this link when', 'awt-blocks' ) }
						value={ matchMode }
						options={ [
							{
								value: 'exact',
								label: __( 'This address only', 'awt-blocks' ),
							},
							{
								value: 'prefix',
								label: __(
									'This address or any page under it',
									'awt-blocks'
								),
							},
						] }
						onChange={ ( value ) =>
							setAttributes( { matchMode: value } )
						}
					/>
					<ToggleControl
						label={ __(
							'Always mark as the current page',
							'awt-blocks'
						) }
						checked={ isCurrent }
						onChange={ ( value ) =>
							setAttributes( { isCurrent: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			<li { ...blockProps }>
				<a
					className={
						classesFor( 'side-nav', {
							element: 'link',
							isCurrent: !! isCurrent,
						} ) || undefined
					}
					href={ href || '#' }
					onClick={ ( e ) => e.preventDefault() }
				>
					{ icon }
					<RichText
						identifier="text"
						tagName="span"
						className={
							classesFor( 'side-nav', {
								element: 'link-text',
							} ) || undefined
						}
						value={ text }
						onChange={ ( value ) =>
							setAttributes( { text: value } )
						}
						placeholder={ __( 'Link label', 'awt-blocks' ) }
						allowedFormats={ [] }
					/>
				</a>
			</li>
		</>
	);
}
