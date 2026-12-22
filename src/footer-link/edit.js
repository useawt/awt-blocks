import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody, ToggleControl } from '@wordpress/components';
import { iconMaskImage } from '../shared/icon-preview-url';
import LinkField from '../shared/link-field';
import classesFor from '../shared/classes-for';
import { ComponentNotes } from '../shared/component-settings';

export default function Edit( { attributes, setAttributes } ) {
	const { text, href, external } = attributes;
	const blockProps = useBlockProps( {
		className: classesFor( 'footer', { element: 'link' } ),
	} );

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Footer link', 'awt-blocks' ) }
					initialOpen={ true }
				>
					<ComponentNotes
						component="footer-link"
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
					<ToggleControl
						label={ __( 'Open in new tab', 'awt-blocks' ) }
						help={ __(
							'Also adds an external-link icon.',
							'awt-blocks'
						) }
						checked={ external }
						onChange={ ( value ) =>
							setAttributes( { external: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			<li { ...blockProps }>
				<a
					className={ classesFor( 'footer', { element: 'anchor' } ) }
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
						placeholder={ __( 'Link label', 'awt-blocks' ) }
						allowedFormats={ [] }
					/>
					{ /* The page draws Carbon's `launch` here; a typed arrow
					     was standing in for it, so the editor showed a
					     different mark from the one the link would have. */ }
					{ external && (
						<span
							aria-hidden="true"
							style={ {
								display: 'inline-block',
								inlineSize: '1rem',
								blockSize: '1rem',
								background: 'currentColor',
								WebkitMaskImage: iconMaskImage( 'launch', [
									32,
								] ),
								maskImage: iconMaskImage( 'launch', [ 32 ] ),
								WebkitMaskRepeat: 'no-repeat',
								maskRepeat: 'no-repeat',
								WebkitMaskPosition: 'center',
								maskPosition: 'center',
								WebkitMaskSize: 'contain',
								maskSize: 'contain',
							} }
						/>
					) }
				</a>
			</li>
		</>
	);
}
