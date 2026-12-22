import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl, ToggleControl } from '@wordpress/components';
import LinkField from '../shared/link-field';
import classesFor from '../shared/classes-for';
import { ComponentNotes } from '../shared/component-settings';

export default function Edit( { attributes, setAttributes } ) {
	const { text, href, isCurrent, matchMode } = attributes;
	// Mirror render.php exactly: the <li> carries no Carbon class (just the
	// block wrapper) and `cds--header__menu-item` goes on the <a>. The old
	// editor markup put that class on the <li> and an invented
	// `cds--header__menu-item-link` (which doesn't exist in Carbon's CSS) on
	// the <a>, so editor nav items rendered as unstyled blue underlined links.
	// Both ask the active design system (src/shared/classes-for.js), with the
	// state render.php passes. The editor cannot tell which page a visitor is
	// on, so only the "Always mark as the current page" setting counts here.
	const state = { isActive: false, isCurrent: !! isCurrent };
	const blockProps = useBlockProps( {
		className:
			classesFor( 'header-nav', { element: 'item', ...state } ) ||
			undefined,
	} );

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Nav item', 'awt-blocks' ) }
					initialOpen={ true }
				>
					<ComponentNotes
						component="header-nav-item"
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
					<SelectControl
						label={ __( 'Highlight this link when', 'awt-blocks' ) }
						help={ __(
							'For a section link, choose "This address or any page under it".',
							'awt-blocks'
						) }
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
						help={ __(
							'Turn this on when the automatic address matching gets it wrong.',
							'awt-blocks'
						) }
					/>
				</PanelBody>
			</InspectorControls>
			<li { ...blockProps }>
				<a
					className={ classesFor( 'header-nav', {
						element: 'menu-item',
						...state,
					} ) }
					href={ href || '#' }
					onClick={ ( e ) => e.preventDefault() }
				>
					<RichText
						identifier="text"
						tagName="span"
						value={ text }
						onChange={ ( value ) =>
							setAttributes( { text: value } )
						}
						placeholder={ __( 'Nav item label', 'awt-blocks' ) }
						allowedFormats={ [] }
					/>
				</a>
			</li>
		</>
	);
}
