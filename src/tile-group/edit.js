import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import classesFor from '../shared/classes-for';
import {
	hasComponentNotes,
	ComponentNotes,
} from '../shared/component-settings';

const ALLOWED = [ 'awt/tile' ];

// The template hands the author a working group rather than an empty box: two
// tiles already sharing a group name, which is what makes them one choice
// instead of two unrelated toggles.
const TEMPLATE = [
	[
		'awt/tile',
		{ variant: 'selectable', groupName: 'tile-choice', value: 'option-1' },
		[ [ 'core/paragraph', { content: __( 'Option 1', 'awt-blocks' ) } ] ],
	],
	[
		'awt/tile',
		{ variant: 'selectable', groupName: 'tile-choice', value: 'option-2' },
		[ [ 'core/paragraph', { content: __( 'Option 2', 'awt-blocks' ) } ] ],
	],
];

export default function Edit( { attributes, setAttributes } ) {
	const { label } = attributes;
	// Both classes come from the active design system, as in render.php
	// (src/shared/classes-for.js); an empty answer leaves the attribute out.
	const blockProps = useBlockProps( {
		className: classesFor( 'tile', { element: 'group' } ) || undefined,
	} );
	// Destructure `children` so the legend can be rendered BEFORE the tiles.
	// Wrapping the inner blocks in an extra element instead would make the
	// editor's structure differ from the server's, which is the exact class of
	// divergence scripts/check-class-parity.js exists to catch.
	const { children, ...innerProps } = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED,
		template: TEMPLATE,
		orientation: 'vertical',
	} );

	return (
		<>
			{ /* No settings of its own, so a panel only for a note. */ }
			{ hasComponentNotes( 'tile-group', attributes ) && (
				<InspectorControls>
					<PanelBody title={ __( 'Tile group', 'awt-blocks' ) }>
						<ComponentNotes
							component="tile-group"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
					</PanelBody>
				</InspectorControls>
			) }
			<fieldset { ...innerProps }>
				<RichText
					identifier="label"
					tagName="legend"
					className={
						classesFor( 'tile', { element: 'group-label' } ) ||
						undefined
					}
					value={ label }
					onChange={ ( v ) => setAttributes( { label: v } ) }
					allowedFormats={ [] }
					placeholder={ __(
						'What is this choice about?',
						'awt-blocks'
					) }
					disableLineBreaks
				/>
				{ children }
			</fieldset>
		</>
	);
}
