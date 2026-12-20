/**
 * The order a Data table column sorts in.
 *
 * The cases are the ones real tables hold: numbers inside text ("Top
 * 1,000"), thousands separators, percentages with a range after them, dates
 * written out, numbers in other languages' formats, and plain names.
 */

const { sortOrder } = require( './sort-order' );

const sorted = ( texts, direction = 'asc', lang = 'en-US' ) =>
	sortOrder( texts, direction, lang ).map( ( i ) => texts[ i ] );

describe( 'numbers inside text', () => {
	test( 'sort by the number, not the digits', () => {
		expect( sorted( [ 'Top 10,000', 'Top 1,000', 'Top 5,000' ] ) ).toEqual(
			[ 'Top 1,000', 'Top 5,000', 'Top 10,000' ]
		);
	} );

	test( 'read thousands separators', () => {
		expect( sorted( [ '12,500', '1,000', '500' ] ) ).toEqual( [
			'500',
			'1,000',
			'12,500',
		] );
	} );

	test( 'use the first number in the cell', () => {
		expect( sorted( [ '10%', '2.0% (1.7% to 2.3%)', '0.5%' ] ) ).toEqual( [
			'0.5%',
			'2.0% (1.7% to 2.3%)',
			'10%',
		] );
	} );

	test( 'read currency and negatives', () => {
		expect( sorted( [ '$1,200.50', '-$3', '(-40)', '$15' ] ) ).toEqual( [
			'(-40)',
			'-$3',
			'$15',
			'$1,200.50',
		] );
	} );

	test( 'a dash inside a word is not a minus', () => {
		expect( sorted( [ 'COVID-19', 'COVID-2' ] ) ).toEqual( [
			'COVID-2',
			'COVID-19',
		] );
	} );

	test( 'descending reverses the order', () => {
		expect(
			sorted( [ 'Top 1,000', 'Top 10,000', 'Top 5,000' ], 'desc' )
		).toEqual( [ 'Top 10,000', 'Top 5,000', 'Top 1,000' ] );
	} );

	test( 'follow the page language', () => {
		expect(
			sorted( [ '1.000,5', '20,25', '300' ], 'asc', 'de-DE' )
		).toEqual( [ '20,25', '300', '1.000,5' ] );
		expect(
			sorted( [ '1\u202f000,5', '20,25', '300' ], 'asc', 'fr-FR' )
		).toEqual( [ '20,25', '300', '1\u202f000,5' ] );
		expect( sorted( [ '1 000', '20', '300' ], 'asc', 'sv-SE' ) ).toEqual( [
			'20',
			'300',
			'1 000',
		] );
	} );
} );

describe( 'dates', () => {
	test( 'written out, by year, month and day', () => {
		expect(
			sorted( [
				'December 19, 2026',
				'January 5, 2027',
				'March 3, 2026',
				'December 2, 2026',
			] )
		).toEqual( [
			'March 3, 2026',
			'December 2, 2026',
			'December 19, 2026',
			'January 5, 2027',
		] );
	} );

	test( 'short month names and day first', () => {
		expect(
			sorted( [ '19 Dec 2026', '5 Jan 2027', '3 Sept 2026' ] )
		).toEqual( [ '3 Sept 2026', '19 Dec 2026', '5 Jan 2027' ] );
	} );

	test( 'in the page language', () => {
		expect(
			sorted(
				[
					'19. joulukuuta 2026',
					'5. tammikuuta 2027',
					'3. maaliskuuta 2026',
				],
				'asc',
				'fi-FI'
			)
		).toEqual( [
			'3. maaliskuuta 2026',
			'19. joulukuuta 2026',
			'5. tammikuuta 2027',
		] );
	} );

	test( 'numeric, in the page language order', () => {
		expect( sorted( [ '12/19/2026', '1/5/2027', '3/30/2026' ] ) ).toEqual( [
			'3/30/2026',
			'12/19/2026',
			'1/5/2027',
		] );
		expect(
			sorted( [ '19.12.2026', '5.1.2027', '30.3.2026' ], 'asc', 'de-DE' )
		).toEqual( [ '30.3.2026', '19.12.2026', '5.1.2027' ] );
	} );

	test( 'year first, with times', () => {
		expect(
			sorted( [
				'2026-12-19 14:30',
				'2026-12-19 9:05',
				'2027-01-05',
				'2026-03-30',
			] )
		).toEqual( [
			'2026-03-30',
			'2026-12-19 9:05',
			'2026-12-19 14:30',
			'2027-01-05',
		] );
	} );

	test( 'a version number is not a date', () => {
		expect(
			sorted( [ '1.10.0', '1.2.3', '1.9.1' ], 'asc', 'de-DE' )
		).toEqual( [ '1.2.3', '1.9.1', '1.10.0' ] );
	} );
} );

describe( 'text', () => {
	test( 'alphabetical, ignoring case', () => {
		expect( sorted( [ 'Selma', 'accessiBe', 'UserWay' ] ) ).toEqual( [
			'accessiBe',
			'Selma',
			'UserWay',
		] );
	} );

	test( 'numbers inside names compare as numbers', () => {
		expect(
			sorted( [ 'Chapter 10', 'Chapter 2', 'Appendix', 'Chapter 1' ] )
		).toEqual( [ 'Appendix', 'Chapter 1', 'Chapter 2', 'Chapter 10' ] );
	} );

	test( 'a column with one non-number sorts as text', () => {
		expect( sorted( [ '1,000', 'Unranked', '500' ] ) ).toEqual( [
			'500',
			'1,000',
			'Unranked',
		] );
	} );
} );

describe( 'empty cells', () => {
	test( 'go last in both directions', () => {
		expect( sorted( [ '', '5', '\u2014', '10' ] ) ).toEqual( [
			'5',
			'10',
			'',
			'\u2014',
		] );
		expect( sorted( [ '', '5', '\u2014', '10' ], 'desc' ) ).toEqual( [
			'10',
			'5',
			'',
			'\u2014',
		] );
	} );
} );

test( 'ties keep their current order', () => {
	const order = sortOrder( [ 'b', 'a', 'b', 'a' ], 'asc', 'en-US' );
	expect( order ).toEqual( [ 1, 3, 0, 2 ] );
} );

test( 'an unknown or missing language falls back', () => {
	expect( sorted( [ '1,000', '500' ], 'asc', 'not a language' ) ).toEqual( [
		'500',
		'1,000',
	] );
	expect( sorted( [ '1,000', '500' ], 'asc', undefined ) ).toEqual( [
		'500',
		'1,000',
	] );
} );
