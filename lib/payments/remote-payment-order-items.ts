import type { CartItem } from '@/types/cart';
import type { Order, OrderLineItem } from '@/types/order';

/** Map persisted order lines (catalog-priced) to cart shape for Woo ?ro=1 POST. */
export function orderLineItemsToCartItems(
  items: OrderLineItem[],
  addedAt: string,
): CartItem[] {
  return items.map((item) => ({
    id: item.id,
    packageId: item.packageId,
    serviceId: item.serviceId,
    serviceSlug: item.serviceSlug,
    serviceName: item.serviceName,
    platformId: item.platformId,
    packageTitle: item.packageTitle,
    quantity: item.quantity,
    quantityLabel: item.quantityLabel,
    lineQuantity: item.lineQuantity,
    unitPrice: item.unitPrice,
    currency: item.currency,
    deliveryTime: item.deliveryTime ?? '',
    configuration: item.configuration,
    addedAt,
  }));
}

export function orderItemsForRemotePayment(order: Order): CartItem[] {
  return orderLineItemsToCartItems(order.items, order.createdAt);
}