/**
 * Another design system can draw the Accordion, Accordion item and FAQ
 * question editor previews and choose their settings, as it can the
 * Notification's.
 *
 * `awt.classesFor` answers the accordion's and each part's classes, as
 * `classes_for()` does on the published page (src/shared/classes-for.js);
 * a part may get none, and the FAQ question keeps its own awt-faq-item*
 * classes. `awt.componentOptions` can leave out any setting;
 * `awt.componentNotes` adds a note at the top of each panel;
 * `awt.componentPreview` can change the root element, draw something before
 * the accordion's items, and arrange an item's parts. Without a filter the
 * previews keep Carbon's classes, markup and every setting.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/accordion -->
<!-- wp:awt/accordion-item {"title":"Section","disabled":true} -->
<!-- wp:paragraph --><p>Body</p><!-- /wp:paragraph -->
<!-- /wp:awt/accordion-item -->
<!-- wp:awt/faq-item {"question":"Question?"} -->
<!-- wp:paragraph --><p>Answer</p><!-- /wp:paragraph -->
<!-- /wp:awt/faq-item -->
<!-- /wp:awt/accordion -->
<!-- wp:awt/faq-item {"question":"Alone?"} -->
<!-- wp:paragraph --><p>Answer</p><!-- /wp:paragraph -->
<!-- /wp:awt/faq-item -->`;

// Select the accordion, one of its children, or the standalone question.
const SELECT = ( which ) => {
	const { select, dispatch } = window.wp.data;
	const [ accordion, alone ] = select( 'core/block-editor' ).getBlocks();
	const block = {
		accordion,
		item: accordion.innerBlocks[ 0 ],
		faq: accordion.innerBlocks[ 1 ],
		alone,
	}[ which ];
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/accordion', ( classes, c, v ) => {
		if ( c !== 'accordion' ) {
			return classes;
		}
		return v.element ? '' : `gate-acc gate-acc--${ v.size }`;
	} );
	addFilter( 'awt.componentOptions', 'gate/accordion', ( options, ctx ) => {
		const hide = {
			accordion: [ 'align', 'singleOpen' ],
			'accordion-item': [ 'disabled' ],
			'faq-item': [ 'defaultExpanded' ],
		}[ ctx.component ];
		if ( ! hide ) {
			return options;
		}
		if ( ctx.setting === 'size' || ctx.setting === 'level' ) {
			return options.filter(
				( o ) => o.value === '2' || o.value === 'lg'
			);
		}
		return hide.includes( ctx.setting ) ? null : options;
	} );
	addFilter( 'awt.componentNotes', 'gate/accordion', ( notes, ctx ) =>
		[ 'accordion', 'accordion-item', 'faq-item' ].includes( ctx.component )
			? [
					...notes,
					{ status: 'info', message: `Note: ${ ctx.component }` },
			  ]
			: notes
	);
};

const ADD_PREVIEW = () => {
	const el = window.wp.element.createElement;
	window.wp.hooks.addFilter(
		'awt.componentPreview',
		'gate/accordion',
		( preview, ctx ) => {
			if ( ctx.component === 'accordion' ) {
				return {
					tagName: 'div',
					start: el( 'p', { className: 'gate-start' }, 'Show all' ),
				};
			}
			if (
				ctx.component === 'accordion-item' ||
				ctx.component === 'faq-item'
			) {
				return {
					tagName: 'section',
					layout: ( p ) =>
						el(
							'div',
							{
								className: 'gate-layout',
								'data-in-accordion': String(
									!! ctx.inAccordion
								),
							},
							p.title,
							p.content
						),
				};
			}
			return preview;
		}
	);
};

const NO_STRAY_SPACE = ( el ) => ! /\s{2}|^\s|\s$/.test( el.className );

test( 'design system filters shape the Accordion previews and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: accordion design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const accordion = editor.canvas.locator( '.wp-block-awt-accordion' );
	await accordion.waitFor();
	const item = accordion.locator( '.wp-block-awt-accordion-item' );
	const faq = accordion.locator( '.wp-block-awt-faq-item' );
	const alone = editor.canvas.locator(
		'.is-root-container > .wp-block-awt-faq-item'
	);
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );

	// Carbon, with no filter: classes, markup and every setting.
	await page.evaluate( SELECT, 'accordion' );
	await expect( accordion ).toHaveClass(
		/\bcds--accordion cds--accordion--end cds--accordion--md\b/
	);
	expect( await accordion.evaluate( ( n ) => n.tagName ) ).toBe( 'UL' );
	await expect( item ).toHaveClass(
		/\bcds--accordion__item cds--accordion__item--disabled\b/
	);
	await expect( item.locator( ':scope > h3 > button' ) ).toHaveClass(
		'cds--accordion__heading'
	);
	await expect( faq ).toHaveClass( /\bawt-faq-item cds--accordion__item\b/ );
	expect( await faq.evaluate( ( n ) => n.tagName ) ).toBe( 'LI' );
	expect( await alone.evaluate( ( n ) => n.tagName ) ).toBe( 'DIV' );
	for ( const name of [
		'Arrow position',
		'Size',
		'Open one section at a time',
	] ) {
		await expect( sidebar.getByLabel( name ) ).toBeVisible();
	}

	await page.evaluate( ADD_FILTERS );

	// The accordion: its classes, one setting narrowed and two left out.
	await page.evaluate( SELECT, 'accordion' );
	await expect( accordion ).toHaveClass( /\bgate-acc gate-acc--md\b/ );
	await expect( accordion ).not.toHaveClass( /cds--/ );
	const size = sidebar.getByLabel( 'Size' );
	expect(
		await size
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) )
	).toEqual( [ 'lg', 'md' ] );
	await expect( sidebar.getByLabel( 'Arrow position' ) ).toHaveCount( 0 );
	await expect(
		sidebar.getByLabel( 'Open one section at a time' )
	).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Note: accordion' ) ).toBeVisible();

	// The item: parts with no class of ours, Disabled left out.
	await page.evaluate( SELECT, 'item' );
	await expect( item ).not.toHaveClass( /cds--/ );
	expect( await item.evaluate( NO_STRAY_SPACE ) ).toBe( true );
	expect(
		await item.locator( ':scope > h3 > button' ).getAttribute( 'class' )
	).toBeNull();
	expect(
		await item
			.locator( ':scope > h3 > button > svg' )
			.getAttribute( 'class' )
	).toBeNull();
	await expect( sidebar.getByLabel( 'Disabled' ) ).toHaveCount( 0 );
	await expect( sidebar.getByLabel( 'Open by default' ) ).toBeVisible();
	await expect( sidebar.getByText( 'Note: accordion-item' ) ).toBeVisible();

	// The FAQ question: its own classes only, Open by default left out.
	await page.evaluate( SELECT, 'faq' );
	await expect( faq ).toHaveClass( /\bawt-faq-item\b/ );
	await expect( faq ).not.toHaveClass( /cds--/ );
	await expect( faq.locator( ':scope > h3 > button' ) ).toHaveClass(
		'awt-faq-item__trigger'
	);
	await expect( sidebar.getByLabel( 'Open by default' ) ).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Note: faq-item' ) ).toBeVisible();

	// Previews of their own: root elements, a start, and layouts.
	await page.evaluate( ADD_PREVIEW );
	await page.evaluate( SELECT, 'accordion' );
	await page.evaluate( SELECT, 'item' );
	await page.evaluate( SELECT, 'faq' );
	await page.evaluate( SELECT, 'alone' );
	expect( await accordion.evaluate( ( n ) => n.tagName ) ).toBe( 'DIV' );
	await expect( accordion.locator( ':scope > .gate-start' ) ).toHaveText(
		'Show all'
	);
	expect( await item.evaluate( ( n ) => n.tagName ) ).toBe( 'SECTION' );
	await expect( item.locator( ':scope > .gate-layout' ) ).toContainText(
		'Section'
	);
	await expect( item.locator( ':scope > h3' ) ).toHaveCount( 0 );
	await expect( faq.locator( ':scope > .gate-layout' ) ).toHaveAttribute(
		'data-in-accordion',
		'true'
	);
	await expect( alone.locator( ':scope > .gate-layout' ) ).toHaveAttribute(
		'data-in-accordion',
		'false'
	);
	await expect( alone.locator( ':scope > .gate-layout' ) ).toContainText(
		'Answer'
	);
} );

test( 'an empty panel is left out, and a FAQ question knows where it sits', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: accordion empty panel and FAQ context',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	await editor.canvas.locator( '.wp-block-awt-accordion' ).waitFor();
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const panel = ( name ) =>
		sidebar.getByRole( 'button', { name, exact: true } );

	// Every Accordion setting hidden and no note: no Accordion panel.
	await page.evaluate( () => {
		window.wp.hooks.addFilter(
			'awt.componentOptions',
			'gate/empty',
			( options, ctx ) => {
				if ( ctx.component === 'accordion' ) {
					return null;
				}
				// A lone question has no heading level to choose.
				if ( ctx.component === 'faq-item' && ctx.setting === 'level' ) {
					return ctx.inAccordion ? options : null;
				}
				return options;
			}
		);
	} );
	await page.evaluate( SELECT, 'accordion' );
	await expect( panel( 'Accordion' ) ).toHaveCount( 0 );

	// A note brings it back, with the note in it.
	await page.evaluate( () => {
		window.wp.hooks.addFilter(
			'awt.componentNotes',
			'gate/empty',
			( notes, ctx ) => {
				if ( ctx.component === 'accordion' ) {
					return [ ...notes, { message: 'Accordion note.' } ];
				}
				if ( ctx.component === 'faq-item' ) {
					return [
						...notes,
						{ message: `In an accordion: ${ ctx.inAccordion }` },
					];
				}
				return notes;
			}
		);
	} );
	await page.evaluate( SELECT, 'item' );
	await page.evaluate( SELECT, 'accordion' );
	await expect( panel( 'Accordion' ) ).toBeVisible();
	await expect( sidebar.getByText( 'Accordion note.' ) ).toBeVisible();

	// The FAQ question's settings and notes hear whether it is in an
	// Accordion.
	await page.evaluate( SELECT, 'faq' );
	await expect(
		sidebar.getByLabel( 'Question heading level' )
	).toBeVisible();
	await expect( sidebar.getByText( 'In an accordion: true' ) ).toBeVisible();
	await page.evaluate( SELECT, 'alone' );
	await expect( sidebar.getByLabel( 'Question heading level' ) ).toHaveCount(
		0
	);
	await expect( sidebar.getByLabel( 'Open by default' ) ).toBeVisible();
	await expect( sidebar.getByText( 'In an accordion: false' ) ).toBeVisible();
} );
