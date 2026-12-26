import { useBlockProps } from '@wordpress/block-editor';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';

const OWN_STYLE = {
	listStyle: 'none',
	borderTop: '1px solid var(--cds-border-subtle, #e0e0e0)',
	margin: '0.5rem 0',
};

export default function Edit( { attributes } ) {
	// Another design system can answer its own class (src/shared/classes-for.js)
	// and, through `awt.componentPreview`, draw the line with its own style, or
	// with none (null).
	const preview = applyFilters(
		'awt.componentPreview',
		{ style: OWN_STYLE },
		{ component: 'side-nav-divider', attributes }
	);
	const style = preview && 'style' in preview ? preview.style : OWN_STYLE;
	const blockProps = useBlockProps( {
		className:
			classesFor( 'side-nav', { element: 'divider' } ) || undefined,
		style: style || undefined,
	} );
	return <li { ...blockProps } />;
}
