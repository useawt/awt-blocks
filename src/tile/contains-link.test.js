import containsLink, { containsControl } from './contains-link';

// Rich text as WordPress keeps it since 6.5.
const rich = ( html ) => ( { toHTMLString: () => html } );
const paragraph = ( content ) => ( {
	name: 'core/paragraph',
	attributes: { content },
	innerBlocks: [],
} );
const block = ( name, attributes = {}, innerBlocks = [] ) => ( {
	name,
	attributes,
	innerBlocks,
} );

describe( 'containsLink', () => {
	test( 'finds a link in rich text, as an object or a string', () => {
		const html = 'A <a href="/y">link</a>.';
		expect( containsLink( [ paragraph( rich( html ) ) ] ) ).toBe( true );
		expect( containsLink( [ paragraph( html ) ] ) ).toBe( true );
	} );

	test( 'finds a link with no address, which is still an <a>', () => {
		expect( containsLink( [ paragraph( rich( '<a>x</a>' ) ) ] ) ).toBe(
			true
		);
		expect(
			containsLink( [ block( 'awt/link', { disabled: true } ) ] )
		).toBe( true );
		expect( containsLink( [ block( 'core/button', {} ) ] ) ).toBe( true );
	} );

	test( 'finds a block with an address, however deep', () => {
		expect(
			containsLink( [ block( 'awt/button', { href: '/y' } ) ] )
		).toBe( true );
		expect(
			containsLink( [ block( 'core/image', { href: '/y' } ) ] )
		).toBe( true );
		expect(
			containsLink( [ block( 'awt/pricing-tile', { ctaHref: '/y' } ) ] )
		).toBe( true );
		expect(
			containsLink( [
				block( 'awt/menu-button', {
					items: [ { label: 'One' }, { label: 'Two', link: '/y' } ],
				} ),
			] )
		).toBe( true );
		expect(
			containsLink( [
				block( 'core/group', {}, [
					block( 'awt/tag', { href: '/y' } ),
				] ),
			] )
		).toBe( true );
	} );

	test( 'leaves out what the page prints as no link', () => {
		expect(
			containsLink( [
				paragraph( rich( 'No <abbr>link</abbr>, just text.' ) ),
				block( 'awt/button', { href: '' } ),
				// Prose typed into the address field: the page drops it.
				block( 'awt/button', { href: 'see the page' } ),
				block( 'core/button', { tagName: 'button' } ),
				block( 'awt/menu-button', {
					items: [ { label: 'Off', link: '/y', disabled: true } ],
				} ),
				block( 'core/image', { url: 'https://example.com/a.png' } ),
				block( 'core/heading', { content: rich( 'Hi' ), level: 3 } ),
			] )
		).toBe( false );
		expect( containsLink( [] ) ).toBe( false );
		expect( containsLink( undefined ) ).toBe( false );
	} );
} );

describe( 'containsControl', () => {
	test( 'finds a link or a button, however deep', () => {
		expect(
			containsControl( [ paragraph( rich( '<a href="/y">x</a>' ) ) ] )
		).toBe( true );
		expect(
			containsControl( [ block( 'awt/button', { href: '' } ) ] )
		).toBe( true );
		expect(
			containsControl( [
				block( 'core/group', {}, [ block( 'awt/toggletip' ) ] ),
			] )
		).toBe( true );
	} );

	test( 'leaves out text, pictures and headings', () => {
		expect(
			containsControl( [
				paragraph( rich( 'Text' ) ),
				block( 'core/image', { url: '/a.png' } ),
				block( 'awt/tag', { text: 'New' } ),
			] )
		).toBe( false );
	} );
} );
