/**
 * Importing into a Data table keeps what was set on its columns.
 *
 * A yes/no column refreshed from a spreadsheet used to come back as plain
 * text, because the import's columns replaced the old ones whole.
 */

const { keepColumnSettings } = require( './columns' );

describe( 'keepColumnSettings', () => {
	const previous = [
		{ key: 'name', text: 'Name' },
		{ key: 'paid', text: 'Paid', cellType: 'boolean' },
		{ key: 'col3', text: 'Passed', cellType: 'boolean', width: 'narrow' },
	];

	it( 'keeps a column’s settings when the import has the same key', () => {
		expect(
			keepColumnSettings( previous, [
				{ key: 'name', text: 'Name' },
				{ key: 'paid', text: 'Paid?' },
			] )
		).toEqual( [
			{ key: 'name', text: 'Name' },
			{ key: 'paid', text: 'Paid?', cellType: 'boolean' },
		] );
	} );

	it( 'or the same heading, taking the import’s key', () => {
		expect(
			keepColumnSettings( previous, [
				{ key: 'passed', text: 'passed' },
			] )
		).toEqual( [
			{
				key: 'passed',
				text: 'passed',
				cellType: 'boolean',
				width: 'narrow',
			},
		] );
	} );

	it( 'gives each old column to one imported column, keys first', () => {
		expect(
			keepColumnSettings(
				[ { key: 'paid', text: 'Status', cellType: 'boolean' } ],
				[
					{ key: 'status', text: 'Status' },
					{ key: 'paid', text: 'Paid' },
				]
			)
		).toEqual( [
			{ key: 'status', text: 'Status' },
			{ key: 'paid', text: 'Paid', cellType: 'boolean' },
		] );
	} );

	it( 'leaves new columns as imported', () => {
		expect(
			keepColumnSettings( previous, [ { key: 'notes', text: 'Notes' } ] )
		).toEqual( [ { key: 'notes', text: 'Notes' } ] );
	} );
} );
