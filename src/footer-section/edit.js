import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import classesFor from '../shared/classes-for';
import { ComponentNotes } from '../shared/component-settings';

const ALLOWED = [ 'awt/footer-link' ];
const TEMPLATE = [
	[ 'awt/footer-link', { text: 'About', href: '/about' } ],
	[ 'awt/footer-link', { text: 'Privacy', href: '/privacy' } ],
];

export default function Edit( { attributes, setAttributes } ) {
	const { title } = attributes;
	const blockProps = useBlockProps( {
		className: classesFor( 'footer', { element: 'section' } ),
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{
			className: classesFor( 'footer', { element: 'links' } ),
			style: { listStyle: 'none', margin: 0, padding: 0 },
		},
		{ allowedBlocks: ALLOWED, template: TEMPLATE, orientation: 'vertical' }
	);

	return (
		<>
			{ /* The section had an "Icon (optional)" picker that saved
			     `iconName`, but nothing ever drew the icon, on the page or
			     here. The control is gone; the attribute stays, so blocks
			     that saved one still load. */ }
			<InspectorControls>
				<ComponentNotes
					component="footer-section"
					attributes={ attributes }
					setAttributes={ setAttributes }
					inset
				/>
			</InspectorControls>
			<div { ...blockProps }>
				<RichText
					identifier="title"
					tagName="h2"
					className={ classesFor( 'footer', { element: 'heading' } ) }
					value={ title }
					onChange={ ( value ) => setAttributes( { title: value } ) }
					placeholder={ __(
						'Section heading (optional)',
						'awt-blocks'
					) }
					allowedFormats={ [] }
				/>
				<ul { ...innerBlocksProps } />
			</div>
		</>
	);
}
