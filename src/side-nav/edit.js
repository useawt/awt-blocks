import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
} from '@wordpress/block-editor';
import {
	PanelBody,
	ToggleControl,
	TextControl,
	Notice,
} from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import defaultLabel from '../shared/default-label';
import { ComponentNotes } from '../shared/component-settings';
import metadata from './block.json';

const ALLOWED = [
	'awt/side-nav-section',
	'awt/side-nav-link',
	'awt/side-nav-divider',
];
const TEMPLATE = [
	[
		'awt/side-nav-section',
		{ title: 'Section' },
		[
			[ 'awt/side-nav-link', { text: 'Overview', href: '/overview' } ],
			[
				'awt/side-nav-link',
				{ text: 'Getting started', href: '/getting-started' },
			],
		],
	],
];

// The frame around the preview. No background of its own: Carbon's side nav
// background, as on the page. A grey one here made a side nav placed in a post
// read as a box dropped into the text (owner, 2026-12-19); theme.css lets that
// one take the editor's.
const OWN_FRAME = {
	className: 'awt-side-nav-preview',
	style: { padding: '0.5rem', minWidth: '12rem' },
};

export default function Edit( { attributes, setAttributes } ) {
	const { ariaLabel, mode, id } = attributes;
	const isNone = mode === 'none';

	// Another design system can change the frame through
	// `awt.componentPreview`: its style (null for none) and its class.
	const frame = {
		...OWN_FRAME,
		...applyFilters( 'awt.componentPreview', OWN_FRAME, {
			component: 'side-nav',
			attributes,
		} ),
	};
	// Every class comes from the active design system, with the variants
	// render.php passes (src/shared/classes-for.js); an empty answer leaves the
	// class attribute out. The root's mode matters here too: the theme's layout
	// rules key on `body:has(.cds--side-nav--persistent)` to clear 16rem for
	// the content and footer, and without it a template preview drew the nav
	// straight over its own content.
	const blockProps = useBlockProps(
		isNone
			? {}
			: {
					className:
						[
							classesFor( 'side-nav', { mode: 'persistent' } ),
							frame.className,
						]
							.filter( Boolean )
							.join( ' ' ) || undefined,
					style: frame.style || undefined,
			  }
	);
	const innerBlocksProps = useInnerBlocksProps(
		{
			className:
				classesFor( 'side-nav', { element: 'items' } ) || undefined,
		},
		{ allowedBlocks: ALLOWED, template: TEMPLATE, orientation: 'vertical' }
	);

	// An emptied name keeps its default, as on the page.
	const ownLabel = defaultLabel(
		metadata,
		'ariaLabel',
		__( 'Side navigation', 'awt-blocks' )
	);

	// One inspector for both states, so an author who switched the nav off can
	// switch it back on from the same place.
	const inspector = (
		<InspectorControls>
			<PanelBody
				title={ __( 'Side nav', 'awt-blocks' ) }
				initialOpen={ true }
			>
				<ComponentNotes
					component="side-nav"
					attributes={ attributes }
					setAttributes={ setAttributes }
				/>
				<ToggleControl
					label={ __( 'Show the side nav', 'awt-blocks' ) }
					help={ __(
						'Shows beside your content on wide screens. On small screens, its links move into the header menu.',
						'awt-blocks'
					) }
					checked={ ! isNone }
					onChange={ ( on ) =>
						setAttributes( { mode: on ? 'persistent' : 'none' } )
					}
				/>
				{ ! isNone && (
					<>
						<TextControl
							label={ __( 'HTML ID', 'awt-blocks' ) }
							help={ __(
								'Change this only if another element on the page uses the same ID.',
								'awt-blocks'
							) }
							value={ id }
							onChange={ ( value ) =>
								setAttributes( { id: value } )
							}
						/>
						<TextControl
							label={ __(
								'Accessible name (aria-label)',
								'awt-blocks'
							) }
							help={ __(
								'What screen readers call this navigation. Use a different name for each navigation on the page.',
								'awt-blocks'
							) }
							value={ ariaLabel }
							placeholder={ ownLabel }
							onChange={ ( value ) =>
								setAttributes( { ariaLabel: value } )
							}
						/>
					</>
				) }
			</PanelBody>
		</InspectorControls>
	);

	if ( isNone ) {
		return (
			<div { ...blockProps }>
				<Notice status="info" isDismissible={ false }>
					{ __(
						"The side nav is off and won't show on your site.",
						'awt-blocks'
					) }
				</Notice>
				{ inspector }
			</div>
		);
	}

	return (
		<>
			{ inspector }
			<div { ...blockProps }>
				<nav
					className={
						classesFor( 'side-nav', { element: 'navigation' } ) ||
						undefined
					}
					aria-label={ ariaLabel.trim() || ownLabel }
				>
					<ul { ...innerBlocksProps } />
				</nav>
			</div>
		</>
	);
}
