import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	RichText,
	InspectorControls,
} from '@wordpress/block-editor';
import { PanelBody, ToggleControl } from '@wordpress/components';
import LinkField from '../shared/link-field';
import classesFor from '../shared/classes-for';
import { ComponentNotes } from '../shared/component-settings';

export default function Edit( { attributes, setAttributes } ) {
	const { text, href, isCurrentPage } = attributes;
	const isLink = ! isCurrentPage && href !== '';
	// The preview asks the active design system for its classes, as
	// render.php does (src/shared/classes-for.js).
	const itemClass =
		classesFor( 'breadcrumb', { element: 'item' } ) || undefined;
	const linkClass =
		classesFor( 'breadcrumb', { element: 'link' } ) || undefined;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Breadcrumb item', 'awt-blocks' ) }>
					<ComponentNotes
						component="breadcrumb-item"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<LinkField
						label={ __( 'URL', 'awt-blocks' ) }
						value={ href }
						onChange={ ( v ) => setAttributes( { href: v } ) }
						disabled={ isCurrentPage }
					/>
					<ToggleControl
						label={ __( 'Current page', 'awt-blocks' ) }
						checked={ isCurrentPage }
						onChange={ ( v ) =>
							setAttributes( { isCurrentPage: v } )
						}
						help={ __(
							'The page the visitor is on. Shown as plain text, not a link.',
							'awt-blocks'
						) }
					/>
				</PanelBody>
			</InspectorControls>
			<li { ...useBlockProps( { className: itemClass } ) }>
				<RichText
					identifier="text"
					tagName={ isLink ? 'a' : 'span' }
					className={ isLink ? linkClass : undefined }
					value={ text }
					onChange={ ( v ) => setAttributes( { text: v } ) }
					placeholder={ __( 'Item', 'awt-blocks' ) }
					allowedFormats={ [] }
					aria-current={ isCurrentPage ? 'page' : undefined }
				/>
			</li>
		</>
	);
}
