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
 *
 * A Cover looks the same on a dark page as on a light one (owner, 2026-12-26).
 * Palette colors turned with the page, and a photo and WordPress's white did
 * not: a black Cover was light grey under white text in dark mode.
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

// What every element in the parts of the page that match looks like, one list
// per part.
const PAINTED = ( selector ) =>
	[ ...document.querySelectorAll( selector ) ].map( ( part ) =>
		[ part, ...part.querySelectorAll( '*' ) ]
			// WordPress gives a paragraph in a Cover the text color around it,
			// and the scheme toggle shows which scheme the page has.
			.filter(
				( e ) =>
					! e.closest(
						'.cds--modal-header__label, .awt-color-scheme-toggle'
					)
			)
			.map( ( e ) => {
				const style = getComputedStyle( e );
				return [
					e.tagName,
					e.textContent.trim().slice( 0, 20 ),
					style.display,
					style.color,
					style.backgroundColor,
					style.borderTopColor,
					style.borderBottomColor,
					style.colorScheme,
				].join( ' | ' );
			} )
	);

// A Toggle slides to its state when the page loads.
const HOLD_STILL = {
	content:
		'*, ::before, ::after { transition: none !important; animation: none !important; }',
};

const LOGO =
	'<!-- wp:html --><div class="wp-block-site-logo"><span class="awt-logo--light">L</span><span class="awt-logo--dark">D</span></div><!-- /wp:html -->';
const EVERYTHING = `${ LOGO }${ WIDGETS }${ FORMS }${ BLOCKS }`;

test( 'a box with its own background looks the same in a Cover as on the page', async ( {
	page,
	requestUtils,
} ) => {
	const box = `<!-- wp:group {"backgroundColor":"background","textColor":"text-primary","className":"gate-box"} --><div class="wp-block-group gate-box has-text-primary-color has-background-background-color has-text-color has-background">${ EVERYTHING }</div><!-- /wp:group -->`;
	const painted = async ( content ) => {
		const created = await requestUtils.createPage( {
			title: 'gate: box in a cover',
			content,
			status: 'publish',
		} );
		await page.goto( `/?page_id=${ created.id }` );
		await page.addStyleTag( HOLD_STILL );
		return page.evaluate( PAINTED, '.gate-box' );
	};
	const [ onPage ] = await painted( box );
	const [ inDark, inLight ] = await painted(
		`${ cover( '#161616', false, box ) }\n${ cover(
			'#ffffff',
			true,
			box
		) }`
	);
	expect( onPage.length ).toBeGreaterThan( 500 );
	expect( inDark ).toEqual( onPage );
	expect( inLight ).toEqual( onPage );
} );

// A Cover whose overlay is a palette color.
const paletteCover = ( color, light, content ) =>
	`<!-- wp:cover {"overlayColor":"${ color }","isUserOverlayColor":true${
		light ? ',"isDark":false' : ''
	}} -->
<div class="wp-block-cover${
		light ? ' is-light' : ''
	}"><span aria-hidden="true" class="wp-block-cover__background has-${ color }-background-color has-background-dim-100 has-background-dim"></span><div class="wp-block-cover__inner-container">${ content }</div></div>
<!-- /wp:cover -->`;

test( 'a Cover looks the same on a dark page as on a light one, and in its editor', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const picked = p( 'Picked white', 'background' );
	const create = ( title, ...covers ) =>
		requestUtils.createPage( {
			title: `gate: covers in dark mode, ${ title }`,
			content: covers.join( '\n' ),
			status: 'publish',
		} );
	const plain = await create(
		'plain',
		paletteCover( 'text-primary', false, picked + INSIDE ),
		paletteCover( 'layer-01', true, INSIDE ),
		cover( '#12263a', false, picked + INSIDE )
	);
	const everything = await create(
		'every block',
		cover( '#12263a', false, EVERYTHING ),
		cover( '#ffffff', true, EVERYTHING )
	);
	const open = async ( { id }, colorScheme ) => {
		await page.emulateMedia( { colorScheme, reducedMotion: 'reduce' } );
		await page.goto( `/?page_id=${ id }` );
		await expect( page.locator( 'body' ) ).toHaveClass(
			colorScheme === 'dark' ? /cds--g100/ : /cds--white/
		);
		await page.addStyleTag( HOLD_STILL );
		return {
			painted: await page.evaluate( PAINTED, '.wp-block-cover' ),
			...( await page.evaluate( MEASURE ) ),
		};
	};
	const light = await open( plain, 'light' );
	expect( light.painted ).toHaveLength( 3 );
	expect( light.low ).toEqual( [] );
	expect( await open( plain, 'dark' ) ).toEqual( light );
	const all = await open( everything, 'light' );
	expect( all.painted.flat().length ).toBeGreaterThan( 1000 );
	expect( await open( everything, 'dark' ) ).toEqual( all );

	// The canvas follows the desktop, so the same editor shows both.
	await page.emulateMedia( { colorScheme: 'light' } );
	await admin.editPost( plain.id );
	await editor.canvas
		.locator( '.wp-block-cover .awt-section p' )
		.last()
		.waitFor();
	const canvas = page.frame( 'editor-canvas' );
	const content = editor.canvas.locator(
		'.wp-block-cover > .wp-block-cover__inner-container'
	);
	await expect( content ).toHaveCount( 3 );
	await expect( content.last() ).toHaveClass( /cds--g100/ );
	const overlays = () =>
		canvas.evaluate( () => [
			getComputedStyle( document.body ).backgroundColor,
			...[
				...document.querySelectorAll(
					'.wp-block-cover > .wp-block-cover__background'
				),
			].map( ( e ) => getComputedStyle( e ).backgroundColor ),
		] );
	const [ lightBody, ...lightOverlays ] = await overlays();
	const lightCanvas = await canvas.evaluate( MEASURE );
	expect( lightCanvas.own ).toEqual( light.own );
	await page.emulateMedia( { colorScheme: 'dark' } );
	const [ darkBody, ...darkOverlays ] = await overlays();
	expect( darkBody ).not.toBe( lightBody );
	expect( darkOverlays ).toEqual( lightOverlays );
	expect( await canvas.evaluate( MEASURE ) ).toEqual( lightCanvas );
} );

test( 'in a Section with its own theme a Cover takes the colors of the Section', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: cover in a dark section',
		content: `<!-- wp:awt/section {"themeScope":"dark"} -->${ paletteCover(
			'layer-01',
			true,
			p( 'Picked', 'text-primary' )
		) }<!-- /wp:awt/section -->`,
		status: 'publish',
	} );
	// The Cover's background, its text and its link.
	const LOOK = () =>
		[ '.wp-block-cover__background', 'p', 'p a' ].map( ( selector ) => {
			const style = getComputedStyle(
				document.querySelector( `.wp-block-cover ${ selector }` )
			);
			return selector.startsWith( 'p' )
				? style.color
				: style.backgroundColor;
		} );
	const DARK = [
		'rgb(38, 38, 38)',
		'rgb(244, 244, 244)',
		'rgb(120, 169, 255)',
	];
	const LIGHT = [
		'rgb(244, 244, 244)',
		'rgb(22, 22, 22)',
		'rgb(15, 98, 254)',
	];
	await page.goto( `/?page_id=${ created.id }` );
	expect( await page.evaluate( LOOK ) ).toEqual( DARK );

	await admin.editPost( created.id );
	await editor.canvas.locator( '.wp-block-cover p a' ).waitFor();
	const look = () => page.frame( 'editor-canvas' ).evaluate( LOOK );
	await expect.poll( look ).toEqual( DARK );
	// Changing the Section's theme changes the Cover at once.
	await page.emulateMedia( { colorScheme: 'dark' } );
	await page.evaluate( () => {
		const { select, dispatch } = window.wp.data;
		const [ section ] =
			select( 'core/block-editor' ).getBlocksByName( 'awt/section' );
		dispatch( 'core/block-editor' ).updateBlockAttributes( section, {
			themeScope: 'inherit',
		} );
	} );
	await expect.poll( look ).toEqual( LIGHT );
} );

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
