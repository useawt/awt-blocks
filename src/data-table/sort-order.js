/**
 * AWT Data table: the order of one column's rows, from its cells' text.
 *
 * The column is read as a whole, so every cell in it is compared the same
 * way:
 *
 *   - Dates, when every filled cell holds one: a month name with a year
 *     ("December 19, 2026", "19. joulukuuta 2026", "Dec 2026"), a year-first
 *     date (2026-12-19), or the page language's own numeric order (12/19/2026
 *     in English, 19.12.2026 in German). Month names come from the page
 *     language, plus English.
 *   - Numbers, when every filled cell holds one: the first number in the
 *     cell, so "Top 1,000", "1,000" and "2.0% (1.7% to 2.3%)" sort as 1000,
 *     1000 and 2. Thousands and decimal separators follow the page language
 *     (1,000.5 in English, 1.000,5 in German, 1 000,5 in French).
 *   - Otherwise text, alphabetically, with the numbers inside it compared as
 *     numbers: "Chapter 2" before "Chapter 10", "500 visits" before
 *     "1,000 visits".
 *
 * Rows that tie keep their current order, after the text decides what it
 * can. Cells with no letter or digit (empty, or a dash standing for "none")
 * go last in both directions.
 *
 * It used to compare two cells at a time: parseFloat on both, text when
 * either was not a number. That sorted "Top 10,000" before "Top 5,000",
 * read "1,000" as 1, and could mix both rules in one column, which is no
 * consistent order at all (2026-12-20).
 */

const FILLED = /[\p{L}\p{N}]/u;
// Times are dropped before a date is read, so "19 December 2026, 14:30"
// still has one year and one day. The time then orders a tie as text.
const TIME = /\b\d{1,2}:\d{2}(?::\d{2})?\b/g;
const WORD_BREAK = /[^\p{L}]+/u;
const NUMERIC_DATE =
	/^\D*?(\d{1,4})\s*([./-])\s*(\d{1,2})\s*\2\s*(\d{1,4})\.?\D*$/;

const setups = new Map();

function escape( text ) {
	return text.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' );
}

function localeOf( lang ) {
	try {
		return Intl.getCanonicalLocales( lang || [] )[ 0 ];
	} catch {
		return undefined;
	}
}

/**
 * The month names a reader of this language writes in a date, both the
 * long and short forms and the forms a date uses where they differ from
 * the month alone (Finnish "joulukuuta", Russian "декабря").
 *
 * @param {string|undefined} locale
 * @param {Map}              names  Filled in: lower-case name → month 0–11.
 */
function addMonths( locale, names ) {
	const styles = [ 'long', 'short' ];
	for ( let month = 0; month < 12; month++ ) {
		const date = new Date( Date.UTC( 2026, month, 15 ) );
		for ( const style of styles ) {
			const alone = new Intl.DateTimeFormat( locale, {
				month: style,
				timeZone: 'UTC',
			} ).format( date );
			const inDate = new Intl.DateTimeFormat( locale, {
				day: 'numeric',
				month: style,
				timeZone: 'UTC',
			} )
				.formatToParts( date )
				.find( ( part ) => part.type === 'month' )?.value;
			for ( const name of [ alone, inDate ] ) {
				const word = ( name || '' )
					.toLocaleLowerCase( locale )
					.replace( /\.$/, '' );
				if ( word && ! /\d/.test( word ) && ! names.has( word ) ) {
					names.set( word, month );
				}
			}
		}
	}
}

function setupFor( lang ) {
	const locale = localeOf( lang );
	const id = locale || '';
	if ( setups.has( id ) ) {
		return setups.get( id );
	}

	const parts = new Intl.NumberFormat( locale ).formatToParts( 12345.6 );
	const group = parts.find( ( p ) => p.type === 'group' )?.value || ',';
	const decimal = parts.find( ( p ) => p.type === 'decimal' )?.value || '.';
	let groupClass = escape( group );
	if ( /\s/.test( group ) ) {
		groupClass = '\\s';
	} else if ( group === "'" || group === '\u2019' ) {
		groupClass = "['\u2019]";
	}
	const point = escape( decimal );

	const months = new Map();
	addMonths( locale, months );
	addMonths( 'en-US', months );
	addMonths( 'en-GB', months );

	const setup = {
		locale,
		decimal,
		number: new RegExp(
			`(?:\\d{1,3}(?:${ groupClass }\\d{3})+|\\d+)(?:${ point }\\d+)?|${ point }\\d+`
		),
		groupIn: new RegExp( groupClass, 'g' ),
		// A separator between digits, followed by exactly three digits.
		groupBetween: new RegExp(
			`(\\d)${ groupClass }(?=\\d{3}(?!\\d))`,
			'g'
		),
		dateOrder: new Intl.DateTimeFormat( locale, {
			year: 'numeric',
			month: 'numeric',
			day: 'numeric',
			timeZone: 'UTC',
		} )
			.formatToParts( new Date( Date.UTC( 2026, 11, 19 ) ) )
			.map( ( p ) => p.type )
			.filter( ( t ) => t === 'day' || t === 'month' || t === 'year' ),
		months,
		collator: new Intl.Collator( locale, { numeric: true } ),
	};
	setups.set( id, setup );
	return setup;
}

/**
 * @param {number} year
 * @param {number} month 0–11.
 * @param {number} day
 * @return {number|null} A timestamp, or null for a day that does not exist.
 */
function dateValue( year, month, day ) {
	if ( month < 0 || month > 11 || day < 1 || day > 31 ) {
		return null;
	}
	const time = Date.UTC( year, month, day );
	return new Date( time ).getUTCDate() === day ? time : null;
}

function numericDate( text, setup ) {
	const match = NUMERIC_DATE.exec( text );
	if ( ! match ) {
		return null;
	}
	const values = [ match[ 1 ], match[ 3 ], match[ 4 ] ];
	if ( values[ 0 ].length === 4 ) {
		return dateValue( +values[ 0 ], values[ 1 ] - 1, +values[ 2 ] );
	}
	const at = {};
	setup.dateOrder.forEach( ( type, i ) => ( at[ type ] = values[ i ] ) );
	if ( ! at.year || at.year.length !== 4 ) {
		return null;
	}
	return dateValue( +at.year, at.month - 1, +at.day );
}

function monthNameDate( text, setup ) {
	const month = text
		.toLocaleLowerCase( setup.locale )
		.split( WORD_BREAK )
		.map( ( word ) => setup.months.get( word ) )
		.find( ( found ) => found !== undefined );
	if ( month === undefined ) {
		return null;
	}
	const runs = text.match( /\d+/g ) || [];
	const years = runs.filter( ( run ) => run.length === 4 );
	const days = runs.filter( ( run ) => run.length <= 2 );
	if (
		years.length !== 1 ||
		days.length > 1 ||
		years.length + days.length !== runs.length
	) {
		return null;
	}
	return dateValue( +years[ 0 ], month, days.length ? +days[ 0 ] : 1 );
}

function dateIn( text, setup ) {
	const withoutTime = text.replace( TIME, ' ' );
	return (
		numericDate( withoutTime, setup ) ?? monthNameDate( withoutTime, setup )
	);
}

function numberIn( text, setup ) {
	const match = setup.number.exec( text );
	if ( ! match ) {
		return null;
	}
	const value = parseFloat(
		match[ 0 ].replace( setup.groupIn, '' ).replace( setup.decimal, '.' )
	);
	// A minus sign counts at the start of the cell or after a space or "(",
	// before a currency sign or not ("-$3"), but not as the dash in
	// "COVID-19" or "2020-2021".
	const before = text.slice( 0, match.index );
	return /(?:^|[\s(])[-\u2212]\p{Sc}?$/u.test( before ) ? -value : value;
}

/**
 * The order to put a column's rows in.
 *
 * @param {string[]}         texts     Each row's cell text, in current order.
 * @param {string}           direction 'asc' or 'desc'.
 * @param {string|undefined} lang      The table's language, e.g. "en-US".
 * @return {number[]} Indexes into `texts`, in sorted order.
 */
export function sortOrder( texts, direction, lang ) {
	const setup = setupFor( lang );
	const cells = texts.map( ( text, index ) => ( {
		index,
		raw: text,
		text: text.replace( setup.groupBetween, '$1' ),
		filled: FILLED.test( text ),
		key: null,
	} ) );
	const filled = cells.filter( ( cell ) => cell.filled );

	for ( const read of [ dateIn, numberIn ] ) {
		const keys = filled.map( ( cell ) => read( cell.raw, setup ) );
		if ( filled.length && keys.every( ( key ) => key !== null ) ) {
			filled.forEach( ( cell, i ) => ( cell.key = keys[ i ] ) );
			break;
		}
	}

	const sign = direction === 'desc' ? -1 : 1;
	return cells
		.sort( ( a, b ) => {
			if ( a.filled !== b.filled ) {
				return a.filled ? -1 : 1;
			}
			if ( ! a.filled ) {
				return 0;
			}
			const byKey = a.key === null ? 0 : a.key - b.key;
			return sign * ( byKey || setup.collator.compare( a.text, b.text ) );
		} )
		.map( ( cell ) => cell.index );
}
