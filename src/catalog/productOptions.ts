import type { Bootstrap, ModifierSelection, Product } from "../App";

export function productDisplayImage(product: Product) {
  if (product.id === "garlic-sauce" && product.imageUrl === "/assets/sauce.svg") return "/assets/garlic-sauce-modern.svg";
  if (product.id === "tomato-sauce" && product.imageUrl === "/assets/sauce.svg") return "/assets/tomato-sauce-modern.svg";
  if (product.id === "flatbread" && product.imageUrl === "/assets/bread.svg") return "/assets/flatbread-modern.svg";
  return product.id === "chicken-fillet" && product.imageUrl === "/assets/shashlik-hero-optimized.jpg"
    ? "/assets/chicken-skewer-reference-v1.jpg"
    : product.imageUrl || "/assets/placeholder.svg";
}

export function supportsOnionChoice(product: Product) {
  return Boolean(product.freeOnionEnabled || ["shashlik", "shawarma", "doner", "fajitas"].includes(product.categoryId));
}

export const defaultModifierSelections = (product: Product, data: Bootstrap): ModifierSelection[] =>
  (product.modifierGroupIds || []).flatMap((groupId) => {
    const group = data.modifierGroups.find((item) => item.id === groupId && item.isActive);
    if (!group) return [];
    const defaults = group.options.filter((option) => option.isActive && option.defaultSelected).map((option) => option.id);
    return [{ groupId, optionIds: defaults }];
  });
export const modifierSelectionTotal = (selections: ModifierSelection[], data: Bootstrap) => selections.reduce((sum, selection) => {
  const group = data.modifierGroups.find((item) => item.id === selection.groupId);
  return sum + selection.optionIds.reduce((optionSum, id) => optionSum + (group?.options.find((option) => option.id === id)?.price || 0), 0);
}, 0);

export function availableAddons(product: Product, data: Bootstrap) {
  return data.addons.filter(addon => addon.isActive && product.addonIds?.includes(addon.id));
}

export function activeGroups(product: Product, data: Bootstrap) {
  return data.modifierGroups.filter(group => group.isActive && product.modifierGroupIds?.includes(group.id));
}
