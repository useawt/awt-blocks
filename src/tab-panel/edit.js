import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';

const TEMPLATE = [ [ 'core/paragraph', { content: 'Tab panel content.' } ] ];

// Carbon's look for a panel in the editor, where the published page's tab
// list is not drawn: some space, and a line above.
const OWN_STYLE = {
	padding: '1rem 0',
	borderTop: '1px solid var(--cds-border-subtle, #e0e0e0)',
};

export default function Edit( { attributes } ) {
	// Another design system can give the panel a style of its own, or none,
	// through `awt.componentPreview`.
	const preview = applyFilters(
		'awt.componentPreview',
		{ style: OWN_STYLE },
		{ component: 'tab-panel', attributes }
	);
	const style = preview && 'style' in preview ? preview.style : OWN_STYLE;
	// Merge blockProps into useInnerBlocksProps so the panel's class survives
	// — the previous `{...blockProps} {...innerProps}` spread dropped it. The
	// class is the active design system's, as render.php asks
	// (src/shared/classes-for.js).
	const blockProps = useBlockProps( {
		className:
			classesFor( 'tabs', { element: 'tab-content' } ) || undefined,
		style: style || undefined,
	} );
	const innerProps = useInnerBlocksProps( blockProps, {
		template: TEMPLATE,
	} );
	return <div { ...innerProps } />;
}
