/**
 * The Accessibility panel's Role setting does what it says, or is not there.
 *
 * On a Notification, a Tab, a Modal and a few more it did nothing, and on
 * others it offered roles their element cannot have: a Modal opener with the
 * role "region" is no longer announced as a button (2026-12-27).
 *
 * The first test reads the choices from the panel, block by block, and puts
 * each of them on a page: all must arrive there, and axe must find nothing
 * wrong with them. The second holds the filter another design system uses.
 */

const AxeBuilder = require( '@axe-core/playwright' ).default;
const { test, expect } = require( './fixtures' );

const P = '<!-- wp:paragraph --><p>Text.</p><!-- /wp:paragraph -->';
const LI = '<!-- wp:awt/list-item {"content":"One"} /-->';
const ITEM = `<!-- wp:awt/accordion-item {"title":"One"} -->${ P }<!-- /wp:awt/accordion-item -->`;
const RADIO =
	'<!-- wp:awt/radio-button {"label":"Monthly","value":"monthly"} /-->';
const RADIO_TILE = `<!-- wp:awt/tile {"variant":"selectable","groupName":"plan"} -->${ P }<!-- /wp:awt/tile -->`;

// [ what it is, block, attributes, inner markup or null ]
const OFFERS = [
	[ 'accordion', 'accordion', {}, ITEM ],
	[ 'button', 'button', { text: 'Go' }, null ],
	[ 'button with an address', 'button', { text: 'Go', href: '/go' }, null ],
	[ 'checkbox', 'checkbox', { label: 'Yes', name: 'yes' }, null ],
	[ 'code snippet', 'code-snippet', { code: 'npm test' }, null ],
	[ 'FAQ question', 'faq-item', { question: 'Why?' }, P ],
	[ 'feature grid', 'feature-grid', {}, P ],
	[ 'form', 'form', {}, P ],
	[ 'hero', 'hero', { version: 2 }, P ],
	[ 'inline set', 'inline-set', {}, P ],
	[ 'link', 'link', { text: 'More', href: '/more' }, null ],
	[ 'list', 'list', {}, LI ],
	[ 'numbered list', 'list', { type: 'ordered' }, LI ],
	[ 'notification', 'notification', { title: 'Saved' }, null ],
	[ 'radio group', 'radio-button-group', { legend: 'Billing' }, RADIO ],
	[ 'section', 'section', {}, P ],
	[ 'section as a div', 'section', { tagName: 'div' }, P ],
	[ 'article', 'section', { tagName: 'article' }, P ],
	[ 'aside', 'section', { tagName: 'aside' }, P ],
	[ 'stat', 'stat', { value: '98%', heading: 'Uptime' }, null ],
	[ 'table without a caption', 'data-table', { caption: '' }, null ],
	[ 'tag', 'tag', { text: 'Beta' }, null ],
	[ 'text input', 'text-input', { label: 'Name', name: 'name' }, null ],
	[ 'tile', 'tile', {}, P ],
	[ 'tile that opens', 'tile', { variant: 'expandable', summary: 'S' }, P ],
	[ 'tile group', 'tile-group', { legend: 'Plan' }, RADIO_TILE ],
];
const LEFT_OUT = [
	[ 'accordion item', 'accordion', {}, ITEM, 'accordion-item' ],
	[ 'breadcrumb', 'breadcrumb', {}, '' ],
	[ 'color scheme toggle', 'color-scheme-toggle', {}, null ],
	[
		'FAQ question in an accordion',
		'accordion',
		{},
		`<!-- wp:awt/faq-item {"question":"Why?"} -->${ P }<!-- /wp:awt/faq-item -->`,
		'faq-item',
	],
	[
		'disabled link',
		'link',
		{ text: 'A', href: '/a', disabled: true },
		null,
	],
	[ 'list item', 'list', {}, LI, 'list-item' ],
	[ 'modal', 'modal', { heading: 'Order' }, P ],
	[ 'modal opener', 'modal-opener', { text: 'Open', modalId: 'x' }, null ],
	[ 'pagination', 'pagination', { totalPages: 3 }, null ],
	[ 'table with a caption', 'data-table', { caption: 'Services' }, null ],
	[ 'tag with an address', 'tag', { text: 'News', href: '/news' }, null ],
	[ 'tile that is a link', 'tile', { variant: 'clickable', href: '/a' }, P ],
	[ 'tile to tick', 'tile', { variant: 'selectable' }, P ],
	[
		'testimonial',
		'testimonial',
		{ quote: 'Good.', authorName: 'Ada' },
		null,
	],
	[
		'tile in a radio group',
		'tile-group',
		{ legend: 'Size' },
		RADIO_TILE,
		'tile',
	],
	[
		'tab',
		'tabs',
		{},
		`<!-- wp:awt/tab {"label":"One"} /--><!-- wp:awt/tab-panel -->${ P }<!-- /wp:awt/tab-panel -->`,
		'tab',
	],
];

const markup = ( [ , name, attributes, inner ], extra ) => {
	const attrs = JSON.stringify( { ...attributes, ...extra } );
	return inner === null
		? `<!-- wp:awt/${ name } ${ attrs } /-->`
		: `<!-- wp:awt/${ name } ${ attrs } -->${ inner }<!-- /wp:awt/${ name } -->`;
};

// The Role control of the nth block of the page, or of a block in it.
const roleOf = async ( page, index, inside ) => {
	await page.evaluate(
		( [ i, name ] ) => {
			const { select, dispatch } = window.wp.data;
			const store = select( 'core/block-editor' );
			const block = store.getBlocks()[ i ];
			const target = name
				? store
						.getClientIdsOfDescendants( [ block.clientId ] )
						.find(
							( id ) =>
								store.getBlockName( id ) === `awt/${ name }`
						)
				: block.clientId;
			dispatch( 'core/block-editor' ).selectBlock( target );
		},
		[ index, inside ]
	);
	// Not the accessibility checker's button in the top bar.
	const panel = page.locator( '.components-panel__body-toggle', {
		hasText: /^Accessibility$/,
	} );
	await panel.waitFor();
	if ( ( await panel.getAttribute( 'aria-expanded' ) ) === 'false' ) {
		await panel.click();
	}
	// Every block has this one, so the panel is drawn.
	await page.getByRole( 'combobox', { name: 'Language (lang)' } ).waitFor();
	return page.getByRole( 'combobox', { name: 'Role', exact: true } );
};

test( 'every role the panel offers suits its block and reaches the page', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const blocks = [ ...OFFERS, ...LEFT_OUT ];
	const { id } = await requestUtils.createPage( {
		title: 'gate: the Role setting',
		content: blocks.map( ( block ) => markup( block ) ).join( '\n' ),
		status: 'publish',
	} );
	await admin.editPost( id );
	await editor.canvas.getByText( 'Uptime' ).waitFor();
	await editor.openDocumentSettingsSidebar();

	const choices = [];
	for ( const [ i, block ] of OFFERS.entries() ) {
		const role = await roleOf( page, i );
		await expect( role, block[ 0 ] ).toBeVisible();
		const values = await role
			.locator( 'option' )
			.evaluateAll( ( options ) =>
				options.map( ( { value } ) => value ).filter( Boolean )
			);
		expect( values, block[ 0 ] ).not.toEqual( [] );
		choices.push( ...values.map( ( value ) => [ block, value ] ) );
	}
	for ( const [ i, [ what, , , , inside ] ] of LEFT_OUT.entries() ) {
		await expect(
			await roleOf( page, OFFERS.length + i, inside ),
			what
		).toBeHidden();
	}

	const chosen = await requestUtils.createPage( {
		title: 'gate: every role on every block',
		content: choices
			.map( ( [ block, awtRole ], i ) =>
				markup( block, { awtRole, className: `gate-${ i }` } )
			)
			.join( '\n' ),
		status: 'publish',
	} );
	await page.goto( `/?page_id=${ chosen.id }` );
	const missing = await page.evaluate(
		( all ) =>
			all.filter(
				( [ , role ], i ) =>
					! document.querySelector(
						`.gate-${ i }[role="${ role }"], [role="${ role }"]:has( > .gate-${ i } )`
					)
			),
		choices.map( ( [ [ what ], role ] ) => [ what, role ] )
	);
	expect( missing ).toEqual( [] );

	const { violations } = await new AxeBuilder( { page } )
		.include( 'main' )
		.withRules( [
			'aria-allowed-role',
			'aria-required-children',
			'aria-required-parent',
			'list',
			'listitem',
		] )
		.analyze();
	expect(
		violations.flatMap( ( { id: rule, nodes } ) =>
			nodes.map( ( { html } ) => `${ rule }: ${ html.slice( 0, 140 ) }` )
		)
	).toEqual( [] );
} );

test( 'a saved role that does not suit can be cleared, and a design system can change the setting', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const { id } = await requestUtils.createPage( {
		title: 'gate: the Role setting, saved and filtered',
		content: [
			[ 'a', 'modal-opener', { text: 'Open', awtRole: 'region' }, null ],
			[ 'b', 'stat', { value: '98%', heading: 'Uptime' }, null ],
			[ 'c', 'tag', { text: 'Beta' }, null ],
		]
			.map( ( block ) => markup( block ) )
			.join( '\n' ),
		status: 'publish',
	} );
	await admin.editPost( id );
	await editor.canvas.getByText( 'Uptime' ).waitFor();
	await editor.openDocumentSettingsSidebar();

	// Clearing it keeps the field, and keyboard focus with it.
	const saved = await roleOf( page, 0 );
	await expect( saved ).toHaveValue( 'region' );
	await expect(
		page.getByText( 'This role does not suit this block.' )
	).toBeVisible();
	await saved.focus();
	await saved.selectOption( '' );
	await expect( saved ).toBeFocused();
	await expect(
		page.getByText( 'This role does not suit this block.' )
	).toBeHidden();

	await page.evaluate( () => {
		window.gateRole = [];
		window.wp.hooks.addFilter(
			'awt.roleSetting',
			'gate/role',
			( setting, { block, attributes, clientId } ) => {
				if ( block === 'awt/stat' ) {
					window.gateRole.push( attributes.heading, clientId );
					return {
						options: setting.options.slice( 0, 2 ),
						help: 'Help from the gate.',
					};
				}
				return block === 'awt/tag' ? null : setting;
			}
		);
	} );
	const stat = await roleOf( page, 1 );
	await expect( stat.locator( 'option' ) ).toHaveCount( 2 );
	await expect( page.getByText( 'Help from the gate.' ) ).toBeVisible();
	const [ heading, clientId ] = await page.evaluate( () =>
		window.gateRole.slice( -2 )
	);
	expect( heading ).toBe( 'Uptime' );
	expect( clientId ).toBe(
		await page.evaluate( () =>
			window.wp.data
				.select( 'core/block-editor' )
				.getSelectedBlockClientId()
		)
	);
	await expect( await roleOf( page, 2 ) ).toBeHidden();
} );
