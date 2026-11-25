export type SaleProduct = { price: number; step: number; unit: string };

export const money = (value: number) => `${value.toLocaleString("ru-RU")} ₽`;
export const isWeightedProduct = (product: SaleProduct) =>
  product.step > 1 && product.unit.includes("г");
export const quantityUnits = (product: SaleProduct, quantity: number) =>
  isWeightedProduct(product) ? quantity / product.step : quantity;
export const lineItemTotal = (product: SaleProduct, quantity: number, addonsTotal = 0) =>
  Math.round((product.price + addonsTotal) * quantityUnits(product, quantity));
export const formatQuantity = (product: SaleProduct, quantity: number) =>
  isWeightedProduct(product) ? `${quantity} г` : `${quantity} шт`;
// Display rates use the same gram step as the cart. Fixed portions are sold by count.
export const pricePer100g = (product: SaleProduct) => product.price * 100 / product.step;
export const unitPriceLabel = (product: SaleProduct) =>
  isWeightedProduct(product) ? `${money(pricePer100g(product))} / 100 г` : money(product.price);
