/**
 * Links and AWT blocks in WordPress's Cover block are readable on it.
 *
 * WordPress writes a Cover's text in white or black to suit its background;
 * links and AWT blocks kept the page's colors, so in a dark Cover on a light
 * page a link measured 3.1:1 and a Tile's text 1.1:1 (AWT Premium session,
 * 2026-12-26). The theme's inc/core-cover.php and src/cover-editor.js fix it
 * on the page and in the editor.
 *
 * What an author picked by hand must stay readable too: a white card in a
 * dark Cover keeps the page's link color, and a color picked for a Tile's text
 * follows the Tile.
 */

const { test, expect } = require( './fixtures' );
const { WIDGETS, FORMS, CONTENT: BLOCKS } = require( './fixture-pages' );

const p = ( text, color ) =>
	`<!-- wp:paragraph${ color ? ` {"textColor":"${ color }"}` : '' } --><p${
		color ? ` class="has-${ color }-color has-text-color"` : ''
	}>${ text } <a href="/x">link</a></p><!-- /wp:paragraph -->`;
const card = ( color, content ) =>
	`<!-- wp:group {"backgroundColor":"${ color }"} --><div class="wp-block-group has-${ color }-background-color has-background">${ content }</div><!-- /wp:group -->`;
const tile = ( content ) =>
	`<!-- wp:awt/tile -->${ content }<!-- /wp:awt/tile -->`;
const cover = ( hex, light, content ) =>
	`<!-- wp:cover {"customOverlayColor":"${ hex }","isUserOverlayColor":true${
		light ? ',"isDark":false' : ''
	}} -->
<div class="wp-block-cover${
		light ? ' is-light' : ''
	}"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-100 has-background-dim" style="background-color:${ hex }"></span><div class="wp-block-cover__inner-container">${ content }</div></div>
<!-- /wp:cover -->`;

const INSIDE = [
	p( 'On the cover' ),
	'<!-- wp:awt/button {"text":"Tertiary","kind":"tertiary"} /-->',
	tile( p( 'Tile' ) ),
	tile( p( 'Tile, picked', 'text-primary' ) ),
	card( 'background', p( 'Card', 'text-primary' ) ),
	`<!-- wp:awt/section {"themeScope":"light","backgroundColor":"background"} -->${ card(
		'layer-01',
		p( 'Card in a light section', 'text-primary' )
	) }<!-- /wp:awt/section -->`,
].join( '' );
const CONTENT = `${ cover(
	'#12263a',
	false,
	`${ INSIDE }${ cover(
		'#ffffff',
		true,
		`${ p( 'Nested' ) }${ card(
			'background',
			p( 'Nested card', 'text-primary' )
		) }`
	) }`
) }\n${ cover( '#ffffff', true, INSIDE ) }`;

// Every piece of visible text in the Covers with less contrast than 4.5:1
// against what is behind it, and the Covers' own text color.
const MEASURE = () => {
	const rgba = ( color ) => {
		const [ r, g, b, a = 1 ] = color.match( /[\d.]+/g ).map( Number );
		return [ r, g, b, a ];
	};
	// A see-through color on what is under it.
	const on = ( top, under ) => [
		...[ 0, 1, 2 ].map(
			( i ) => top[ i ] * top[ 3 ] + under[ i ] * ( 1 - top[ 3 ] )
		),
		1,
	];
	const light = ( color ) => {
		const [ r, g, b ] = color.map( ( v ) =>
			v / 255 <= 0.03928
				? v / 255 / 12.92
				: ( ( v / 255 + 0.055 ) / 1.055 ) ** 2.4
		);
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	};
	const behind = ( node ) => {
		const own = rgba( getComputedStyle( node ).backgroundColor );
		if ( own[ 3 ] === 1 ) {
			return own;
		}
		const overlay = node.querySelector(
			':scope > .wp-block-cover__background'
		);
		return on(
			own,
			overlay
				? rgba( getComputedStyle( overlay ).backgroundColor )
				: behind( node.parentElement )
		);
	};
	const covers = [ ...document.querySelectorAll( '.wp-block-cover' ) ];
	const low = [];
	let count = 0;
	for ( const cov of covers ) {
		const walker = document.createTreeWalker( cov, NodeFilter.SHOW_TEXT );
		while ( walker.nextNode() ) {
			const text = walker.currentNode.textContent.trim();
			const element = walker.currentNode.parentElement;
			const box = element.getBoundingClientRect();
			if (
				! text ||
				element.closest( '.wp-block-cover' ) !== cov ||
				element.closest(
					'style, script, noscript, option, [hidden], [disabled], [aria-disabled="true"], .cds--visually-hidden'
				) ||
				getComputedStyle( element ).visibility !== 'visible' ||
				box.width < 2 ||
				box.height < 2 ||
				/^[\uFEFF\u200B]+$/.test( text )
			) {
				continue;
			}
			count++;
			const back = behind( element );
			const [ a, b ] = [
				light( on( rgba( getComputedStyle( element ).color ), back ) ),
				light( back ),
			].sort( ( x, y ) => y - x );
			const ratio = ( a + 0.05 ) / ( b + 0.05 );
			if ( ratio < 4.5 ) {
				low.push(
					`${ element.tagName } "${ text.slice(
						0,
						30
					) }": ${ ratio.toFixed( 1 ) }`
				);
			}
		}
	}
	const own = covers.map(
		( one ) =>
			getComputedStyle(
				one.querySelector( ':scope > .wp-block-cover__inner-container' )
			).color
	);
	return { count, low, own };
};
const READABLE = {
	count: 26,
	low: [],
	// WordPress's own white and black.
	own: [ 'rgb(255, 255, 255)', 'rgb(0, 0, 0)', 'rgb(0, 0, 0)' ],
};

for ( const colorScheme of [ 'light', 'dark' ] ) {
	test( `everything in a Cover is readable on a ${ colorScheme } page, and in its editor`, async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await page.emulateMedia( { colorScheme, reducedMotion: 'reduce' } );
		const created = await requestUtils.createPage( {
			title: `gate: cover colors, ${ colorScheme }`,
			content: CONTENT,
			status: 'publish',
		} );
		await page.goto( `/?page_id=${ created.id }` );
		await expect( page.locator( 'body' ) ).toHaveClass(
			colorScheme === 'dark' ? /cds--g100/ : /cds--white/
		);
		expect( await page.evaluate( MEASURE ) ).toEqual( READABLE );

		await admin.editPost( created.id );
		await editor.canvas
			.locator( '.wp-block-cover .wp-block-cover .has-background p' )
			.waitFor();
		await expect
			.poll( () => page.frame( 'editor-canvas' ).evaluate( MEASURE ) )
			.toEqual( READABLE );
	} );
}

for ( const colorScheme of [ 'light', 'dark' ] ) {
	test( `the text of every block is readable in a Cover on a ${ colorScheme } page`, async ( {
		page,
		requestUtils,
	} ) => {
		await page.emulateMedia( { colorScheme, reducedMotion: 'reduce' } );
		const blocks = WIDGETS + FORMS + BLOCKS;
		const created = await requestUtils.createPage( {
			title: `gate: every block in a cover, ${ colorScheme }`,
			content: `${ cover( '#161616', false, blocks ) }\n${ cover(
				'#ffffff',
				true,
				blocks
			) }`,
			status: 'publish',
		} );
		await page.goto( `/?page_id=${ created.id }` );
		const { count, low } = await page.evaluate( MEASURE );
		expect( low ).toEqual( [] );
		expect( count ).toBeGreaterThan( 250 );
	} );
}

test( 'the editor follows a Cover as its color changes', async ( {
	admin,
	editor,
	page,
} ) => {
	await admin.createNewPost( { postType: 'page' } );
	await editor.insertBlock( { name: 'core/cover' } );
	const cov = editor.canvas.locator( '.wp-block-cover' );
	const content = cov.locator( '> .wp-block-cover__inner-container' );
	const overlay = ( hex ) =>
		page.evaluate( ( customOverlayColor ) => {
			const { select, dispatch } = window.wp.data;
			const [ block ] =
				select( 'core/block-editor' ).getBlocksByName( 'core/cover' );
			dispatch( 'core/block-editor' ).updateBlockAttributes( block, {
				customOverlayColor,
				isUserOverlayColor: true,
				dimRatio: 100,
				isDark: customOverlayColor === '#12263a',
			} );
		}, hex );
	// A new one is a placeholder, with no content to color.
	await expect( cov ).toHaveClass( /is-placeholder/ );
	await expect( content ).toHaveCount( 0 );
	await overlay( '#12263a' );
	await expect( content ).toHaveClass( /awt-cover-content cds--g100/ );
	await overlay( '#ffffff' );
	await expect( cov ).toHaveClass( /is-light/ );
	await expect( content ).toHaveClass( /awt-cover-content cds--white/ );
	await expect( content ).not.toHaveClass( /cds--g100/ );
	// None of it is saved.
	expect( await editor.getEditedPostContent() ).not.toMatch( /cds--|awt-/ );
} );
