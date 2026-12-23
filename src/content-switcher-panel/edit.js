import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';
import { applyFilters } from '@wordpress/hooks';

const TEMPLATE = [
	[ 'core/paragraph', { content: 'Switcher panel content.' } ],
];

// Some space under the row of segments, as on the page.
const OWN_STYLE = { paddingBlockStart: '1rem' };

export default function Edit( { attributes } ) {
	// Another design system can give the panel a style of its own, or none,
	// through `awt.componentPreview`.
	const preview = applyFilters(
		'awt.componentPreview',
		{ style: OWN_STYLE },
		{ component: 'content-switcher-panel', attributes }
	);
	const style = preview && 'style' in preview ? preview.style : OWN_STYLE;
	const blockProps = useBlockProps( {
		className: 'awt-content-switcher__panel',
		style: style || undefined,
	} );
	const innerProps = useInnerBlocksProps( blockProps, {
		template: TEMPLATE,
	} );
	return <div { ...innerProps } />;
}
