/**
 * No text that can wrap has lines as high as its letters.
 *
 * Carbon's reset sets `line-height: 1` on the page and everything inherits it.
 * Block after block turned up cramped once its text wrapped on a phone:
 * captions, Code, Details, then the Tooltip, tables, lists and quotes
 * (2026-12-27). This looks at every text of the shared fixtures and of
 * WordPress's own blocks, so the next one fails here instead.
 */

const { test, expect } = require( './fixtures' );
const { PAGES } = require( './fixture-pages' );

// WordPress's blocks whose text can wrap, the ones that list posts included.
const CORE = `
<!-- wp:list --><ul class="wp-block-list"><!-- wp:list-item --><li>One item</li><!-- /wp:list-item --></ul><!-- /wp:list -->
<!-- wp:quote --><blockquote class="wp-block-quote"><!-- wp:paragraph --><p>A quote.</p><!-- /wp:paragraph --><cite>Its source</cite></blockquote><!-- /wp:quote -->
<!-- wp:pullquote --><figure class="wp-block-pullquote"><blockquote><p>A pullquote.</p><cite>Its source</cite></blockquote></figure><!-- /wp:pullquote -->
<!-- wp:table --><figure class="wp-block-table"><table class="has-fixed-layout"><thead><tr><th>Plan</th></tr></thead><tbody><tr><td>Basic</td></tr></tbody></table><figcaption class="wp-element-caption">Our plans</figcaption></figure><!-- /wp:table -->
<!-- wp:file {"href":"https://example.com/report.pdf"} --><div class="wp-block-file"><a href="https://example.com/report.pdf">The yearly report</a><a href="https://example.com/report.pdf" class="wp-block-file__button wp-element-button" download>Download</a></div><!-- /wp:file -->
<!-- wp:details {"showContent":true} --><details class="wp-block-details" open><summary>A summary</summary><!-- wp:paragraph --><p>What it opens.</p><!-- /wp:paragraph --></details><!-- /wp:details -->
<!-- wp:latest-posts {"displayPostContent":true,"displayAuthor":true,"displayPostDate":true} /-->
<!-- wp:latest-comments /-->
<!-- wp:categories /-->
<!-- wp:archives /-->
<!-- wp:page-list /-->
`;

// One word or one line by design, or not AWT's to style.
const LEFT_OUT = [
	'.cds--skip-to-content',
	'.cds--visually-hidden',
	'.screen-reader-text',
	// The word a Tooltip explains.
	'.cds--definition-term',
	'.awt-pricing-tile__price-period',
	// "Log out".
	'.wp-block-loginout > a',
	'.wp-block-awt-pagination',
	// The author's own HTML.
	'.wp-block-html',
].join();

const cramped = ( body, leftOut ) =>
	body.evaluate( ( root, skip ) => {
		const out = new Set();
		for ( const el of root.querySelectorAll( '*' ) ) {
			const hasText = [ ...el.childNodes ].some(
				( node ) => node.nodeType === 3 && node.textContent.trim()
			);
			if (
				! hasText ||
				el.closest( `script, style, noscript, select, ${ skip }` )
			) {
				continue;
			}
			const style = el.ownerDocument.defaultView.getComputedStyle( el );
			// Big headings are set tighter, down to 1.1.
			if (
				parseFloat( style.lineHeight ) <
				1.1 * parseFloat( style.fontSize )
			) {
				out.add(
					`${ el.tagName.toLowerCase() }.${
						el.className
					}: ${ el.textContent.trim().slice( 0, 30 ) }`
				);
			}
		}
		return [ ...out ];
	}, leftOut );

test( 'text that can wrap has space between its lines', async ( {
	page,
	requestUtils,
} ) => {
	await requestUtils.createPost( {
		title: 'A post for the lists',
		content:
			'<!-- wp:paragraph --><p>Its excerpt.</p><!-- /wp:paragraph -->',
		status: 'publish',
	} );
	const pages = [
		...PAGES.filter( ( { password } ) => ! password ),
		{ title: "WordPress's blocks", content: CORE },
	];
	for ( const { title, content } of pages ) {
		const { id } = await requestUtils.createPage( {
			title: `gate: line heights, ${ title }`,
			content,
			status: 'publish',
		} );
		await page.goto( `/?page_id=${ id }` );
		expect(
			await cramped( page.locator( 'main' ), LEFT_OUT ),
			title
		).toEqual( [] );
	}
	// The control: the page did show the lists of posts.
	await expect(
		page.locator( '.wp-block-latest-posts__post-excerpt' ).first()
	).toBeVisible();
	await expect(
		page.locator( '.wp-block-archives a' ).first()
	).toBeVisible();
} );

// WordPress sets 1.5 on the canvas, so this held before the page did.
test( 'and in the editor', async ( { admin, editor, requestUtils } ) => {
	const { id } = await requestUtils.createPage( {
		title: 'gate: line heights in the editor',
		content: CORE,
		status: 'publish',
	} );
	await admin.editPost( id );
	await editor.canvas.locator( '.wp-block-archives a' ).first().waitFor();
	expect(
		await cramped(
			editor.canvas.locator( '.wp-block-post-content' ),
			`${ LEFT_OUT }, .components-placeholder`
		)
	).toEqual( [] );
} );

test( 'a line height set in Styles wins', async ( { page, requestUtils } ) => {
	const { id } = await requestUtils.createPage( {
		title: 'gate: line heights from Styles',
		content: CORE,
		status: 'publish',
	} );
	await page.goto( `/?page_id=${ id }` );

	const lines = ( name ) =>
		page
			.locator( `main .wp-block-${ name }` )
			.first()
			.evaluate( ( el ) => {
				const { lineHeight, fontSize } =
					el.ownerDocument.defaultView.getComputedStyle( el );
				return (
					Math.round(
						( 10 * parseFloat( lineHeight ) ) /
							parseFloat( fontSize )
					) / 10
				);
			} );
	const names = [
		'list',
		'quote',
		'table',
		'file',
		'details',
		'latest-posts',
		'categories',
		'archives',
		'page-list',
	];
	for ( const name of names ) {
		expect( await lines( name ), name ).toBe( 1.5 );
	}

	// The rule WordPress prints for it, ahead of the theme's own CSS.
	await page.evaluate( ( all ) => {
		const style = document.createElement( 'style' );
		style.textContent = all
			.map(
				( name ) => `:root :where(.wp-block-${ name }){line-height:1.8}`
			)
			.join( '' );
		document.head.prepend( style );
	}, names );
	for ( const name of names ) {
		expect( await lines( name ), name ).toBe( 1.8 );
	}
} );
