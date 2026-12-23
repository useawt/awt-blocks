/**
 * AWT Data table — view-side sorting.
 *
 * Click any sortable column header to toggle sort direction on that column.
 * First click = ascending, second = descending, third = none (rows restored
 * to the original DOM order, cached on init).
 *
 * Accessibility:
 *
 *   - `aria-sort` on the <th> reflects the current state ("ascending" /
 *     "descending" / "none"). Screen readers announce this on focus.
 *
 *   - The sort button is named by its visible column label alone. It used
 *     to carry "Sort by Amount, currently ascending. Click to sort
 *     descending.", which repeated `aria-sort`, and a header's name is read
 *     before every cell in its column (outside accessibility review,
 *     2026-10-15).
 *
 *   - A visually-hidden live region (`.awt-data-table__sort-announce`)
 *     announces sort changes when they happen — aria-sort alone only tells
 *     SRs the state on FOCUS, not on activation. The live region fills that
 *     gap with a short message after every click.
 *
 *   - The button's active state is reflected with `cds--table-sort--active`
 *     and `cds--table-sort--descending` classes, which Carbon's CSS keys off
 *     to swap the unsorted icon (Carbon `arrows--vertical`) for the active
 *     sort-direction icon (Carbon `arrow--down`, rotated 180° for descending).
 *
 * The order itself (dates, numbers inside text, plain text) is worked out
 * in sort-order.js.
 *
 * Sort is client-side only; rows live in the DOM. Tables filled from a live
 * source (the `awt_data_table_data` filter) render the same rows and sort here
 * too.
 */

import { store, getContext, getElement } from '@wordpress/interactivity';
import { sortOrder } from './sort-order';

const original = new WeakMap();

function snapshot( tbody ) {
	if ( original.has( tbody ) ) {
		return;
	}
	original.set( tbody, Array.from( tbody.children ) );
}

function applySort( table, key, direction ) {
	const tbody = table.querySelector( 'tbody' );
	if ( ! tbody ) {
		return;
	}
	snapshot( tbody );
	if ( direction === 'none' ) {
		original.get( tbody ).forEach( ( row ) => tbody.appendChild( row ) );
		return;
	}
	const rows = Array.from( tbody.children );
	// Any cell of the row with that key: a design system can draw a row's
	// first cell as a row heading, <th scope="row">.
	const texts = rows.map(
		( row ) =>
			Array.from( row.cells )
				.find( ( cell ) => cell.dataset.key === key )
				?.textContent.trim() || ''
	);
	const lang = table.closest( '[lang]' )?.lang || undefined;
	sortOrder( texts, direction, lang ).forEach( ( i ) =>
		tbody.appendChild( rows[ i ] )
	);
}

/**
 * A column's sort button, found by structure rather than by class, since
 * the classes are the active design system's: the button in the <th> that
 * carries the column's label.
 *
 * @param {HTMLElement} th The column's header cell.
 * @return {HTMLElement|null} The button.
 */
function sortButton( th ) {
	return (
		th.querySelector( 'button[data-column-label]' ) ||
		th.querySelector( 'button' )
	);
}

/**
 * Update both DOM ARIA and CSS active-state classes after a sort change.
 *
 * - `aria-sort` on the <th> reflects current state (announced on focus).
 * - `cds--table-sort--active` + `cds--table-sort--descending` on the <button>
 *   drive Carbon's CSS that swaps the unsorted icon for the active icon and
 *   rotates the active icon 180° for descending. Only on a button with
 *   Carbon's `cds--table-sort`: another design system styles from
 *   `aria-sort`.
 * @param {HTMLElement} table     The table element.
 * @param {string}      activeKey Column key of the active sort.
 * @param {string}      direction 'ascending' or 'descending'.
 */
function setIndicators( table, activeKey, direction ) {
	table.querySelectorAll( 'thead th[data-key]' ).forEach( ( th ) => {
		const isActive = th.dataset.key === activeKey;
		const button = sortButton( th );
		const btn = button?.classList.contains( 'cds--table-sort' )
			? button
			: null;

		if ( isActive && direction !== 'none' ) {
			const ariaSort = direction === 'asc' ? 'ascending' : 'descending';
			th.setAttribute( 'aria-sort', ariaSort );
			if ( btn ) {
				btn.classList.add( 'cds--table-sort--active' );
				btn.classList.toggle(
					'cds--table-sort--descending',
					direction === 'desc'
				);
			}
		} else {
			th.setAttribute( 'aria-sort', 'none' );
			if ( btn ) {
				btn.classList.remove(
					'cds--table-sort--active',
					'cds--table-sort--descending'
				);
			}
		}
	} );
}

/**
 * The live region's message after a sort, from the translated messages
 * render.php puts in the store's state.
 *
 * @param {HTMLElement} table     The table element.
 * @param {string}      key       Column key of the active sort.
 * @param {string}      direction 'asc', 'desc' or 'none'.
 * @return {string} The message.
 */
function announcementFor( table, key, direction ) {
	const { state } = store( 'awt/data-table' );
	if ( ! key || direction === 'none' ) {
		return state.sortCleared;
	}
	const th = Array.from(
		table.querySelectorAll( 'thead th[data-key]' )
	).find( ( cell ) => cell.dataset.key === key );
	const columnLabel = ( th && sortButton( th )?.dataset.columnLabel ) || key;
	const message =
		direction === 'asc' ? state.sortedAscending : state.sortedDescending;
	// A translation may number the placeholder ("%1$s").
	return message.replace( /%(1\$)?s/, () => columnLabel );
}

store( 'awt/data-table', {
	callbacks: {
		init() {
			const root = getElement().ref;
			const table = root.querySelector( 'table' );
			if ( ! table ) {
				return;
			}
			const defaultKey = root.dataset.defaultSortKey || '';
			const defaultDir = root.dataset.defaultSortDirection || 'asc';
			if ( defaultKey ) {
				applySort( table, defaultKey, defaultDir );
				setIndicators( table, defaultKey, defaultDir );
				// Don't announce defaults — they aren't user-initiated.
			}
		},
	},
	actions: {
		sortColumn() {
			// getElement().ref returns the element carrying `data-wp-on--click`
			// — that's the sort <button>, NOT the <th>.
			// data-key + aria-sort live on the parent <th>; walk up.
			const btn = getElement().ref;
			const th = btn.closest( 'th' );
			if ( ! th ) {
				return;
			}
			const table = th.closest( 'table' );
			if ( ! table ) {
				return;
			}
			const key = th.dataset.key;
			const current = th.getAttribute( 'aria-sort' );
			// aria-sort cycle: ascending → descending → none → ascending.
			const next =
				{ ascending: 'descending', descending: 'none' }[ current ] ||
				'ascending';
			const direction =
				{ ascending: 'asc', descending: 'desc' }[ next ] || 'none';
			applySort( table, key, direction );
			setIndicators( table, key, direction );
			// Trigger the live-region announcement. Writing to this table's
			// context.sortAnnouncement re-renders its `data-wp-text` element,
			// which screen readers pick up via aria-live="polite".
			getContext().sortAnnouncement = announcementFor(
				table,
				key,
				direction
			);
		},
	},
} );
