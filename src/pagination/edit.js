import { __ } from '@wordpress/i18n';
import { useBlockProps, InspectorControls } from '@wordpress/block-editor';
import { PanelBody, TextControl, Notice } from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';
import classesFor from '../shared/classes-for';
import {
	componentOptions,
	ComponentNotes,
	hasComponentNotes,
} from '../shared/component-settings';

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

	const previewPages = totalPages > 0 ? totalPages : 5;
	const previewCurrent = currentPage > 0 ? currentPage : 1;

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
									'On blog and archive pages, leave Total pages at 0 to count pages automatically.',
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
										totalPages: Number( v ) || 0,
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
										currentPage: Number( v ) || 1,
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
							<span
								className={ disabledClass }
								aria-disabled="true"
							>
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
								<span className={ hiddenClass }>
									{ __( 'Previous page', 'awt-blocks' ) }
								</span>
							</span>
						</li>
						{ Array.from(
							{ length: Math.min( previewPages, 5 ) },
							( _, i ) => i + 1
						).map( ( p ) => (
							<li key={ p } className={ itemClass }>
								{ p === previewCurrent ? (
									<span
										className={ currentClass }
										aria-current="page"
									>
										{ p }
									</span>
								) : (
									/* eslint-disable-next-line jsx-a11y/anchor-is-valid -- preview mirrors Carbon's pagination-nav reference markup (page links), which render.php ships; the href is inert in the editor */
									<a
										className={ pageClass }
										href="#"
										onClick={ ( e ) => e.preventDefault() }
									>
										{ p }
									</a>
								) }
							</li>
						) ) }
						<li className={ itemClass }>
							{ /* eslint-disable-next-line jsx-a11y/anchor-is-valid -- preview mirrors Carbon's pagination-nav reference markup, which render.php ships; the href is inert in the editor */ }
							<a
								className={ pageClass }
								href="#"
								onClick={ ( e ) => e.preventDefault() }
								aria-label={ __( 'Next page', 'awt-blocks' ) }
							>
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
							</a>
						</li>
					</ul>
				) }
			</nav>
		</>
	);
}
