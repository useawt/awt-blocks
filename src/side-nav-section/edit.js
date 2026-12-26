import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { useInstanceId } from '@wordpress/compose';
import classesFor from '../shared/classes-for';
import { ComponentNotes } from '../shared/component-settings';

const ALLOWED = [ 'awt/side-nav-link', 'awt/side-nav-divider' ];

export default function Edit( { attributes, setAttributes } ) {
	const { title } = attributes;
	// Every class comes from the active design system, as in render.php
	// (src/shared/classes-for.js); an empty answer leaves the attribute out.
	const blockProps = useBlockProps( {
		className:
			classesFor( 'side-nav', { element: 'section' } ) || undefined,
	} );
	// Mirrors render.php: the section title names the list it heads, so the
	// grouping a sighted user sees is conveyed programmatically too, not by
	// looks alone (WCAG 1.3.1). Untitled sections get no id and no reference.
	const headingId = useInstanceId( Edit, 'awt-side-nav-section' );
	const innerBlocksProps = useInnerBlocksProps(
		{
			className:
				classesFor( 'side-nav', { element: 'menu' } ) || undefined,
			'aria-labelledby': title ? headingId : undefined,
		},
		{ allowedBlocks: ALLOWED, orientation: 'vertical' }
	);

	return (
		<>
			{ /*
			 * No settings of its own. Two were offered and neither did
			 * anything: "Default expanded" set a class no stylesheet defines,
			 * neither Carbon's nor ours, and a section is a static group with
			 * nothing to expand; "Icon" saved a name that nothing drew, on the
			 * page or here. Both attributes stay registered in block.json, so
			 * blocks that saved one still load.
			 */ }
			<InspectorControls>
				<ComponentNotes
					component="side-nav-section"
					attributes={ attributes }
					setAttributes={ setAttributes }
					inset
				/>
			</InspectorControls>
			<li { ...blockProps }>
				{ /*
				 * `cds--side-nav__heading`, the same class render.php emits, not
				 * Carbon's `__submenu`, which this used to carry. That mismatch was
				 * not cosmetic: theme.css un-collapses a section's link list with
				 * `.cds--side-nav__heading + .cds--side-nav__menu`, because Carbon
				 * ships `.cds--side-nav__menu { max-block-size: 0; visibility:
				 * hidden }` and expects a real toggle button to open it. With the
				 * wrong class on the heading that rule matched nothing in the
				 * editor, so every section in the canvas showed its title with its
				 * links collapsed to zero height — including the ones the theme
				 * ships. The heading's own styling comes from the same stylesheet,
				 * so there is no inline style here either: canvas and published
				 * page now render the identical thing.
				 */ }
				<RichText
					identifier="title"
					tagName="div"
					id={ headingId }
					className={
						classesFor( 'side-nav', { element: 'heading' } ) ||
						undefined
					}
					value={ title }
					onChange={ ( value ) => setAttributes( { title: value } ) }
					placeholder={ __(
						'Section heading (optional)',
						'awt-blocks'
					) }
					allowedFormats={ [] }
				/>
				<ul { ...innerBlocksProps } />
			</li>
		</>
	);
}
