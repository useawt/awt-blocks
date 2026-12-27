/**
 * Right-to-left sites (Arabic, Hebrew): the page is the mirror image of the
 * left-to-right one.
 *
 * Every fixture page is loaded in both directions and each element is compared
 * with its mirror image: where it stands in its parent, its paddings, margins
 * and borders, the side a shadow is drawn on, and how far a pseudo-element has
 * moved. Carbon turns itself for the most part, but not everywhere, and a
 * second turning undoes it: a right-to-left copy of the block styles did that
 * to the Toggle, the Checkbox, the Accordion and the Toggletip until
 * 2026-12-27, and nothing noticed. A rule with a plain left or right in it
 * fails here as soon as a fixture shows the element.
 *
 * `?awt_test_rtl=1` is the test site's switch (mu-plugins/right-to-left.php).
 */

const { test, expect } = require( './fixtures' );
const { PAGES } = require( './fixture-pages' );

/** Shapes with a side that no shared fixture page has. */
const MORE = `
<!-- wp:awt/accordion {"align":"start"} -->
<!-- wp:awt/accordion-item {"title":"Arrow before the title"} -->
<!-- wp:paragraph --><p>Content.</p><!-- /wp:paragraph -->
<!-- /wp:awt/accordion-item -->
<!-- /wp:awt/accordion -->
<!-- wp:awt/toggle {"label":"Small","name":"small","size":"sm","toggled":true} /-->
<!-- wp:awt/checkbox {"label":"Checked","name":"checked","checked":true,"anchor":"checked"} /-->
<!-- wp:awt/checkbox {"label":"Checked, large","name":"checked-2","checked":true} /-->
<!-- wp:awt/text-input {"label":"Fluid","name":"fluid","fluid":true,"invalid":true,"invalidText":"Enter a value."} /-->
<!-- wp:awt/tabs {"ariaLabel":"Many tabs","anchor":"many"} -->
${ Array.from(
	{ length: 14 },
	( _, i ) => `<!-- wp:awt/tab {"label":"A longer tab ${ i + 1 }"} -->
<!-- wp:paragraph --><p>Panel ${ i + 1 }.</p><!-- /wp:paragraph -->
<!-- /wp:awt/tab -->`
).join( '\n' ) }
<!-- /wp:awt/tabs -->
`;

/**
 * English words in a right-to-left line keep their own order, and so break and
 * space differently: with this they are laid out as mirror images.
 */
const SAME_TEXT = `*, ::before, ::after {
	unicode-bidi: bidi-override !important;
	font-kerning: none !important;
	font-variant-ligatures: none !important;
	transition: none !important;
	animation: none !important;
}`;

/**
 * Measure every element, in a form that can be compared with its mirror image.
 *
 * @return {Object[]} One entry per element, in document order.
 */
function measure() {
	const px = ( value ) => Math.round( parseFloat( value ) || 0 );
	// Each shadow's sideways offset, the first length after its color.
	const shadows = ( value ) =>
		value === 'none'
			? []
			: value
					.split( /,(?![^(]*\))/ )
					.map( ( s ) =>
						px( s.replace( /\w+\([^)]*\)/g, '' ).trim() )
					);
	// Sideways movement, only of what is moved and not also turned or scaled.
	const moved = ( value ) => {
		const m = value.match( /^matrix\(1, 0, 0, 1, (-?[\d.]+), / );
		return m ? px( m[ 1 ] ) : 0;
	};
	const sides = ( el, pseudo ) => {
		const s = window.getComputedStyle( el, pseudo );
		if ( pseudo && [ 'none', 'normal' ].includes( s.content ) ) {
			return null;
		}
		return {
			padding: [ px( s.paddingLeft ), px( s.paddingRight ) ],
			margin: [ px( s.marginLeft ), px( s.marginRight ) ],
			border: [ px( s.borderLeftWidth ), px( s.borderRightWidth ) ],
			shadows: shadows( s.boxShadow ),
			moved: moved( s.transform ),
		};
	};
	return [ ...document.body.querySelectorAll( '*' ) ].map( ( el ) => {
		const box = el.getBoundingClientRect();
		let around = el.parentElement;
		while ( window.getComputedStyle( around ).display === 'contents' ) {
			around = around.parentElement;
		}
		const parent = around.getBoundingClientRect();
		return {
			tag: el.tagName,
			name:
				el.tagName.toLowerCase() +
				[ ...el.classList ].map( ( c ) => `.${ c }` ).join( '' ),
			// Code and fields for an address or a user name read from left to
			// right in every language, and an icon is the same drawing. A
			// checkbox with no styles is the browser's own, and so is its
			// margin.
			skip:
				!! el.closest(
					'script, style, template, [dir="ltr"], code, svg *'
				) ||
				el.matches( 'input:not([class])[type="checkbox"]' ) ||
				el.matches( 'input:not([class])[type="radio"]' ),
			shown: box.width > 0 && box.height > 0,
			width: box.width,
			fromLeft: box.left - parent.left,
			fromRight: parent.right - box.right,
			own: sides( el ),
			before: sides( el, '::before' ),
			// A tick is the same drawing too (its own test is below).
			after: el.matches( '.cds--checkbox-label' )
				? null
				: sides( el, '::after' ),
		};
	} );
}

/**
 * Every way in which one page is not the mirror image of the other.
 *
 * @param {Object[]} ltr What measure() gave from left to right.
 * @param {Object[]} rtl What it gave from right to left.
 * @return {string[]} One line per difference.
 */
function differences( ltr, rtl ) {
	const found = new Set();
	const near = ( a, b ) => Math.abs( a - b ) <= 1.5;
	const swapped = ( [ a, b ], [ c, d ] ) => near( a, d ) && near( b, c );
	ltr.forEach( ( a, i ) => {
		const b = rtl[ i ];
		if ( a.skip ) {
			return;
		}
		if ( a.tag !== b.tag || a.shown !== b.shown ) {
			found.add( `${ a.name }: ${ b.name }, shown ${ b.shown }` );
			return;
		}
		if ( a.shown && ! near( a.width, b.width ) ) {
			found.add( `${ a.name }: ${ a.width } wide, then ${ b.width }` );
		} else if ( a.shown && ! near( a.fromLeft, b.fromRight ) ) {
			found.add(
				`${ a.name }: ${ a.fromLeft } from the left, then ${ b.fromRight } from the right`
			);
		}
		for ( const part of [ 'own', 'before', 'after' ] ) {
			const [ x, y ] = [ a[ part ], b[ part ] ];
			if ( ! x || ! y ) {
				if ( x !== y ) {
					found.add( `${ a.name } ${ part }: only in one direction` );
				}
				continue;
			}
			for ( const side of [ 'padding', 'margin', 'border' ] ) {
				if ( ! swapped( x[ side ], y[ side ] ) ) {
					found.add(
						`${ a.name } ${ part }: ${ side } ${ x[ side ] }, then ${ y[ side ] }`
					);
				}
			}
			if ( x.shadows.some( ( v, n ) => v + y.shadows[ n ] !== 0 ) ) {
				found.add(
					`${ a.name } ${ part }: shadow at ${ x.shadows }, then ${ y.shadows }`
				);
			}
			if ( ! near( x.moved, -y.moved ) ) {
				found.add(
					`${ a.name } ${ part }: moved ${ x.moved }, then ${ y.moved }`
				);
			}
		}
	} );
	return [ ...found ];
}

/**
 * Open a page in one direction, without what would make two mirror images
 * differ in more than their direction.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          id        The page's id.
 * @param {string}                          direction `ltr` or `rtl`.
 */
async function open( page, id, direction ) {
	await page.goto(
		`/?page_id=${ id }${ direction === 'rtl' ? '&awt_test_rtl=1' : '' }`
	);
	await expect( page.locator( 'body' ) ).toHaveCSS( 'direction', direction );
}

test.describe( 'right-to-left site', () => {
	test.use( { storageState: { cookies: [], origins: [] } } );

	for ( const fixture of [
		...PAGES.filter( ( { password } ) => ! password ),
		{ key: 'more', title: 'gate: right to left', content: MORE },
	] ) {
		test( `${ fixture.key }: the page is the mirror image of the left-to-right one`, async ( {
			page,
			requestUtils,
		} ) => {
			const { id } = await requestUtils.createPage( {
				title: fixture.title,
				content: fixture.content,
				status: 'publish',
				...( fixture.comments ? { comment_status: 'open' } : {} ),
			} );
			await page.emulateMedia( { reducedMotion: 'reduce' } );
			for ( const width of [ 1280, 390 ] ) {
				await page.setViewportSize( { width, height: 900 } );
				const seen = {};
				for ( const direction of [ 'ltr', 'rtl' ] ) {
					await open( page, id, direction );
					await page.addStyleTag( { content: SAME_TEXT } );
					await page.evaluate( () => document.fonts.ready );
					seen[ direction ] = await page.evaluate( measure );
				}
				expect( seen.ltr.length ).toBeGreaterThan( 50 );
				expect(
					differences( seen.ltr, seen.rtl ),
					`at ${ width }px`
				).toEqual( [] );
			}
		} );
	}

	test( 'a checkbox shows the same tick and the same dash', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPage( {
			title: 'gate: right to left, tick',
			content: `
<!-- wp:awt/checkbox {"label":"Checked","name":"checked","checked":true} /-->
<!-- wp:awt/checkbox {"label":"Some","name":"some","indeterminate":true} /-->
`,
			status: 'publish',
		} );
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		// The box's own 16px, wherever it stands.
		const picture = async ( label ) => {
			const clip = await label.evaluate( ( el ) => {
				const outer = el.getBoundingClientRect();
				const box = window.getComputedStyle( el, '::before' );
				const px = ( name ) => parseFloat( box[ name ] );
				return {
					x: outer.left + px( 'left' ) + px( 'marginLeft' ),
					y: outer.top + px( 'top' ) + px( 'marginTop' ),
					width: px( 'width' ),
					height: px( 'height' ),
				};
			} );
			expect( clip.width ).toBe( 16 );
			return ( await page.screenshot( { clip } ) ).toString( 'base64' );
		};
		const seen = {};
		for ( const direction of [ 'ltr', 'rtl' ] ) {
			await open( page, id, direction );
			const labels = page.locator( '.cds--checkbox-label' );
			seen[ direction ] = [
				await picture( labels.first() ),
				await picture( labels.last() ),
			];
		}
		// The brightness of every pixel, to tell a drawing from its smoothing.
		const pixels = ( source ) =>
			page.evaluate( async ( data ) => {
				const image = new window.Image();
				image.src = `data:image/png;base64,${ data }`;
				await image.decode();
				const canvas = document.createElement( 'canvas' );
				canvas.width = image.width;
				canvas.height = image.height;
				const context = canvas.getContext( '2d' );
				context.drawImage( image, 0, 0 );
				return [
					...context.getImageData( 0, 0, image.width, image.height )
						.data,
				].filter( ( _, i ) => i % 4 === 0 );
			}, source );
		for ( const mark of [ 0, 1 ] ) {
			const a = await pixels( seen.ltr[ mark ] );
			const b = await pixels( seen.rtl[ mark ] );
			// Something light is drawn on the dark box.
			expect( Math.max( ...a ) - Math.min( ...a ) ).toBeGreaterThan(
				150
			);
			const different = a.filter(
				( value, i ) => Math.abs( value - b[ i ] ) > 60
			);
			expect( different, `mark ${ mark }` ).toEqual( [] );
		}
	} );

	test( 'arrow keys and scroll buttons of Tabs, and arrow keys of the Content switcher, follow the screen', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPage( {
			title: 'gate: right to left, keys',
			content: MORE + PAGES[ 0 ].content,
			status: 'publish',
		} );
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		const focused = ( list ) =>
			page
				.locator( list )
				.evaluateAll( ( all ) =>
					all.indexOf( all[ 0 ].ownerDocument.activeElement )
				);
		for ( const direction of [ 'ltr', 'rtl' ] ) {
			const [ forward, back ] =
				direction === 'ltr'
					? [ 'ArrowRight', 'ArrowLeft' ]
					: [ 'ArrowLeft', 'ArrowRight' ];
			await open( page, id, direction );
			for ( const list of [
				'#many [role="tab"]',
				'main .cds--content-switcher [role="tab"]',
			] ) {
				await page.locator( list ).first().click();
				await page.keyboard.press( forward );
				expect(
					await focused( list ),
					`${ direction } ${ list }`
				).toBe( 1 );
				await page.keyboard.press( back );
				expect(
					await focused( list ),
					`${ direction } ${ list }`
				).toBe( 0 );
			}
			const down = 'main .cds--tabs--vertical [role="tab"]';
			await page.locator( down ).first().click();
			await page.keyboard.press( 'ArrowDown' );
			expect( await focused( down ) ).toBe( 1 );

			// Only the button at the far end shows, and it brings the next
			// tabs in; then the other one shows too and goes back.
			await page.locator( '#many [role="tab"]' ).first().focus();
			const ends = page.locator( '#many .cds--tab--overflow-nav-button' );
			const last = page.locator( '#many [role="tab"]' ).last();
			await expect( ends.first() ).toBeHidden();
			await expect( ends.last() ).toBeVisible();
			const side = direction === 'ltr' ? 'right' : 'left';
			await expect( ends.last() ).toHaveAccessibleName(
				`Scroll tabs ${ side }`
			);
			const at = await ends.last().boundingBox();
			expect( at.x > 640 ).toBe( direction === 'ltr' );
			await expect( last ).not.toBeInViewport();
			await ends.last().click();
			await expect( last ).toBeInViewport();
			await expect( ends.last() ).toBeHidden();
			await ends.first().click();
			await expect( ends.first() ).toBeHidden();
		}
	} );

	test( 'a Toggletip opens inside the screen, on the side its placement says', async ( {
		page,
		requestUtils,
	} ) => {
		const placements = [ 'top', 'bottom' ].flatMap( ( side ) => [
			side,
			`${ side }-start`,
			`${ side }-end`,
		] );
		const tip = ( align, id ) =>
			`<!-- wp:awt/toggletip {"label":"","description":"Backups run at 02:00 in your region, every night of the week.","align":"${ align }","anchor":"${ id }"} /-->`;
		const { id } = await requestUtils.createPage( {
			title: 'gate: right to left, toggletips',
			content: `
${ placements.map( ( align ) => tip( align, align ) ).join( '\n' ) }
`,
			status: 'publish',
		} );
		const measureTip = ( root ) => {
			const rect = ( name ) => {
				const r = root.querySelector( name ).getBoundingClientRect();
				return { left: r.left, right: r.right };
			};
			return {
				button: rect( '.cds--toggletip-button' ),
				tip: rect( '.cds--popover-content' ),
				caret: rect( '.cds--popover-caret' ),
				width: document.documentElement.clientWidth,
			};
		};
		const seen = {};
		for ( const direction of [ 'ltr', 'rtl' ] ) {
			seen[ direction ] = {};
			// In the middle of a wide screen every placement is as chosen;
			// near the start edge of a narrow one, whatever keeps it inside.
			for ( const [ where, width, inset ] of [
				[ 'middle', 1280, '40rem' ],
				[ 'edge', 390, '0' ],
			] ) {
				await page.setViewportSize( { width, height: 900 } );
				await open( page, id, direction );
				await page.addStyleTag( {
					content: `.wp-block-awt-toggletip { display: flex !important; margin: 6rem 0 !important; margin-inline-start: ${ inset } !important; }`,
				} );
				for ( const align of placements ) {
					const root = page.locator( `#${ align }` );
					await root.locator( 'button' ).click();
					await expect(
						root.locator( '.cds--popover-content' )
					).toBeVisible();
					const at = await root.evaluate( measureTip );
					expect( at.tip.left ).toBeGreaterThanOrEqual( 0 );
					expect( at.tip.right ).toBeLessThanOrEqual( at.width );
					seen[ direction ][ `${ where } ${ align }` ] = at;
					await page.keyboard.press( 'Escape' );
				}
			}
		}
		const mirrored = ( { left, right }, width ) => ( {
			left: width - right,
			right: width - left,
		} );
		for ( const [ key, ltr ] of Object.entries( seen.ltr ) ) {
			for ( const part of [ 'button', 'tip', 'caret' ] ) {
				const rtl = seen.rtl[ key ];
				const want = mirrored( ltr[ part ], ltr.width );
				expect(
					Math.abs( rtl[ part ].left - want.left ),
					`${ key }: ${ part } at ${ rtl[ part ].left }, not ${ want.left }`
				).toBeLessThan( 2 );
			}
		}
	} );

	test( 'the “Copied” text opens over the code and points at its button; a Tooltip beside its text points at it', async ( {
		page,
		context,
		requestUtils,
	} ) => {
		await context.grantPermissions( [
			'clipboard-read',
			'clipboard-write',
		] );
		const { id } = await requestUtils.createPage( {
			title: 'gate: right to left, copied and tooltip',
			content: `
<!-- wp:awt/code-snippet {"code":"npm install","variant":"single","anchor":"code"} /-->
<!-- wp:awt/tooltip {"triggerText":"Left","description":"To the left.","align":"left","anchor":"left"} /-->
<!-- wp:awt/tooltip {"triggerText":"Right","description":"To the right.","align":"right","anchor":"right"} /-->
`,
			status: 'publish',
		} );
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		for ( const direction of [ 'ltr', 'rtl' ] ) {
			await page.setViewportSize( { width: 900, height: 900 } );
			await open( page, id, direction );
			await page.addStyleTag( {
				content:
					'#left, #right { display: block !important; text-align: center; }',
			} );
			const snippet = page.locator( '.cds--snippet' );
			const button = snippet.getByRole( 'button' );
			await button.click();
			const tip = snippet.locator( '.cds--popover-content' );
			await expect( tip ).toBeVisible();
			const [ around, from, to, caret ] = await Promise.all(
				[
					snippet,
					button,
					tip,
					snippet.locator( '.cds--popover-caret' ),
				].map( ( part ) => part.boundingBox() )
			);
			expect( to.x ).toBeGreaterThanOrEqual( around.x );
			expect( to.x + to.width ).toBeLessThanOrEqual(
				around.x + around.width
			);
			// The arrow stands between the text and the button.
			const [ first, second ] =
				direction === 'ltr' ? [ to, from ] : [ from, to ];
			expect( first.x + first.width ).toBeLessThanOrEqual( caret.x + 1 );
			expect( caret.x + caret.width ).toBeLessThanOrEqual( second.x + 1 );

			for ( const side of [ 'left', 'right' ] ) {
				const root = page.locator( `#${ side }` );
				await root.locator( 'button' ).hover();
				const content = root.locator( '.cds--tooltip__content' );
				await expect( content ).toHaveAttribute(
					'data-placement',
					side
				);
				const arrow = await content.evaluate( ( el ) => {
					const s = window.getComputedStyle( el, '::after' );
					return { left: s.left, right: s.right };
				} );
				// On the edge that faces the text, 3px over it.
				expect( arrow[ side === 'left' ? 'right' : 'left' ] ).toBe(
					'-3px'
				);
			}
		}
	} );

	test( 'phone numbers read from left to right, and Arabic letters stay joined', async ( {
		page,
		requestUtils,
	} ) => {
		const number = '+46 70 123';
		const { id } = await requestUtils.createPage( {
			title: 'gate: right to left, phone numbers',
			content: `
<!-- wp:paragraph --><p><a href="tel:+4670123">${ number }</a></p><!-- /wp:paragraph -->
<!-- wp:awt/link {"text":"${ number }","href":"tel:+4670123","iconName":"phone"} /-->
<!-- wp:awt/button {"text":"${ number }","href":"tel:+4670123"} /-->
<!-- wp:awt/tile {"variant":"clickable","href":"tel:+4670123"} -->
<!-- wp:heading --><h2 class="wp-block-heading">${ number }</h2><!-- /wp:heading -->
<!-- /wp:awt/tile -->
<!-- wp:awt/hero {"eyebrow":"New","heading":"Heading"} /-->
`,
			status: 'publish',
		} );
		await open( page, id, 'rtl' );
		const links = page.locator( 'main a[href^="tel:"]' );
		await expect( links ).toHaveCount( 4 );
		for ( const link of await links.all() ) {
			const [ plus, last ] = await link.evaluate( ( el ) => {
				const texts = document.createTreeWalker(
					el,
					window.NodeFilter.SHOW_TEXT
				);
				let text = texts.nextNode();
				while ( ! text.data.trim() ) {
					text = texts.nextNode();
				}
				return [ 0, text.length - 1 ].map( ( i ) => {
					const range = document.createRange();
					range.setStart( text, i );
					range.setEnd( text, i + 1 );
					return range.getBoundingClientRect().left;
				} );
			} );
			expect( plus ).toBeLessThan( last );
		}
		// The heading of a Tile still starts on the right.
		const gaps = await page
			.locator( 'main .cds--tile h2' )
			.evaluate( ( el ) => {
				const range = document.createRange();
				range.selectNodeContents( el );
				const text = range.getBoundingClientRect();
				const box = el.getBoundingClientRect();
				return [ text.left - box.left, box.right - text.right ];
			} );
		expect( gaps[ 0 ] ).toBeGreaterThan( 100 );
		expect( gaps[ 1 ] ).toBeLessThan( 2 );
		const spacing = () =>
			page
				.locator( '.awt-hero__eyebrow, main .cds--btn' )
				.evaluateAll( ( all ) =>
					all.map(
						( el ) => window.getComputedStyle( el ).letterSpacing
					)
				);
		expect( ( await spacing() ).includes( 'normal' ) ).toBe( false );
		await page.evaluate( () => ( document.documentElement.lang = 'ar' ) );
		expect( new Set( await spacing() ) ).toEqual( new Set( [ 'normal' ] ) );
	} );
} );

test( 'the editor’s canvas is the mirror image of the left-to-right one', async ( {
	admin,
	editor,
	requestUtils,
} ) => {
	const { id } = await requestUtils.createPage( {
		title: 'gate: right to left, editor',
		content: PAGES.filter( ( { key } ) =>
			[ 'widgets', 'forms' ].includes( key )
		)
			.map( ( { content } ) => content )
			.concat( MORE )
			.join( '' )
			// The fixtures' own notes, which the editor does not expect.
			.replace( /<!--(?! \/?wp:)[\s\S]*?-->/g, '' ),
		status: 'publish',
	} );
	const seen = {};
	for ( const direction of [ 'ltr', 'rtl' ] ) {
		await admin.visitAdminPage(
			'post.php',
			`post=${ id }&action=edit${
				direction === 'rtl' ? '&awt_test_rtl=1' : ''
			}`
		);
		await editor.setPreferences( 'core/edit-post', {
			welcomeGuide: false,
			fullscreenMode: false,
		} );
		const canvas = editor.canvas.locator( 'body' );
		await expect( canvas ).toHaveCSS( 'direction', direction );
		await editor.canvas
			.locator( '[data-type="awt/tabs"]' )
			.last()
			.getByText( 'A longer tab 14' )
			.waitFor( { state: 'attached' } );
		await canvas.evaluate( ( body, css ) => {
			const style = document.createElement( 'style' );
			style.textContent = css;
			document.head.append( style );
		}, SAME_TEXT );
		await canvas.evaluate( () => document.fonts.ready );
		seen[ direction ] = await canvas.evaluate( measure );
	}
	expect( seen.ltr.length ).toBeGreaterThan( 200 );
	expect( differences( seen.ltr, seen.rtl ) ).toEqual( [] );
} );

test( 'a phone number in a clickable Tile reads the same in the editor', async ( {
	admin,
	editor,
	requestUtils,
} ) => {
	const { id } = await requestUtils.createPage( {
		title: 'gate: right to left, phone number in the editor',
		content: `
<!-- wp:awt/tile {"variant":"clickable","href":"tel:+4670123"} -->
<!-- wp:heading --><h2 class="wp-block-heading">+46 70 123</h2><!-- /wp:heading -->
<!-- /wp:awt/tile -->
`,
		status: 'publish',
	} );
	await admin.visitAdminPage(
		'post.php',
		`post=${ id }&action=edit&awt_test_rtl=1`
	);
	const heading = editor.canvas.locator( '.wp-block-awt-tile h2' );
	await heading.waitFor();
	const [ plus, last, start ] = await heading.evaluate( ( el ) => {
		const text = el.ownerDocument
			.createTreeWalker( el, window.NodeFilter.SHOW_TEXT )
			.nextNode();
		const at = ( i ) => {
			const range = el.ownerDocument.createRange();
			range.setStart( text, i );
			range.setEnd( text, i + 1 );
			return range.getBoundingClientRect();
		};
		const end = at( text.length - 1 );
		return [
			at( 0 ).left,
			end.left,
			el.getBoundingClientRect().right - end.right,
		];
	} );
	expect( plus ).toBeLessThan( last );
	// And it still starts on the right.
	expect( start ).toBeLessThan( 2 );
} );
