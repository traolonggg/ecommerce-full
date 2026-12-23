import { OrderStatus } from '../../shared/types/enums';

/**
 * Order State Machine
 * 
 * Defines valid state transitions for orders.
 * Implements UC07.2 (User order state) and UC11.1 (Admin order state management).
 * 
 * @see ADR-003: Stock Restoration Strategy
 */

/**
 * Valid state transitions for orders
 * 
 * State flow:
 * - PENDING → CONFIRMED (after payment) → PROCESSING → SHIPPING → DELIVERED → COMPLETED
 * - Any non-terminal state → CANCELLED (stock restored)
 * - COMPLETED → REFUNDED (stock may or may not be restored, depends on policy)
 */
export const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
    [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
    [OrderStatus.CONFIRMED]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
    [OrderStatus.PROCESSING]: [OrderStatus.SHIPPING, OrderStatus.CANCELLED],
    [OrderStatus.SHIPPING]: [OrderStatus.DELIVERED, OrderStatus.CANCELLED],
    [OrderStatus.DELIVERED]: [OrderStatus.COMPLETED],
    [OrderStatus.COMPLETED]: [OrderStatus.REFUNDED],
    [OrderStatus.CANCELLED]: [], // Terminal state
    [OrderStatus.REFUNDED]: [], // Terminal state
};

/**
 * Check if a state transition is valid
 * 
 * @param from Current order status
 * @param to Target order status
 * @returns true if transition is allowed, false otherwise
 * 
 * @example
 * canTransition(OrderStatus.PENDING, OrderStatus.CONFIRMED); // true
 * canTransition(OrderStatus.PENDING, OrderStatus.DELIVERED); // false (must go through intermediate states)
 * canTransition(OrderStatus.CANCELLED, OrderStatus.PROCESSING); // false (terminal state)
 */
export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
    return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * Get all valid next states for a given order status
 * 
 * @param current Current order status
 * @returns Array of valid next states
 * 
 * @example
 * getValidNextStates(OrderStatus.PENDING); // [OrderStatus.CONFIRMED, OrderStatus.CANCELLED]
 * getValidNextStates(OrderStatus.CANCELLED); // [] (terminal state)
 */
export function getValidNextStates(current: OrderStatus): OrderStatus[] {
    return VALID_TRANSITIONS[current] || [];
}

/**
 * Check if a state is terminal (no further transitions allowed)
 * 
 * @param status Order status to check
 * @returns true if terminal, false otherwise
 */
export function isTerminalState(status: OrderStatus): boolean {
    return getValidNextStates(status).length === 0;
}

/**
 * States that require stock restoration when transitioned to
 */
export const STOCK_RESTORATION_STATES: OrderStatus[] = [
    OrderStatus.CANCELLED,
    OrderStatus.REFUNDED,
];

/**
 * Check if transitioning to a state requires stock restoration
 * 
 * @param toStatus Target order status
 * @returns true if stock should be restored
 */
export function requiresStockRestoration(toStatus: OrderStatus): boolean {
    return STOCK_RESTORATION_STATES.includes(toStatus);
}

/**
 * Get i18n error key for invalid transition
 * 
 * @param from Current status
 * @param to Target status
 * @returns i18n error key
 */
export function getTransitionErrorMessage(
    from: OrderStatus,
    to: OrderStatus,
): string {
    // Return i18n key for invalid state transition
    return 'errors.order.invalidStateTransition';
}

/**
 * Get i18n error key for cancellation failure
 * 
 * @param status Current order status
 * @returns i18n error key
 */
export function getCancellationErrorMessage(status: OrderStatus): string {
    // Return i18n key for cannot cancel status
    return 'errors.order.cannotCancelStatus';
}
