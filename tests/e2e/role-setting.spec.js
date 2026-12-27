/**
 * The Accessibility panel's Role setting does what it says, or is not there.
 *
 * The page never replaces a role a block prints itself, so on a Notification,
 * a Tab, a Modal and a few more the setting did nothing (2026-12-27). A
 * Notification now takes the choice; the others work through their role, so
 * the setting is left out. This picks a role on every block that offers one
 * and looks for it on the page.
 */

const { test, expect } = require( './fixtures' );

const P = '<!-- wp:paragraph --><p>Text.</p><!-- /wp:paragraph -->';

// [ what it is, block, attributes, inner markup ]
const OFFERS_A_ROLE = [
	[ 'accordion', 'accordion', {}, '' ],
	[ 'button', 'button', { text: 'Go' }, null ],
	[ 'checkbox', 'checkbox', { label: 'Yes', name: 'yes' }, null ],
	[ 'icon-only toggle', 'color-scheme-toggle', {}, null ],
	[ 'link', 'link', { text: 'More', href: '/more' }, null ],
	[ 'list', 'list', {}, '<!-- wp:awt/list-item {"content":"One"} /-->' ],
	[ 'notification', 'notification', { title: 'Saved' }, null ],
	[ 'section', 'section', {}, P ],
	[ 'stat', 'stat', { value: '98%', heading: 'Uptime' }, null ],
	[ 'table without a caption', 'data-table', { caption: '' }, null ],
	[ 'tag', 'tag', { text: 'Beta' }, null ],
	[ 'text input', 'text-input', { label: 'Name', name: 'name' }, null ],
	[ 'tile', 'tile', {}, P ],
	[
		'tile in a group',
		'tile',
		{ variant: 'selectable', groupName: 'plan' },
		P,
	],
];
const OWN_ROLE = [
	[ 'segmented toggle', 'color-scheme-toggle', { kind: 'segmented' }, null ],
	[ 'table with a caption', 'data-table', { caption: 'Services' }, null ],
	[ 'tile to tick', 'tile', { variant: 'selectable' }, P ],
	[ 'modal', 'modal', { heading: 'Order' }, P ],
	[
		'tabs',
		'tabs',
		{},
		`<!-- wp:awt/tab {"label":"One"} /--><!-- wp:awt/tab-panel -->${ P }<!-- /wp:awt/tab-panel -->`,
	],
];

const markup = ( [ , name, attributes, inner ], className ) => {
	const attrs = JSON.stringify( { ...attributes, className } );
	return inner === null
		? `<!-- wp:awt/${ name } ${ attrs } /-->`
		: `<!-- wp:awt/${ name } ${ attrs } -->${ inner }<!-- /wp:awt/${ name } -->`;
};

test( 'every role the panel offers reaches the page', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const { id } = await requestUtils.createPage( {
		title: 'gate: the Role setting',
		content: [
			...OFFERS_A_ROLE.map( ( block, i ) =>
				markup( block, `gate-${ i }` )
			),
			...OWN_ROLE.map( ( block, i ) => markup( block, `own-${ i }` ) ),
		].join( '\n' ),
		status: 'publish',
	} );
	await admin.editPost( id );
	await editor.canvas.getByText( 'Uptime' ).waitFor();
	await editor.openDocumentSettingsSidebar();

	const select = ( find ) =>
		page.evaluate( ( wanted ) => {
			const { select: read, dispatch } = window.wp.data;
			const store = read( 'core/block-editor' );
			const found = store
				.getClientIdsWithDescendants()
				.find( ( clientId ) =>
					wanted.className
						? store.getBlockAttributes( clientId )?.className ===
						  wanted.className
						: store.getBlockName( clientId ) === wanted.name
				);
			dispatch( 'core/block-editor' ).selectBlock( found );
			return found;
		}, find );
	const role = page.getByRole( 'combobox', { name: 'Role', exact: true } );
	const language = page.getByRole( 'combobox', { name: 'Language (lang)' } );
	const openPanel = async () => {
		// Not the accessibility checker's button in the top bar.
		const panel = page.locator( '.components-panel__body-toggle', {
			hasText: /^Accessibility$/,
		} );
		await panel.waitFor();
		if ( ( await panel.getAttribute( 'aria-expanded' ) ) === 'false' ) {
			await panel.click();
		}
		// Every block has this one, so the panel is drawn.
		await language.waitFor();
	};

	const picked = [];
	for ( const [ i, [ what ] ] of OFFERS_A_ROLE.entries() ) {
		await select( { className: `gate-${ i }` } );
		await openPanel();
		await expect( role, what ).toBeVisible();
		const values = await role
			.locator( 'option' )
			.evaluateAll( ( options ) =>
				options.map( ( { value } ) => value ).filter( Boolean )
			);
		// The Notification's last, which it never has by itself.
		const value =
			what === 'notification' ? values[ values.length - 1 ] : values[ 0 ];
		await role.selectOption( value );
		picked.push( value );
	}

	const own = [
		...OWN_ROLE.slice( 0, 4 ).map( ( [ what ], i ) => [
			what,
			{ className: `own-${ i }` },
		] ),
		[ 'tab', { name: 'awt/tab' } ],
		[ 'tab panel', { name: 'awt/tab-panel' } ],
	];
	for ( const [ what, find ] of own ) {
		await select( find );
		await openPanel();
		await expect( role, what ).toBeHidden();
	}

	await page.evaluate( () =>
		window.wp.data.dispatch( 'core/editor' ).savePost()
	);
	await page.goto( `/?page_id=${ id }` );
	for ( const [ i, [ what ] ] of OFFERS_A_ROLE.entries() ) {
		const block = page.locator( `.gate-${ i }` ).first();
		expect(
			await block.evaluate(
				( el, value ) =>
					el.getAttribute( 'role' ) === value ||
					!! el.querySelector( `[role="${ value }"]` ),
				picked[ i ]
			),
			`${ what }: ${ picked[ i ] }`
		).toBe( true );
	}
} );
