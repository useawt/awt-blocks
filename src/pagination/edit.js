import { __, sprintf } from '@wordpress/i18n';
import { useBlockProps, InspectorControls } from '@wordpress/block-editor';
import { PanelBody, TextControl, Notice } from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	ComponentNotes,
	hasComponentNotes,
} from '../shared/component-settings';

const ELLIPSIS = '…';

/**
 * The pages render.php shows: every page up to 7, otherwise the first, the
 * current one and its neighbours, and the last, with an ellipsis for a gap.
 *
 * @param {number} total   Number of pages.
 * @param {number} current Current page.
 * @return {Array} Page numbers and ellipses.
 */
function pageWindow( total, current ) {
	if ( total <= 7 ) {
		return Array.from( { length: total }, ( _, i ) => i + 1 );
	}
	const pages = [ 1 ];
	if ( current > 3 ) {
		pages.push( ELLIPSIS );
	}
	const last = Math.min( total - 1, current + 1 );
	for ( let p = Math.max( 2, current - 1 ); p <= last; p++ ) {
		pages.push( p );
	}
	if ( current < total - 2 ) {
		pages.push( ELLIPSIS );
	}
	pages.push( total );
	return pages;
}

const CHEVRON_LEFT = (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 16 16"
		width="16"
		height="16"
		fill="currentColor"
		aria-hidden="true"
		focusable="false"
	>
		<path d="M5 8l5-5 .7.7L6.4 8l4.3 4.3-.7.7z" />
	</svg>
);
const CHEVRON_RIGHT = (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 16 16"
		width="16"
		height="16"
		fill="currentColor"
		aria-hidden="true"
		focusable="false"
	>
		<path d="M11 8L6 13l-.7-.7L9.6 8 5.3 3.7 6 3z" />
	</svg>
);

export default function Edit( { attributes, setAttributes } ) {
	const { totalPages, currentPage, baseUrl, ariaLabel } = attributes;

	// The settings this sidebar shows, after the `awt.componentOptions`
	// filter (src/shared/component-settings.js). `null` leaves a control out;
	// a panel with no control and no note left in it is left out.
	const showTotalPages =
		componentOptions( 'pagination', 'totalPages', true, attributes ) !==
		null;
	const showCurrentPage =
		componentOptions( 'pagination', 'currentPage', true, attributes ) !==
		null;
	const showBaseUrl =
		componentOptions( 'pagination', 'baseUrl', true, attributes ) !== null;
	const showAriaLabel =
		componentOptions( 'pagination', 'ariaLabel', true, attributes ) !==
		null;
	const showPanel =
		showTotalPages ||
		showCurrentPage ||
		showBaseUrl ||
		showAriaLabel ||
		hasComponentNotes( 'pagination', attributes );

	// The classes are the active design system's, with the variants
	// render.php passes (src/shared/classes-for.js). An empty answer leaves
	// the class attribute out.
	const blockProps = useBlockProps( {
		className: [ classesFor( 'pagination' ), 'awt-pagination-preview' ]
			.filter( Boolean )
			.join( ' ' ),
	} );
	const listClass =
		classesFor( 'pagination', { element: 'list' } ) || undefined;
	const itemClass =
		classesFor( 'pagination', { element: 'list-item' } ) || undefined;
	const pageClass =
		classesFor( 'pagination', { element: 'page' } ) || undefined;
	const disabledClass =
		classesFor( 'pagination', { element: 'page', disabled: true } ) ||
		undefined;
	const currentClass =
		classesFor( 'pagination', { element: 'page', current: true } ) ||
		undefined;
	const ellipsisClass =
		classesFor( 'pagination', { element: 'page', ellipsis: true } ) ||
		undefined;
	const hiddenClass =
		classesFor( 'pagination', { element: 'visually-hidden' } ) || undefined;

	// Another design system can draw the pages its own way through
	// `awt.componentPreview`: a `layout` function, drawn inside the nav in
	// place of the list.
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: null },
		{ component: 'pagination', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function' ? preview.layout : null;

	// What the preview shows: the pages set here, or five sample pages when
	// they are counted automatically; the current page set here, or the first.
	const previewTotal = totalPages > 0 ? totalPages : 5;
	const previewCurrent =
		totalPages > 0 && currentPage > 0
			? Math.min( currentPage, previewTotal )
			: 1;

	// The preview's links go nowhere in the editor.
	const link = ( label, content ) => (
		/* eslint-disable-next-line jsx-a11y/anchor-is-valid -- preview mirrors the page links render.php ships; the href is inert in the editor */
		<a
			className={ pageClass }
			href="#"
			onClick={ ( e ) => e.preventDefault() }
			aria-label={ label }
		>
			{ content }
		</a>
	);
	// Previous or next: a link, or a disabled step at either end.
	const step = ( disabled, label, icon ) =>
		disabled ? (
			<span className={ disabledClass } aria-disabled="true">
				{ icon }
				<span className={ hiddenClass }>{ label }</span>
			</span>
		) : (
			link( label, icon )
		);

	return (
		<>
			<InspectorControls>
				{ showPanel && (
					<PanelBody
						title={ __( 'Pagination', 'awt-blocks' ) }
						initialOpen={ true }
					>
						<ComponentNotes
							component="pagination"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
						{ showTotalPages && (
							<Notice status="info" isDismissible={ false }>
								{ __(
									'On blog, archive and search pages, leave Total pages at 0 to count pages automatically.',
									'awt-blocks'
								) }
							</Notice>
						) }
						{ showTotalPages && (
							<TextControl
								label={ __(
									'Total pages (0 = automatic)',
									'awt-blocks'
								) }
								type="number"
								value={ totalPages }
								onChange={ ( v ) =>
									setAttributes( {
										totalPages: Math.max(
											0,
											Number( v ) || 0
										),
									} )
								}
							/>
						) }
						{ showCurrentPage && (
							<TextControl
								label={ __(
									'Current page (0 = automatic)',
									'awt-blocks'
								) }
								type="number"
								value={ currentPage }
								onChange={ ( v ) =>
									setAttributes( {
										currentPage: Math.max(
											0,
											Number( v ) || 0
										),
									} )
								}
							/>
						) }
						{ showBaseUrl && (
							<TextControl
								label={ __(
									'Base URL (leave blank to use the current page)',
									'awt-blocks'
								) }
								value={ baseUrl }
								onChange={ ( v ) =>
									setAttributes( { baseUrl: v } )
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
			{ /* Editor renders the same Carbon `cds--pagination-nav` DOM as the
			     front-end render.php so loaded carbon.min.css styles every
			     piece (page cells, current-page background, disabled prev
			     chevron, hover states) identically in both contexts. */ }
			<nav { ...blockProps } aria-label={ ariaLabel }>
				{ layout ? (
					layout( {} )
				) : (
					<ul className={ listClass }>
						<li className={ itemClass }>
							{ step(
								previewCurrent <= 1,
								__( 'Previous page', 'awt-blocks' ),
								CHEVRON_LEFT
							) }
						</li>
						{ pageWindow( previewTotal, previewCurrent ).map(
							( p, i ) => (
								<li
									key={ `${ p }-${ i }` }
									className={ itemClass }
								>
									{ p === ELLIPSIS && (
										<span
											className={ ellipsisClass }
											aria-hidden="true"
										>
											{ ELLIPSIS }
										</span>
									) }
									{ p === previewCurrent && (
										<span
											className={ currentClass }
											aria-current="page"
										>
											<span className={ hiddenClass }>
												{ sprintf(
													// translators: %d — the page number of the current page.
													__(
														'Page %d, current page',
														'awt-blocks'
													),
													p
												) }
											</span>
											<span aria-hidden="true">
												{ p }
											</span>
										</span>
									) }
									{ p !== ELLIPSIS &&
										p !== previewCurrent &&
										link(
											sprintf(
												// translators: %d — the page number the link navigates to.
												__( 'Page %d', 'awt-blocks' ),
												p
											),
											p
										) }
								</li>
							)
						) }
						<li className={ itemClass }>
							{ step(
								previewCurrent >= previewTotal,
								__( 'Next page', 'awt-blocks' ),
								CHEVRON_RIGHT
							) }
						</li>
					</ul>
				) }
			</nav>
		</>
	);
}
