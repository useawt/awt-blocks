import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
} from '@wordpress/block-editor';
import { PanelBody, TextControl, SelectControl } from '@wordpress/components';
import { useState, useRef, useEffect } from '@wordpress/element';
import { useMergeRefs } from '@wordpress/compose';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	withSavedValue,
	ComponentNotes,
	hasComponentNotes,
} from '../shared/component-settings';

const ALLOWED = [ 'awt/content-switcher-item', 'awt/content-switcher-panel' ];
const TEMPLATE = [
	[ 'awt/content-switcher-item', { label: 'First' } ],
	[ 'awt/content-switcher-item', { label: 'Second' } ],
	[
		'awt/content-switcher-panel',
		{},
		[ [ 'core/paragraph', { content: 'First panel content.' } ] ],
	],
	[
		'awt/content-switcher-panel',
		{},
		[ [ 'core/paragraph', { content: 'Second panel content.' } ] ],
	],
];

const SIZE_OPTIONS = [
	{ label: 'sm', value: 'sm' },
	{ label: 'md', value: 'md' },
	{ label: 'lg', value: 'lg' },
];

// Carbon's editor layout in theme.css: the segments in one row, with the
// group's edge drawn over it, and the panels below.
const OWN_CLASS = 'awt-content-switcher--editor';

const classList = ( classes ) => classes.split( /\s+/ ).filter( Boolean );

export default function Edit( { attributes, setAttributes } ) {
	const { size, ariaLabel } = attributes;
	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out;
	// a panel with no control and no note left in it is left out.
	const sizeChoices = componentOptions(
		'content-switcher',
		'size',
		SIZE_OPTIONS,
		attributes
	);
	const showAriaLabel =
		componentOptions(
			'content-switcher',
			'ariaLabel',
			true,
			attributes
		) !== null;
	const showPanel =
		sizeChoices ||
		showAriaLabel ||
		hasComponentNotes( 'content-switcher', attributes );

	// Active segment index. Mirrors the published view store, which shows the
	// Nth panel for the Nth selected segment. InnerBlocks renders items and
	// panels in one flat flow; we can't split them into the published DOM
	// (a `.cds--content-switcher` tablist + sibling panels) natively. So we
	// reshape visually: editor CSS lays the item buttons out as a horizontal
	// segmented control with the panels stacked full-width below, and this
	// effect hides every panel except the active one + marks the active
	// segment selected — matching what a visitor sees on the front end.
	const [ active, setActive ] = useState( 0 );
	const listRef = useRef( null );

	// What another design system can change through `awt.componentPreview`:
	// the root element, something drawn inside it before the segments, and
	// the class that lays the segments out as Carbon's row ('' for none).
	const preview = applyFilters(
		'awt.componentPreview',
		{ tagName: 'div', start: null, className: OWN_CLASS },
		{ component: 'content-switcher', attributes }
	);
	const Root = ( preview && preview.tagName ) || 'div';
	const start = preview ? preview.start : null;
	const layoutClass =
		preview && typeof preview.className === 'string'
			? preview.className
			: OWN_CLASS;

	// The classes are the active design system's, with the variants render.php
	// passes (src/shared/classes-for.js).
	//
	// `cds--content-switcher` is the segmented control's own class: it carries the
	// group's visible edge, and every hover / active / focus rule for the segment
	// buttons is written as a descendant of it. The published markup puts it on an
	// inner element holding just the segments; here it has to sit on the wrapper
	// that also holds the panels, so theme.css undoes the two wrapper declarations
	// that assumption breaks (the fixed one-row height and the outline) and draws
	// the edge over the segment row instead. Carbon's height also needs its
	// layout-size class, which goes only with that class.
	const rootClass = classesFor( 'content-switcher', { size } );
	const blockProps = useBlockProps( {
		className: [
			'awt-content-switcher',
			layoutClass,
			rootClass,
			classList( rootClass ).includes( 'cds--content-switcher' ) &&
				`cds--layout--size-${ size }`,
		]
			.filter( Boolean )
			.join( ' ' ),
	} );
	const { children, ...innerProps } = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED,
		template: TEMPLATE,
	} );
	const mergedRef = useMergeRefs( [ innerProps.ref, listRef ] );

	// What marks a segment selected: the classes a selected segment has and
	// any other does not.
	const plain = classList(
		classesFor( 'content-switcher', { element: 'btn' } )
	);
	const selectedClasses = classList(
		classesFor( 'content-switcher', { element: 'btn-selected' } )
	)
		.filter( ( c ) => ! plain.includes( c ) )
		.join( ' ' );

	useEffect( () => {
		const node = listRef.current;
		if ( ! node ) {
			return;
		}
		// Re-apply when segments/panels are added or removed, and when a
		// segment's class is written again: selecting a block in the editor
		// does that, and it took the selected look away.
		const mo = new MutationObserver( () => apply() );
		const apply = () => {
			const items = node.querySelectorAll(
				':scope > [data-type="awt/content-switcher-item"]'
			);
			const panels = node.querySelectorAll(
				':scope > [data-type="awt/content-switcher-panel"]'
			);
			const count = Math.max( items.length, panels.length );
			const act = count ? Math.min( active, count - 1 ) : 0;
			items.forEach( ( it, i ) => {
				it.dataset.awtSeg = String( i );
				mo.observe( it, {
					attributes: true,
					attributeFilter: [ 'class' ],
				} );
				// The item's own element IS the segment (useBlockProps spreads
				// onto it), so the state goes on it directly. Not found by its
				// role: the editor gives every block's element its own.
				classList( selectedClasses ).forEach( ( c ) =>
					it.classList.toggle( c, i === act )
				);
				it.setAttribute(
					'aria-selected',
					i === act ? 'true' : 'false'
				);
			} );
			panels.forEach( ( p, i ) =>
				p.toggleAttribute( 'hidden', i !== act )
			);
		};
		apply();
		mo.observe( node, { childList: true } );
		const onClick = ( e ) => {
			const seg = e.target.closest(
				'[data-type="awt/content-switcher-item"]'
			);
			// This switcher's own segments only: one inside a panel can hold
			// another switcher, whose segments must not switch this one.
			if ( seg && seg.parentElement === node ) {
				const idx = Number( seg.dataset.awtSeg );
				if ( ! Number.isNaN( idx ) ) {
					setActive( idx );
				}
			}
		};
		node.addEventListener( 'click', onClick );
		return () => {
			mo.disconnect();
			node.removeEventListener( 'click', onClick );
		};
	}, [ active, Root, selectedClasses ] );

	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody
						title={ __( 'Content switcher', 'awt-blocks' ) }
						initialOpen={ true }
					>
						<ComponentNotes
							component="content-switcher"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
						{ sizeChoices && (
							<SelectControl
								label={ __( 'Size', 'awt-blocks' ) }
								value={ size }
								options={ withSavedValue(
									sizeChoices,
									size,
									SIZE_OPTIONS
								) }
								onChange={ ( v ) =>
									setAttributes( { size: v } )
								}
							/>
						) }
						{ showAriaLabel && (
							<TextControl
								label={ __(
									'Accessible name (aria-label)',
									'awt-blocks'
								) }
								value={ ariaLabel }
								onChange={ ( v ) =>
									setAttributes( { ariaLabel: v } )
								}
							/>
						) }
					</PanelBody>
				) }
			</InspectorControls>
			<Root { ...innerProps } ref={ mergedRef }>
				{ start }
				{ children }
			</Root>
		</>
	);
}
