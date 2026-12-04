import activeOrderStyles from "./components/active-order.module.css";
import {lazy,Suspense} from "react";
const Admin=lazy(()=>import("./Admin"));
import {loadLegacyStyles} from "./legacyStyles";
import {OrderReceived,QuietState} from "./components/OrderReceived";
import {EditorialHome,DeliveryEditorial,AboutEditorial,ContactsEditorial,OffersEditorial,FavoritesEditorial,CartEmpty} from "./components/Editorial";
import { Account } from "./account/Profile";
import type { CustomerOrder } from "./account/Profile";
import storefront from "./components/storefront.module.css";
import cartLine from "./cart/cart-line.module.css";
import { EditionLogo } from "./components/BrandLogo";
import { AdminPreorders, NewYearContent, OrderModeBar, OrderModeContext, PreorderPromo, SlotPicker, useOrderMode, dateLabel } from "./preorders/Preorders";
import type { Availability, PreorderSettings } from "./preorders/Preorders";
import { ProductCard as CatalogCard, ProductConfiguration, ProductDialog } from "./catalog/ProductOrder";
import { productDisplayImage, supportsOnionChoice } from "./catalog/productOptions";
import { ProductPhoto } from "./catalog/ProductPhoto";
import { CatalogStatus } from "./catalog/CatalogStatus";
import { Button as CatalogButton, CategoryTab, Switch } from "./design-system/Controls";
import { useSnowPreference, WinterSnow } from "./design-system/WinterSnow";
import catalog from "./catalog/catalog.module.css";
import editionTokens from "./design-system/tokens.module.css";
import { GrillHeader } from "./components/GrillHeader";
import { GrillHero } from "./components/GrillHero";
import { formatRussianPhone } from "./components/formatRussianPhone";
import {
  CSSProperties,
  createContext,
  FormEvent,
  ReactNode,
  useEffect,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useNavigationType,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Beef,
  Bike,
  Check,
  ChefHat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  CalendarDays,
  Flame,
  Gift,
  Grid2X2,
  Heart,
  House,
  Leaf,
  List,
  MapPin,
  Menu as MenuIcon,
  MessageCircle,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Snowflake,
  Send,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Store,
  Target,
  ThumbsUp,
  Trash2,
  Truck,
  UserRound,
  Users,
  UtensilsCrossed,
  WalletCards,
  X,
} from "lucide-react";
import { QuantityStepper as Quantity, PriceDisplay } from "./design-system/Commerce";
import { money, isWeightedProduct, quantityUnits, lineItemTotal, formatQuantity, pricePer100g, unitPriceLabel } from "./design-system/pricing";
import { useWinterMode } from "./design-system/useWinterMode";
import { apiFetch, apiUrl, fetchBootstrap } from "./api";
import { BrandLogo } from "./components/BrandLogo";
import { UrbanButton } from "./components/UrbanControls";

const HeaderCategories = createContext<Category[]>([]);
const WinterContext = createContext({ enabled: false, toggle: () => {} });

export function WinterToggle() {
  const { enabled, toggle } = useContext(WinterContext);
  return <button type="button" className={`winter-toggle${enabled ? " is-on" : ""}`} onClick={toggle} aria-pressed={enabled} aria-label={enabled ? "Выключить зимний режим" : "Включить зимний режим"} title={enabled ? "Выключить зимний режим" : "Включить зимний режим"}><Snowflake size={20} aria-hidden="true" /></button>;
}

export type Category = {
  id: string;
  name: string;
  minPrice: string;
  sortOrder: number;
  isActive?: boolean;
};
export type Addon = {
  id: string;
  name: string;
  price: number;
  isActive: boolean;
  group: string;
  description?: string;
  imageUrl?: string;
  isCustomerVisible?: boolean;
  sortOrder?: number;
};
type ModifierOption = { id: string; name: string; price: number; isActive: boolean; defaultSelected?: boolean; sortOrder?: number };
export type ModifierGroup = { id: string; name: string; selection: "single" | "multiple"; required: boolean; minSelections: number; maxSelections: number; options: ModifierOption[]; isActive: boolean; sortOrder?: number };
export type ModifierSelection = { groupId: string; optionIds: string[] };
export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  step: number;
  categoryId: string;
  components?: Array<{ productId: string; quantity: number }>;
  imageUrl: string;
  images?: string[];
  isActive: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
  badge?: string;
  options?: string[];
  addonGroup?: string;
  addonIds?: string[];
  modifierGroupIds?: string[];
  freeOnionEnabled?: boolean;
  sortOrder: number;
};
export type PickupPoint = {
  id: string;
  name: string;
  address: string;
  phone: string;
  hours: string;
  mapUrl: string;
  yandexFoodUrl: string;
  deliveryClubUrl: string;
  comment?: string;
  description?: string;
  imageUrl?: string;
  services?: string[];
  sortOrder?: number;
  isActive: boolean;
};
type Settings = {
  brand: string;
  phone: string;
  secondaryPhone1: string;
  secondaryPhone2: string;
  telegramBrand: string;
  telegramOrders: string;
  workHours: string;
  deliveryPrice: number;
  freeDeliveryFrom: number;
  deliveryRegions: string;
  yandexFoodUrl: string;
  deliveryUrl: string;
  socialUrl: string;
  maxUrl: string;
  instagramUrl: string;
  ownerTelegram: string;
  minOrderAmount: number;
  maxOrderAmount: number;
};
export type Bootstrap = {
  newYearPreorders?: Availability;
  categories: Category[];
  promotions?: Array<{ code: string; type: "percent" | "fixed"; amount: number }>;
  products: Product[];
  addons: Addon[];
  modifierGroups: ModifierGroup[];
  pickupPoints: PickupPoint[];
  settings: Settings;
};
export type CartItem = {
  productId: string;
  quantity: number;
  option?: string;
  addons: string[];
  modifiers?: ModifierSelection[];
  onionChoice?: "with" | "without" | "";
};
export type UserRole = "EMPLOYEE" | "MANAGER" | "CO_OWNER" | "OWNER";
export type ShiftType = "DAY" | "NIGHT";
export type ThemeMode = "auto" | "day" | "night";
export type ActiveTheme = "day" | "night";
export type AdminUser = {
  id: string;
  login: string;
  firstName: string;
  lastName: string;
  displayName: string;
  role: UserRole;
  position: string;
  avatarUrl: string;
  phone: string;
  workPointId: string;
  shiftType: ShiftType;
  telegramUserId: string;
  telegramChatId: string;
  telegramUsername: string;
  telegramEvents?: string[];
  telegramNotificationsEnabled?: boolean;
  isActive: boolean;
  lastLoginAt?: string;
  updatedAt?: string;
};
type OrderStatus =
  | "new"
  | "accepted"
  | "preparing"
  | "ready"
  | "delivering"
  | "completed"
  | "cancelled";
type AnalyticsSummary = {
  sessions: number;
  events: number;
  checkoutErrors: number;
  funnel: Record<string, number>;
  sources: Array<{ source: string; orders: number; revenue?: number }>;
};
type OrderHistoryEntry = {
  id: string;
  orderId: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  changedAt: string;
  changedByUserId: string | null;
  source: string;
};
export type AdminBootstrap = Omit<Bootstrap, "promotions" | "newYearPreorders"> & {
  newYearPreorders?: PreorderSettings;
  preorderAvailability?: Availability;
  promotions: Array<{ id: string; code: string; type: "percent" | "fixed"; amount: number; startsAt: string; endsAt: string; isActive: boolean; uses: number }>;
  orders: Order[];
  orderStatusHistory: OrderHistoryEntry[];
  orderStatuses: OrderStatus[];
  orderStatusLabels: Record<OrderStatus, string>;
  users: AdminUser[];
  currentUser: AdminUser;
  permissions: string[];
  analyticsSummary: AnalyticsSummary | null;
  telegramRecipients: Array<{ id: string; type: "group"; chatId: string; title: string; events: string[]; isActive: boolean; connectedAt?: string }>;
};
type Attribution = {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  utm_term: string;
  referrer: string;
  landing_page: string;
};

export type Order = {
  internalNote?: string;
  viewedAt?: string;
  orderType?: "regular" | "new_year";
  scheduledDate?: string;
  scheduledTime?: string;
  scheduledEndTime?: string;
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  deliveryType: "delivery" | "pickup";
  address: string;
  comment: string;
  apartment?: string;
  entrance?: string;
  floor?: string;
  intercom?: string;
  pickupPointId?: string;
  pickupPointName?: string;
  paymentMethod?: string;
  items: Array<{
    productId: string;
    name: string;
    price?: number;
    quantity: number;
    quantityLabel?: string;
    unit: string;
    total: number;
    option?: string;
    addons: Array<{ id: string; name: string; price: number }>;
    modifiers?: Array<{ groupId: string; groupName: string; options: Array<{ id: string; name: string; price: number }> }>;
    onionChoice?: string;
  }>;
  subtotal: number;
  promoCode?: string;
  discount?: number;
  deliveryPrice: number;
  total: number;
  status: OrderStatus;
  availableTransitions: OrderStatus[];
  telegram?: { sent: boolean; reason?: string };
  max?: { sent: boolean; reason?: string };
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  archivedByUserId?: string;
  changeLog?: Array<{
    id: string;
    changedAt: string;
    changedByUserId: string;
    changedBy: string;
    agreedWithCustomer: boolean;
    changes: string[];
  }>;
};

type TrackingOrder = {
  viewedAt?: string;
  history?: Array<{status:string;at:string;kind:string}>;
  orderType?: "regular" | "new_year";
  scheduledDate?: string;
  scheduledTime?: string;
  scheduledEndTime?: string;
  orderNumber: string;
  status: OrderStatus;
  statusLabel: string;
  publicStatus: OrderStatus;
  fulfillmentType: "delivery" | "pickup";
  createdAt: string;
  updatedAt: string;
  acceptedAt: string;
  preparingAt: string;
  readyAt: string;
  deliveringAt: string;
  completedAt: string;
  cancelledAt: string;
  items: Array<{
    productId: string;
    name: string;
    imageUrl: string;
    quantity: number;
    quantityLabel?: string;
    option?: string;
    addons: Array<{ name: string }>;
    modifiers?: Array<{ groupName: string; options: Array<{ name: string }> }>;
    onionChoice?: string;
    total: number;
  }>;
  subtotal: number;
  promoCode?: string;
  discount?: number;
  deliveryPrice: number;
  total: number;
  pickupPointName: string;
  address: string;
  apartment: string;
  entrance: string;
  floor: string;
  intercom: string;
  comment: string;
  paymentMethod: string;
  canReview: boolean;
  review: { rating: number; comment: string; createdAt: string } | null;
};

export const orderStatusMeta: Record<OrderStatus, { label: string }> = {
  new: { label: "Заказ создан" },
  accepted: { label: "Заказ принят" },
  preparing: { label: "Готовим" },
  ready: { label: "Заказ готов" },
  delivering: { label: "Передан курьеру" },
  completed: { label: "Заказ доставлен" },
  cancelled: { label: "Заказ отменён" },
};

function categoryPriceLabel(products: Product[]) {
  const available = products.filter((product) => product.isActive && product.isAvailable);
  const gramRates = available.filter(isWeightedProduct).map(pricePer100g);
  const portions = available.filter((product) => !isWeightedProduct(product)).map((product) => product.price);
  return [
    gramRates.length ? `От ${money(Math.min(...gramRates))} / 100 г` : "",
    portions.length ? `От ${money(Math.min(...portions))}${gramRates.length ? " / шт" : ""}` : "",
  ].filter(Boolean).join(" · ");
}

export const roleLabel = (role: UserRole) =>
  ({
    EMPLOYEE: "Сотрудник",
    MANAGER: "Управляющий",
    CO_OWNER: "Совладелец",
    OWNER: "Владелец",
  })[role];
export const shiftLabel = (shift: ShiftType) =>
  shift === "NIGHT"
    ? "Ночная смена · 21:00–09:00"
    : "Дневная смена · 09:00–21:00";
const currentShiftTheme = (): ActiveTheme => {
  const hour = new Date().getHours();
  return hour >= 9 && hour < 21 ? "day" : "night";
};
const normalizeRussianPhone = (value: string) => {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 10) digits = `7${digits}`;
  if (digits.length === 11 && digits.startsWith("8")) digits = `7${digits.slice(1)}`;
  return digits.length === 11 && digits.startsWith("7") ? `+${digits}` : "";
};
const readImageAsDataUrl = (file: File, onLoad: (value: string) => void) => {
  const reader = new FileReader();
  reader.onload = () => onLoad(String(reader.result || ""));
  reader.readAsDataURL(file);
};
export const userName = (user: AdminUser) =>
  `${user.firstName} ${user.lastName}`.trim() || user.displayName || user.login;
export const pointName = (admin: AdminBootstrap, id: string) =>
  admin.pickupPoints.find((point) => point.id === id)?.name || "";
export const telegramReasonText = (reason?: string) => {
  if (!reason) return "Нет проверенных заказов";
  if (reason === "not_configured") return "Не настроены данные бота";
  if (reason.toLowerCase().includes("fetch failed"))
    return "Нет доступа к Telegram API";
  if (reason.toLowerCase().includes("telegram"))
    return "Telegram вернул ошибку";
  return "Не отправлено";
};
export const paymentMethodText = (method?: string) =>
  method === "TRANSFER_ON_DELIVERY"
    ? "Переводом при получении"
    : method === "CASH_ON_DELIVERY"
      ? "Наличными при получении"
      : method === "PAY_ON_DELIVERY"
        ? "При получении"
        : "Картой при получении";

const emptyAttribution: Attribution = {
  utm_source: "",
  utm_medium: "",
  utm_campaign: "",
  utm_content: "",
  utm_term: "",
  referrer: "",
  landing_page: "",
};

function captureAttribution() {
  try {
    const existing = JSON.parse(
      sessionStorage.getItem("shashlik-attribution") || "null",
    ) as Attribution | null;
    if (existing) return existing;
    const params = new URLSearchParams(window.location.search);
    const attribution: Attribution = {
      utm_source: params.get("utm_source") || "",
      utm_medium: params.get("utm_medium") || "",
      utm_campaign: params.get("utm_campaign") || "",
      utm_content: params.get("utm_content") || "",
      utm_term: params.get("utm_term") || "",
      referrer: document.referrer ? new URL(document.referrer).origin : "",
      landing_page: analyticsPath(window.location.pathname),
    };
    sessionStorage.setItem("shashlik-attribution", JSON.stringify(attribution));
    return attribution;
  } catch {
    return emptyAttribution;
  }
}

function analyticsSessionId() {
  try {
    const existing = sessionStorage.getItem("shashlik-session-id");
    if (existing) return existing;
    const id = crypto.randomUUID();
    sessionStorage.setItem("shashlik-session-id", id);
    return id;
  } catch {
    return "";
  }
}

function analyticsPath(pathname: string) {
  return pathname.startsWith("/order/") ? "/order/:trackingToken" : pathname.slice(0, 160);
}

function trackEvent(name: string, data: Record<string, string | number> = {}) {
  const body = JSON.stringify({
    name,
    data,
    sessionId: analyticsSessionId(),
    pathname: analyticsPath(window.location.pathname),
    attribution: captureAttribution(),
  });
  if (!navigator.sendBeacon?.(apiUrl("/api/analytics"), new Blob([body], { type: "application/json" }))) {
    void apiFetch("/api/analytics", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  }
}

function setActiveOrderToken(token: string) {
  localStorage.setItem("activeOrderTrackingToken", token);
  window.dispatchEvent(new CustomEvent("active-order-changed"));
}

function clearActiveOrderToken(token?: string) {
  if (!token || localStorage.getItem("activeOrderTrackingToken") === token) {
    localStorage.removeItem("activeOrderTrackingToken");
    window.dispatchEvent(new CustomEvent("active-order-changed"));
  }
}
const defaultSettings: Settings = {
  brand: "Шашлык Лайк",
  phone: "+7 995 669-12-42",
  secondaryPhone1: "",
  secondaryPhone2: "",
  telegramBrand: "@ShashlikLike",
  telegramOrders: "@iamartush1an",
  workHours: "09:00–22:00",
  deliveryPrice: 500,
  freeDeliveryFrom: 2000,
  deliveryRegions: "Правый берег Воронежа\nЦентральный район",
  yandexFoodUrl: "",
  deliveryUrl: "",
  socialUrl: "",
  maxUrl: "",
  instagramUrl: "",
  ownerTelegram: "@iamartush1an",
  minOrderAmount: 0,
  maxOrderAmount: 20000,
};

function useBootstrap() {
  const [data, setData] = useState<Bootstrap | null>(null);
  const [error, setError] = useState("");

  async function reload() {
    setError("");
    try {
      const response = await fetchBootstrap();
      const contentType = response.headers.get("content-type") || "";
      if (!response.ok || !contentType.includes("application/json"))
        throw new Error("API unavailable");
      const payload = (await response.json()) as Bootstrap;
      if (
        !Array.isArray(payload.products) ||
        !Array.isArray(payload.categories) ||
        !payload.settings
      )
        throw new Error("Invalid API response");
      payload.modifierGroups = Array.isArray(payload.modifierGroups) ? payload.modifierGroups : [];
      setData(payload);
    } catch {
      setError(
        "Не удалось подключиться к серверу меню. Проверьте соединение и повторите.",
      );
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  return { data, error, reload };
}

function fetchTrackingOrder(token: string) {
  return apiFetch(`/api/orders/track/${encodeURIComponent(token)}`, {
    cache: "no-store",
  });
}

function useActiveOrder(enabled = true) {
  const [order, setOrder] = useState<TrackingOrder | null>(null);

  useEffect(() => {
    if (!enabled) {
      setOrder(null);
      return;
    }
    let active = true;
    let timer = 0;
    const load = async () => {
      const token = localStorage.getItem("activeOrderTrackingToken") || "";
      if (!/^[A-Za-z0-9_-]{40,}$/.test(token)) {
        if (active) setOrder(null);
        return;
      }
      try {
        const response = await fetchTrackingOrder(token);
        if (response.status === 404) {
          clearActiveOrderToken(token);
          if (active) setOrder(null);
          return;
        }
        if (!response.ok) return;
        const payload = (await response.json()) as { order: TrackingOrder };
        if (!active || localStorage.getItem("activeOrderTrackingToken") !== token) return;
        if (["completed", "cancelled"].includes(payload.order.status)) {
          clearActiveOrderToken(token);
          if (active) setOrder(null);
          return;
        }
        if (active) setOrder(payload.order);
      } catch {
        // Keep the last server-confirmed state while the connection is unavailable.
      }
    };
    const handleChange = () => void load();
    void load();
    timer = window.setInterval(load, 10_000);
    window.addEventListener("active-order-changed", handleChange);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("active-order-changed", handleChange);
    };
  }, [enabled]);

  return order;
}

function useCart(data: Bootstrap | null, storageKey = "shashlik-cart") {
  const promoStorageKey = storageKey === "shashlik-cart" ? "shashlik-promo" : storageKey + "-promo";
  const [promoCode, setPromoCode] = useState(() => sessionStorage.getItem(promoStorageKey) || "");
  const [promoQuote, setPromoQuote] = useState<{ code: string; discount: number; total: number; deliveryPrice: number } | null>(null);
  const [promoError, setPromoError] = useState("");
  useEffect(() => {
    const syncPromo = () => setPromoCode(sessionStorage.getItem(promoStorageKey) || "");
    window.addEventListener("shashlik-promo-change", syncPromo);
    return () => window.removeEventListener("shashlik-promo-change", syncPromo);
  }, [promoStorageKey]);
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const stored = JSON.parse(
        localStorage.getItem(storageKey) || "[]",
      ) as unknown;
      if (!Array.isArray(stored)) return [];
      return stored.filter((item): item is CartItem =>
        Boolean(
          item &&
          typeof item === "object" &&
          typeof item.productId === "string" &&
          typeof item.quantity === "number" &&
          item.quantity > 0 &&
          Array.isArray(item.addons),
        ),
      );
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items, storageKey]);

  const productsById = useMemo(
    () =>
      new Map((data?.products || []).map((product) => [product.id, product])),
    [data],
  );
  const addonsById = useMemo(
    () => new Map((data?.addons || []).map((addon) => [addon.id, addon])),
    [data],
  );
  const modifierGroupsById = useMemo(
    () => new Map((data?.modifierGroups || []).map((group) => [group.id, group])),
    [data],
  );

  const detailed = useMemo(
    () =>
      items
        .map((item) => {
          const product = productsById.get(item.productId);
          if (!product) return null;
          const addons = item.addons
            .map((id) => addonsById.get(id))
            .filter(Boolean) as Addon[];
          const addonsTotal = addons.reduce(
            (sum, addon) => sum + addon.price,
            0,
          );
          const modifiers = (item.modifiers || []).flatMap((selection) => {
            const group = modifierGroupsById.get(selection.groupId);
            if (!group) return [];
            return [{ group, options: selection.optionIds.map((id) => group.options.find((option) => option.id === id)).filter(Boolean) as ModifierOption[] }];
          });
          const modifiersTotal = modifiers.reduce((sum, selection) => sum + selection.options.reduce((optionSum, option) => optionSum + option.price, 0), 0);
          return {
            ...item,
            original: item,
            product,
            addons,
            modifiers,
            lineTotal: lineItemTotal(product, item.quantity, addonsTotal + modifiersTotal),
          };
        })
        .filter(Boolean) as Array<
        Omit<CartItem, "addons" | "modifiers"> & {
          product: Product;
          original: CartItem;
          addons: Addon[];
          modifiers: Array<{ group: ModifierGroup; options: ModifierOption[] }>;
          lineTotal: number;
        }
      >,
    [items, productsById, addonsById, modifierGroupsById],
  );

  const subtotal = detailed.reduce((sum, item) => sum + item.lineTotal, 0);
  const settings = data?.settings || defaultSettings;
  const deliveryPrice =
    subtotal > 0 && subtotal < settings.freeDeliveryFrom
      ? settings.deliveryPrice
      : 0;
  const total = subtotal + deliveryPrice;
  const trackedPromo = useRef("");
  useEffect(() => {
    if (!promoCode) trackedPromo.current = "";
    if (promoQuote && promoQuote.code !== trackedPromo.current) {
      trackedPromo.current = promoQuote.code;
      trackEvent("promo_applied", { value: promoQuote.discount });
    }
  }, [promoCode, promoQuote]);
  useEffect(() => {
    if (!promoCode || !items.length || !data) { setPromoQuote(null); return; }
    setPromoQuote(null);
    setPromoError("");
    let cancelled = false;
    const controller = new AbortController();
    apiFetch("/api/promotions/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ promoCode, deliveryType: "delivery", items }), signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (cancelled) return;
        if (response.ok) { setPromoQuote(result); setPromoError(""); }
        else { setPromoQuote(null); setPromoError(result.error || "Промокод не применён"); }
      })
      .catch(() => { if (!cancelled) { setPromoQuote(null); setPromoError("Не удалось проверить промокод. Повторите позже."); } });
    return () => { cancelled = true; controller.abort(); };
  }, [promoCode, items, data]);
  function applyPromoCode(code: string) {
    const normalized = code.trim().toLocaleUpperCase("ru-RU");
    if (normalized === promoCode) return;
    sessionStorage.setItem(promoStorageKey, normalized);
    setPromoQuote(null);
    setPromoError("");
    setPromoCode(normalized);
  }
  const count = detailed.reduce(
    (sum, item) => sum + quantityUnits(item.product, item.quantity),
    0,
  );

  function sameItem(
    item: CartItem,
    productId: string,
    option = "",
    addons: string[] = [],
    modifiers: ModifierSelection[] = [],
    onionChoice: "with" | "without" | "" = "",
  ) {
    return (
      item.productId === productId &&
      (item.option || "") === option &&
      item.addons.slice().sort().join(",") === addons.slice().sort().join(",")
      && JSON.stringify(item.modifiers || []) === JSON.stringify(modifiers)
      && (productsById.has(productId) && supportsOnionChoice(productsById.get(productId)!)
        ? (item.onionChoice === "with" ? "with" : "without") === onionChoice
        : (item.onionChoice || "") === onionChoice)
    );
  }

  function add(
    product: Product,
    quantity: number,
    option = "",
    addons: string[] = [],
    modifiers: ModifierSelection[] = [],
    onionChoice: "with" | "without" | "" = "",
  ) {
    const selectedOnion = supportsOnionChoice(product) ? (onionChoice === "with" ? "with" : "without") : "";
    setItems((current) => {
      const existing = current.find((item) =>
        sameItem(item, product.id, option, addons, modifiers, selectedOnion),
      );
      if (existing) {
        return current.map((item) =>
          sameItem(item, product.id, option, addons, modifiers, selectedOnion)
            ? { ...item, quantity: item.quantity + quantity }
            : item,
        );
      }
      return [...current, { productId: product.id, quantity, option, addons, modifiers, onionChoice: selectedOnion }];
    });
  }

  function update(index: number, quantity: number) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, quantity: Math.max(quantity, 1) }
          : item,
      ),
    );
  }

  function remove(index: number) {
    const removed = detailed[index];
    if (removed)
      trackEvent("remove_from_cart", {
        productId: removed.product.id,
        quantity: removed.quantity,
        value: removed.lineTotal,
      });
    setItems((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  function replaceItem(previous: CartItem, next: CartItem) {
    setItems(current => current.map(item => item === previous ? next : item));
  }

  function clear() {
    setItems([]);
  }

  return {
    items,
    detailed,
    subtotal,
    deliveryPrice,
    total,
    promoCode,
    promoQuote,
    promoError,
    applyPromoCode,
    count,
    add,
    update,
    remove,
    replaceItem,
    clear,
  };
}

const favoritesStorageKey = "shashlik-favorites";

function readFavorites() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(favoritesStorageKey) ||
        localStorage.getItem("menu-favorites") ||
        "[]",
    ) as unknown;
    return Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>(readFavorites);
  useEffect(() => {
    const sync = () => setFavorites(readFavorites());
    window.addEventListener("storage", sync);
    window.addEventListener("shashlik-favorites-changed", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("shashlik-favorites-changed", sync);
    };
  }, []);
  const toggleFavorite = (productId: string) => {
    const current = readFavorites();
    const next = current.includes(productId)
      ? current.filter((id) => id !== productId)
      : [...current, productId];
    try {
      localStorage.setItem(favoritesStorageKey, JSON.stringify(next));
      localStorage.setItem("menu-favorites", JSON.stringify(next));
    } catch {
      // The current tab still receives the state even when storage is unavailable.
    }
    setFavorites(next);
    window.dispatchEvent(new CustomEvent("shashlik-favorites-changed"));
  };
  return { favorites, toggleFavorite };
}

function App() {
  const [winterEnabled, setWinterEnabled] = useWinterMode();
  const { data, error, reload } = useBootstrap();
  const orderMode = useOrderMode(trackEvent);
  const regularCart = useCart(data);
  const cart = regularCart;
  const location = useLocation();
  const navigationType = useNavigationType();
  const initialNavigation = useRef(true);
  const previousPathname = useRef<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem("theme-mode") as ThemeMode | null;
    return saved === "day" || saved === "night" || saved === "auto"
      ? saved
      : "auto";
  });
  const activeTheme = themeMode === "auto" ? currentShiftTheme() : themeMode;
  const isAdmin = location.pathname.startsWith("/admin");
  const needsLegacyRoute = isAdmin || /^\/(cart|checkout|order)(?:\/|$)/.test(location.pathname);
  const needsLegacy = needsLegacyRoute || drawerOpen;
  const [legacyReady,setLegacyReady]=useState(false);
  const [styleError,setStyleError]=useState(false);
  useEffect(()=>{if(needsLegacy&&!legacyReady)void loadLegacyStyles().then(()=>setLegacyReady(true)).catch(()=>setStyleError(true));},[needsLegacy,legacyReady]);
  const isOrderPage = location.pathname.startsWith("/order/");
  const isHome = location.pathname === "/";
  const usesHomeDesign = !isAdmin;
  const activeOrder = useActiveOrder(!isAdmin && !isOrderPage);

  useRouteMetadata(location.pathname, data);

  useEffect(() => {
    document.documentElement.dataset.theme = activeTheme;
    localStorage.setItem("theme-mode", themeMode);
  }, [activeTheme, themeMode]);

  const reportedPath = useRef("");
  useEffect(() => {
    if (reportedPath.current === location.pathname) return;
    reportedPath.current = location.pathname;
    captureAttribution();
    trackEvent("page_view");
    if (location.pathname === "/menu") trackEvent("menu_view");
  }, [location.pathname]);

  useEffect(() => {
    const pathnameChanged = previousPathname.current !== location.pathname;
    previousPathname.current = location.pathname;
    if (!pathnameChanged) return;
    const navigationEntry = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    const shouldScroll =
      navigationType !== "POP" ||
      (initialNavigation.current && navigationEntry?.type !== "back_forward");
    initialNavigation.current = false;
    if (!shouldScroll) return;
    const frame = window.requestAnimationFrame(() =>
      window.scrollTo({ top: 0, left: 0, behavior: "auto" }),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [location.key, navigationType]);

  const addToCart = (
    product: Product,
    quantity: number,
    option = "",
    addons: string[] = [],
    modifiers: ModifierSelection[] = [],
    onionChoice: "with" | "without" | "" = "",
  ) => {
    cart.add(product, quantity, option, addons, modifiers, onionChoice);
    trackEvent("add_to_cart", {
      productId: product.id,
      quantity,
      value: lineItemTotal(product, quantity),
    });
    setToast("Добавлено в корзину");
    window.setTimeout(() => setToast(""), 2400);
  };

  if ((error || !data) && (location.pathname === "/menu" || location.pathname.startsWith("/product/")))
    return <CatalogStatus error={error} retry={() => void reload()} />;
  if (error)
    return (
      <SystemState
        title="Ошибка"
        text={error}
        actionLabel="Повторить"
        onAction={() => void reload()}
      />
    );
  if (!data)
    return <SystemState title="ШАШЛЫК ЛАЙК" text="Загружаем меню..." />;

  return (
    <OrderModeContext.Provider value={orderMode}>
    <WinterContext.Provider value={{ enabled: winterEnabled, toggle: () => setWinterEnabled((value) => !value) }}>
      <HeaderCategories.Provider value={data.categories.filter(category => category.isActive !== false && (category.id === "combo" || data.products.some(p => p.isActive && p.categoryId === category.id)))}>
      {!isAdmin && !usesHomeDesign && (
        <Header
          settings={data.settings}
          themeMode={themeMode}
          activeTheme={activeTheme}
          onThemeMode={setThemeMode}
        />
      )}
      {!isAdmin && !usesHomeDesign && activeOrder && (
        <ActiveOrderIndicator order={activeOrder} />
      )}
      <div className={isAdmin ? "delivery-content" : "delivery-content public-product"} style={needsLegacyRoute&&!legacyReady?{visibility:"hidden"}:undefined}>
        {!isAdmin && !isOrderPage && location.pathname !== "/order-success" && <OrderModeBar />}
        <Routes>
          <Route path="/profile" element={<InformationPage data={data} title="Профиль" cartCount={cart.count} cartTotal={cart.subtotal} onCartOpen={()=>setDrawerOpen(true)} activeOrder={activeOrder}><Account onRepeat={(order:CustomerOrder)=>{for(const item of order.reorderItems||[]){const product=data.products.find(p=>p.id===item.productId&&p.isActive&&p.isAvailable);if(product)cart.add(product,item.quantity,item.option,item.addons,item.modifiers,item.onionChoice);}setDrawerOpen(true);trackEvent("reorder");setToast("Проверьте актуальные цены и дополнения в корзине");}}/></InformationPage>}/>

          <Route path="/new-year" element={<InformationPage data={data} title="Новогодний предзаказ" cartCount={cart.count} cartTotal={cart.subtotal} onCartOpen={()=>setDrawerOpen(true)} activeOrder={activeOrder}><NewYearContent points={data.pickupPoints} /></InformationPage>}/>
          <Route
            path="/"
            element={
              <HomeReboot
                data={data}
                onAdd={addToCart}
                cartCount={cart.count}
                cartTotal={cart.subtotal}
                onCartOpen={() => {
                  trackEvent("cart_opened", { value: cart.subtotal });
                  setDrawerOpen(true);
                }}
                activeOrder={activeOrder}
              />
            }
          />
          <Route
            path="/menu"
            element={
              <Menu
                data={data}
                onAdd={addToCart}
                cartCount={cart.count}
                cartTotal={cart.subtotal}
                onCartOpen={() => {
                  trackEvent("cart_opened", { value: cart.subtotal });
                  setDrawerOpen(true);
                }}
                activeOrder={activeOrder}
              />
            }
          />
          <Route
            path="/product/:slug"
            element={
              <ProductPage
                data={data}
                onAdd={addToCart}
                cartCount={cart.count}
                cartTotal={cart.subtotal}
                onCartOpen={() => {
                  trackEvent("cart_opened", { value: cart.subtotal });
                  setDrawerOpen(true);
                }}
                activeOrder={activeOrder}
              />
            }
          />
          <Route
            path="/delivery"
            element={
              <Delivery
                data={data}
                cartCount={cart.count}
                cartTotal={cart.subtotal}
                onCartOpen={() => {
                  trackEvent("cart_opened", { value: cart.subtotal });
                  setDrawerOpen(true);
                }}
                activeOrder={activeOrder}
              />
            }
          />
          <Route path="/pickup" element={<Navigate to="/delivery#kiosks" replace />} />
          <Route
            path="/promotions"
            element={
              <PromotionsPage
                data={data}
                cartCount={cart.count}
                cartTotal={cart.subtotal}
                onCartOpen={() => setDrawerOpen(true)}
                activeOrder={activeOrder}
              />
            }
          />
          <Route
            path="/favorites"
            element={
              <FavoritesPage
                data={data}
                onAdd={addToCart}
                cartCount={cart.count}
                cartTotal={cart.subtotal}
                onCartOpen={() => setDrawerOpen(true)}
                activeOrder={activeOrder}
              />
            }
          />
          <Route
            path="/about"
            element={
              <About
                data={data}
                cartCount={cart.count}
                cartTotal={cart.subtotal}
                onCartOpen={() => {
                  trackEvent("cart_opened", { value: cart.subtotal });
                  setDrawerOpen(true);
                }}
                activeOrder={activeOrder}
              />
            }
          />
          <Route
            path="/contacts"
            element={
              <Contacts
                data={data}
                cartCount={cart.count}
                cartTotal={cart.subtotal}
                onCartOpen={() => {
                  trackEvent("cart_opened", { value: cart.subtotal });
                  setDrawerOpen(true);
                }}
                activeOrder={activeOrder}
              />
            }
          />
          <Route
            path="/cart"
            element={
              <CartPage
                data={data}
                cart={cart}
                onCartOpen={() => setDrawerOpen(true)}
                activeOrder={activeOrder}
              />
            }
          />
          <Route
            path="/checkout"
            element={
              <Checkout
                key={orderMode.mode}
                data={data}
                cart={cart}
                onCartOpen={() => setDrawerOpen(true)}
                activeOrder={activeOrder}
              />
            }
          />
          <Route
            path="/order-success"
            element={
              <Success
                settings={data.settings}
                cartCount={cart.count}
                cartTotal={cart.subtotal}
                onCartOpen={() => setDrawerOpen(true)}
                activeOrder={activeOrder}
              />
            }
          />
          <Route
            path="/order/:trackingToken"
            element={
              <OrderTracking
                settings={data.settings}
                cartCount={cart.count}
                cartTotal={cart.subtotal}
                onCartOpen={() => {
                  trackEvent("cart_opened", { value: cart.subtotal });
                  setDrawerOpen(true);
                }}
              />
            }
          />
          <Route
            path="/admin"
            element={
              <Suspense fallback={<main className="route-loading">Открываем панель…</main>}><Admin
                onChanged={reload}
                themeMode={themeMode}
                activeTheme={activeTheme}
                onThemeMode={setThemeMode}
              /></Suspense>
            }
          />
          <Route
            path="*"
            element={<InformationPage data={data} title="Страница не найдена" cartCount={cart.count} cartTotal={cart.subtotal} onCartOpen={()=>setDrawerOpen(true)} activeOrder={activeOrder}><QuietState title="Здесь пока нет огня." text="Такой страницы нет. Но в меню найдётся повод остаться."/></InformationPage>}
          />
        </Routes>
      </div>
      {!isAdmin && !usesHomeDesign && <Footer settings={data.settings} />}
      {!isAdmin && !usesHomeDesign && (
        <FloatingCart
          count={cart.count}
          total={cart.subtotal}
          onClick={() => {
            trackEvent("cart_opened", { value: cart.subtotal });
            setDrawerOpen(true);
          }}
        />
      )}
      {needsLegacyRoute&&!legacyReady&&<div className="route-loading" role="status">{styleError?"Не удалось загрузить оформление. Обновите страницу.":"Открываем страницу…"}</div>}
      <CartDrawer
        data={data}
        cart={cart}
        open={drawerOpen&&legacyReady}
        onClose={() => setDrawerOpen(false)}
      />
      {toast && (
        <div className={`toast ${editionTokens.scope} ${storefront.notice}`} role="status">
          <strong>{toast}</strong>
          <Link to="/cart">Перейти в корзину</Link>
        </div>
      )}
      </HeaderCategories.Provider>
    </WinterContext.Provider>
    </OrderModeContext.Provider>
  );
}

function useRouteMetadata(pathname: string, data: Bootstrap | null) {
  useEffect(() => {
    const privateRoute =
      pathname.startsWith("/order/") ||
      pathname.startsWith("/admin") ||
      pathname === "/profile" ||
      pathname === "/checkout" ||
      pathname === "/cart" ||
      pathname === "/order-success";
    const metadata: Record<string, [string, string]> = {
      "/new-year": ["Новогодний предзаказ шашлыка в Воронеже | Шашлык Лайк", "Закажите блюда на углях к Новому году. Выберите доступную дату и время, доставку или самовывоз. Оплата при получении."],
      "/": [
        "Шашлык с доставкой в Воронеже | Шашлык Лайк",
        "Шашлык, шаурма, люля и блюда на углях с доставкой по Воронежу. Заказ онлайн, оплата при получении.",
      ],
      "/menu": [
        "Меню и цены | Шашлык Лайк",
        "Актуальное меню Шашлык Лайк: шашлык, шаурма, донер, люля-кебаб, фахитос, соусы и сеты.",
      ],
      "/delivery": [
        "Доставка шашлыка по Воронежу | Шашлык Лайк",
        "Условия и стоимость доставки горячих блюд Шашлык Лайк по правому берегу Воронежа.",
      ],
      "/promotions": [
        "Акции | Шашлык Лайк",
        "Актуальные предложения и популярные блюда Шашлык Лайк.",
      ],
      "/favorites": [
        "Избранное | Шашлык Лайк",
        "Сохранённые блюда Шашлык Лайк.",
      ],
      "/about": [
        "О Шашлык Лайк",
        "Как мы готовим мясо и блюда на углях в Шашлык Лайк.",
      ],
      "/contacts": [
        "Контакты | Шашлык Лайк",
        "Телефон, время работы и способы связи с Шашлык Лайк в Воронеже.",
      ],
    };
    const privateMetadata: Record<string, [string, string]> = {
      "/profile": ["Профиль | Шашлык Лайк", "Ваши заказы и предзаказы."],
      "/cart": ["Корзина | Шашлык Лайк", "Корзина заказа Шашлык Лайк."],
      "/checkout": [
        "Оформление заказа | Шашлык Лайк",
        "Оформление заказа в Шашлык Лайк.",
      ],
      "/order-success": [
        "Заказ принят | Шашлык Лайк",
        "Подтверждение заказа Шашлык Лайк.",
      ],
    };
    let productSlug = "";
    if (pathname.startsWith("/product/")) {
      try { productSlug = decodeURIComponent(pathname.slice("/product/".length)); }
      catch { /* An invalid URL is handled as a missing product. */ }
    }
    const product = productSlug
      ? data?.products.find(
          (item) => item.slug === productSlug && item.isActive,
        )
      : undefined;
    const productMetadata: [string, string] | undefined = product
      ? [
          `${product.name} — ${unitPriceLabel(product)} | Шашлык Лайк`,
          product.description ||
            `${product.name} с заказом онлайн в Шашлык Лайк.`,
        ]
      : undefined;
    const [title, description] =
      productMetadata ||
      metadata[pathname] ||
      privateMetadata[pathname] ||
      (privateRoute
        ? [
            pathname.startsWith("/admin")
              ? "Админ-панель | Шашлык Лайк"
              : "Статус заказа | Шашлык Лайк",
            "Служебная страница Шашлык Лайк.",
          ]
        : [
            "Страница не найдена | Шашлык Лайк",
            "Запрошенная страница не найдена.",
          ]);
    document.title = title;
    const setMeta = (selector: string, attribute: string, value: string) => {
      let node = document.head.querySelector<HTMLMetaElement>(selector);
      if (!node) {
        node = document.createElement("meta");
        const [key, keyValue] = attribute.split(":");
        node.setAttribute(key, keyValue);
        document.head.appendChild(node);
      }
      node.content = value;
    };
    const noIndex = privateRoute || pathname === "/favorites" || !(metadata[pathname] || product);
    const siteOrigin = "https://shashlik-like.ru";
    const canonicalUrl = privateRoute ? siteOrigin + "/" : siteOrigin + pathname;
    const shareImage = new URL(product ? productDisplayImage(product) : "/assets/grill-pork-900.jpg", siteOrigin).href;
    setMeta('meta[name="description"]', "name:description", description);
    setMeta(
      'meta[name="robots"]',
      "name:robots",
      noIndex
        ? "noindex,nofollow,noarchive"
        : "index,follow,max-image-preview:large",
    );
    setMeta('meta[property="og:title"]', "property:og:title", title);
    setMeta(
      'meta[property="og:description"]',
      "property:og:description",
      description,
    );
    setMeta('meta[property="og:url"]', "property:og:url", canonicalUrl);
    setMeta(
      'meta[property="og:image"]',
      "property:og:image",
      shareImage,
    );
    setMeta('meta[name="twitter:title"]', "name:twitter:title", title);
    setMeta(
      'meta[name="twitter:description"]',
      "name:twitter:description",
      description,
    );
    let canonical = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [pathname, data]);
}

type OrderStageKind = "created" | "seen" | "accepted" | "cooking" | "ready" | "handoff" | "completed";
type OrderStage = {
  key: string;
  label: string;
  kind: OrderStageKind;
  timestamp: string;
};

function orderStages(order:TrackingOrder):OrderStage[]{
 const pickup=order.fulfillmentType==='pickup';const stages:OrderStage[]=[{key:'new',label:'Заказ получен',kind:'created',timestamp:order.createdAt}];
 if(order.viewedAt)stages.push({key:'viewed',label:'Просмотрен',kind:'seen',timestamp:order.viewedAt});
 stages.push({key:'accepted',label:order.orderType==='new_year'?'Запланирован':'Подтверждён',kind:'accepted',timestamp:order.acceptedAt},
  {key:'preparing',label:'Готовится',kind:'cooking',timestamp:order.preparingAt},
  {key:'ready',label:pickup?'Готов к выдаче':'Готов к отправке',kind:'ready',timestamp:order.readyAt});
 if(!pickup)stages.push({key:'delivering',label:'Передан курьеру',kind:'handoff',timestamp:order.deliveringAt});
 stages.push({key:'completed',label:pickup?'Выдан':'Доставлен',kind:'completed',timestamp:order.completedAt});return stages;
}
function orderStageIndex(order:TrackingOrder){if(order.status==='cancelled')return -1;return orderStages(order).findIndex(s=>s.key===(order.status==='new'&&order.viewedAt?'viewed':order.status));}
function OrderStageIcon({kind}:{kind:OrderStageKind}){
 if(kind==='created')return <Check aria-hidden="true"/>;if(kind==='seen')return <Clock3 aria-hidden="true"/>;if(kind==='accepted')return <ShieldCheck aria-hidden="true"/>;if(kind==='cooking')return <ChefHat aria-hidden="true"/>;if(kind==='ready')return <Package aria-hidden="true"/>;if(kind==='handoff')return <Bike aria-hidden="true"/>;return <House aria-hidden="true"/>;
}

function statusMessage(order: TrackingOrder) {
  if(order.status === "new") return order.viewedAt ? "Заказ просмотрен сотрудником" : "Ожидает рассмотрения";
  if(order.status === "accepted" && order.orderType === "new_year") return "Предзаказ подтверждён и запланирован";
  if (order.status === "accepted") return "Заказ принят";
  if (order.status === "preparing") return "Готовим ваш заказ";
  if (order.status === "ready")
    return order.fulfillmentType === "pickup"
      ? "Можно забирать"
      : "Готов к отправке";
  if (order.status === "delivering") return "Заказ в пути";
  if (order.status === "completed")
    return order.fulfillmentType === "pickup"
      ? "Заказ выдан"
      : "Заказ доставлен";
  return "Заказ отменён";
}

function formatOrderTime(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function ActiveOrderIndicator({order}:{order:TrackingOrder}){
 const token=localStorage.getItem('activeOrderTrackingToken')||'';if(!token)return null;
 return <aside className={editionTokens.scope+' '+activeOrderStyles.bar} aria-label={'Активный заказ '+order.orderNumber} aria-live="polite"><Link to={'/order/'+encodeURIComponent(token)}><Package size={22}/><span><strong>Заказ № {order.orderNumber}</strong><small>{statusMessage(order)}</small></span><b>Статус заказа</b></Link></aside>;
}

function Header({
  settings,
  themeMode,
  activeTheme,
  onThemeMode,
}: {
  settings: Settings;
  themeMode: ThemeMode;
  activeTheme: ActiveTheme;
  onThemeMode: (mode: ThemeMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const links = [
    ["Меню", "/menu"],
    ["Доставка", "/delivery"],
    ["О нас", "/about"],
    ["Контакты", "/contacts"],
  ];
  return (
    <header className="site-header">
      <button
        className="icon-button menu-toggle"
        onClick={() => setOpen(!open)}
        aria-label="Открыть меню"
      >
        <MenuIcon />
      </button>
      <Link className="brand" to="/" aria-label="Шашлык Лайк">
        <span className="public-logo-flame" aria-hidden="true">
          <Flame />
        </span>
        <span>
          <strong>{settings.brand}</strong>
          <small>Вкус, который заслуживает лайка!</small>
        </span>
      </Link>
      <nav
        className={open ? "nav open" : "nav"}
        aria-label="Основная навигация"
      >
        {links.map(([label, href]) => (
          <NavLink key={href} to={href} onClick={() => setOpen(false)}>
            {label}
          </NavLink>
        ))}
      </nav>
      <ThemeToggle
        mode={themeMode}
        activeTheme={activeTheme}
        onChange={onThemeMode}
      />
      <WinterToggle />
      <Link
        className="admin-icon-link"
        to="/admin"
        aria-label="Войти в админ-панель"
      >
        <span className="user-glyph" />
      </Link>
    </header>
  );
}

function FloatingCart({
  count,
  total,
  onClick,
}: {
  count: number;
  total: number;
  onClick: () => void;
}) {
  return (
    <button
      className="floating-cart"
      onClick={onClick}
      aria-label={"Открыть корзину. Товаров: " + count}
    >
      <span className="cart-glyph" aria-hidden="true">
        <i />
        <b />
      </span>
      {count > 0 && <span className="cart-count">{count}</span>}
      {total > 0 && <strong>{money(total)}</strong>}
    </button>
  );
}

export function ThemeToggle({
  mode,
  activeTheme,
  onChange,
}: {
  mode: ThemeMode;
  activeTheme: ActiveTheme;
  onChange: (mode: ThemeMode) => void;
}) {
  const nextMode: ThemeMode =
    mode === "auto" ? "day" : mode === "day" ? "night" : "auto";
  const title =
    mode === "auto"
      ? `Авто · сейчас ${activeTheme === "day" ? "день" : "ночь"}`
      : mode === "day"
        ? "Светлая тема"
        : "Ночная тема";
  return (
    <button
      className={`theme-toggle ${activeTheme}`}
      onClick={() => onChange(nextMode)}
      title={title}
      aria-label={title}
    >
      <span>{mode === "auto" ? "A" : activeTheme === "day" ? "☀" : "☾"}</span>
    </button>
  );
}
function Footer({ settings }: { settings: Settings }) {
  return (
    <footer className="footer">
      <div>
        <Link className="footer-brand" to="/">
          {settings.brand}
        </Link>
        <p>Ежедневно {settings.workHours}</p>
      </div>
      <div className="footer-links">
        <Link to="/menu">Меню</Link>
        <Link to="/delivery">Доставка</Link>
        <Link to="/contacts">Контакты</Link>
      </div>
      <div>
        <p>{settings.phone}</p>
        <p>{settings.telegramBrand}</p>
        <p>{settings.telegramOrders}</p>
      </div>
    </footer>
  );
}

type HomeProps = {
  data: Bootstrap;
  onAdd: (
    product: Product,
    quantity: number,
    option?: string,
    addons?: string[],
    modifiers?: ModifierSelection[],
    onionChoice?: "with" | "without" | "",
  ) => void;
  cartCount: number;
  cartTotal: number;
  onCartOpen: () => void;
  activeOrder: TrackingOrder | null;
};

const homePrimaryPhone = "+7 (909) 211-82-11";
const phoneHref = (value: string) => `tel:${value.replace(/[^+\d]/g, "")}`;

function HomeReboot({data,onAdd,cartCount,cartTotal,onCartOpen,activeOrder}:HomeProps){
 const {enabled:winter}=useContext(WinterContext);const {favorites,toggleFavorite}=useFavorites();const products=data.products.filter(p=>p.isActive&&p.isAvailable&&p.isFeatured).slice(0,4);
 return <div><HomeHeader settings={data.settings} cartCount={cartCount} cartTotal={cartTotal} onCartOpen={onCartOpen} activeOrder={activeOrder}/><EditorialHome data={data} winter={winter}><div className={catalog.grid}>{products.map(product=><ProductCard key={product.id} product={product} data={data} onAdd={onAdd} favorite={favorites.includes(product.id)} onFavorite={toggleFavorite}/>)}</div></EditorialHome><HomeFooter settings={data.settings}/></div>;
}

function Home({
  data,
  onAdd,
  cartCount,
  cartTotal,
  onCartOpen,
  activeOrder,
}: HomeProps) {
  const activeProducts = data.products.filter((product) => product.isActive);
  const popularProducts = activeProducts.filter(
    (product) => product.isFeatured,
  );
  const { favorites, toggleFavorite } = useFavorites();
  const [category, setCategory] = useState("all");
  const [popularIndex, setPopularIndex] = useState(0);
  const popularTouch = useRef(0);
  const categories = data.categories.filter((item) =>
    popularProducts.some((product) => product.categoryId === item.id),
  );
  const filteredPopular =
    category === "all"
      ? popularProducts
      : popularProducts.filter((product) => product.categoryId === category);
  useEffect(() => setPopularIndex(0), [category]);
  const selectPopular = (index: number) =>
    setPopularIndex(Math.max(0, Math.min(index, filteredPopular.length - 1)));

  return (
    <div className="home-shell">
      <HomeHeader
        settings={data.settings}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onCartOpen={onCartOpen}
        activeOrder={activeOrder}
      />
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-media" aria-hidden="true">
          <img
            src="/assets/home-hero-cinematic.webp"
            alt=""
            width="1792"
            height="1024"
            fetchPriority="high"
            decoding="async"
          />
        </div>
        <div className="home-hero-inner home-container">
          <div className="home-hero-copy">
            <p className="home-kicker">
              <Flame aria-hidden="true" /> Две сети — одна любовь
            </p>
            <h1 id="home-title">
              <span>Настоящий</span>
              <strong>шашлык</strong>
            </h1>
            <p className="home-hero-lead">
              Сочный, ароматный, на углях и любимые блюда — рядом с вами в
              Воронеже.
            </p>
            <div className="home-hero-actions">
              <Link className="home-button home-button-primary" to="/menu">
                Перейти в меню <ArrowRight aria-hidden="true" />
              </Link>
              <Link className="home-button home-button-ghost" to="/delivery">
                <Bike aria-hidden="true" /> Заказать доставку
              </Link>
            </div>
          </div>
          <div className="home-handwrite" aria-hidden="true">
            Готовим
            <br />с любовью!
          </div>
          <div className="home-hero-footer">
            <div className="home-hero-benefits" aria-label="Преимущества">
              <HomeBenefit
                icon={<Leaf />}
                title="Свежее мясо"
                text="каждый день"
              />
              <HomeBenefit
                icon={<Flame />}
                title="Настоящий жар"
                text="вкус на углях"
              />
              <HomeBenefit
                icon={<Target />}
                title="Быстрая доставка"
                text="по Воронежу"
              />
              <HomeBenefit
                icon={<Bike />}
                title="Яндекс Еда"
                text="и Delivery Club"
              />
            </div>
            <a
              className="home-scroll-cue"
              href="#popular"
              aria-label="Перейти к популярным блюдам"
            >
              <ChevronDown aria-hidden="true" />
              <span>
                Листайте
                <br />
                вниз
              </span>
            </a>
          </div>
        </div>
      </section>

      <div className="home-content production-home">
        <section
          className="production-section popular-showcase home-container"
          id="popular"
          aria-labelledby="popular-title"
        >
          <HomeSectionHead
            eyebrow="Выбор гостей"
            title="Популярное меню"
            link="/menu"
            linkText="Всё меню"
          />
          <div
            className="home-category-tabs"
            role="tablist"
            aria-label="Категории популярных товаров"
          >
            <button
              type="button"
              role="tab"
              aria-selected={category === "all"}
              className={category === "all" ? "active" : ""}
              onClick={() => setCategory("all")}
            >
              Все
            </button>
            {categories.map((item) => (
              <button
                type="button"
                role="tab"
                aria-selected={category === item.id}
                className={category === item.id ? "active" : ""}
                key={item.id}
                onClick={() => setCategory(item.id)}
              >
                {item.name}
              </button>
            ))}
          </div>
          {filteredPopular.length ? (
            <>
              <div
                className="popular-carousel"
                onTouchStart={(event) => {
                  popularTouch.current = event.touches[0]?.clientX || 0;
                }}
                onTouchEnd={(event) => {
                  const delta =
                    (event.changedTouches[0]?.clientX || 0) -
                    popularTouch.current;
                  if (Math.abs(delta) > 42)
                    selectPopular(popularIndex + (delta < 0 ? 1 : -1));
                }}
              >
                <button
                  type="button"
                  className="production-arrow previous"
                  onClick={() => selectPopular(popularIndex - 1)}
                  disabled={popularIndex === 0}
                  aria-label="Предыдущий товар"
                >
                  <ChevronLeft />
                </button>
                <div className="popular-track">
                  {filteredPopular.map((product, index) => (
                    <HomeProductCard
                      key={product.id}
                      product={product}
                      onAdd={onAdd}
                      favorite={favorites.includes(product.id)}
                      onFavorite={toggleFavorite}
                      active={index === popularIndex}
                      position={index - popularIndex}
                      onSelect={() => selectPopular(index)}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="production-arrow next"
                  onClick={() => selectPopular(popularIndex + 1)}
                  disabled={popularIndex === filteredPopular.length - 1}
                  aria-label="Следующий товар"
                >
                  <ChevronRight />
                </button>
              </div>
              <CarouselDots
                count={filteredPopular.length}
                active={popularIndex}
                onSelect={selectPopular}
                label="Показать товар"
              />
            </>
          ) : (
            <div className="production-empty">
              <Heart />
              <h3>В этой категории пока нет популярных блюд</h3>
              <p>Откройте всё меню или выберите другую категорию.</p>
              <Link className="home-button home-button-ghost" to="/menu">
                Открыть меню <ArrowRight />
              </Link>
            </div>
          )}
        </section>

        <PromotionsShowcase data={data} />
        <DeliveryShowcase data={data} />
        <KioskShowcase data={data} />

        <div className="home-bottom-grid home-container">
          <section className="home-story home-story-editorial" id="home-about">
            <div className="home-story-copy">
              <span>О нас</span>
              <h2>Больше, чем шашлык</h2>
              <p>
                Шашлык Лайк × ШашлычОК — две сети, объединённые любовью к
                настоящему шашлыку, качественному мясу и тёплой атмосфере.
              </p>
            </div>
            <div className="home-story-image">
              <img
                src="/assets/shashlik-hero-optimized.jpg"
                alt="Шашлык на металлических шампурах"
                width="1600"
                height="900"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="home-story-values" aria-label="Наши принципы">
              {[
                ["01", "Качество", "Вкус, который вы помните."],
                ["02", "Натуральные продукты", "Свежее мясо и овощи."],
                ["03", "Опыт", "Готовим на углях."],
                ["04", "Команда", "Готовим как для себя."],
              ].map(([number, title, text]) => (
                <article key={number}>
                  <span>{number}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
            <Link
              className="home-button home-button-primary compact home-story-cta"
              to="/about"
            >
              Узнать больше <ArrowRight />
            </Link>
          </section>

          <section className="home-contact">
            <div className="home-contact-media">
              <img
                src="/assets/home-kiosk-evening.webp"
                alt="Киоск Шашлык Лайк вечером"
                width="1792"
                height="1024"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="home-contact-copy">
              <span>Всегда рядом с вами</span>
              <h2>Контакты</h2>
              <div className="home-contact-list">
                {[
                  homePrimaryPhone,
                  formatRussianPhone(data.settings.phone),
                ].map((phone) => (
                  <a key={phone} href={phoneHref(phone)}>
                    <Phone />
                    <strong>{phone}</strong>
                  </a>
                ))}
                <a
                  href={`https://t.me/${data.settings.telegramBrand.replace("@", "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Send />
                  <strong>{data.settings.telegramBrand.toLowerCase()}</strong>
                </a>
                <a
                  href={`https://t.me/${data.settings.telegramOrders.replace("@", "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle />
                  <strong>{data.settings.telegramOrders.toLowerCase()}</strong>
                </a>
              </div>
            </div>
          </section>
        </div>
      </div>
      <HomeFooter settings={data.settings} />
    </div>
  );
}

function HomeBenefit({
  icon,
  title,
  text,
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="home-benefit">
      <span>{icon}</span>
      <p>
        <strong>{title}</strong>
        <small>{text}</small>
      </p>
    </div>
  );
}

function HomeHeader({
  settings,
  cartCount,
  cartTotal,
  onCartOpen,
  activePath,
  activeOrder,
}: {
  settings: Settings;
  cartCount: number;
  cartTotal: number;
  onCartOpen: () => void;
  activePath?: string;
  activeOrder?: TrackingOrder | null;
}) {
  const { favorites } = useFavorites();
  const { enabled, toggle } = useContext(WinterContext);
  const { availability } = useContext(OrderModeContext);
  const categories = useContext(HeaderCategories);
  const phones = [...new Set([homePrimaryPhone, formatRussianPhone(settings.phone)].filter(Boolean))];
  return <>
    <GrillHeader categories={categories} phones={phones} count={cartCount} total={cartTotal} onCart={onCartOpen}
      preorders={availability.enabled}
      favorites={favorites.length} winter={enabled} toggleWinter={toggle} />
    {activeOrder && <ActiveOrderIndicator order={activeOrder} />}
  </>;
}

function HomeSectionHead({
  eyebrow,
  title,
  link,
  linkText,
}: {
  eyebrow?: string;
  title: string;
  link: string;
  linkText: string;
}) {
  return (
    <div className="home-section-head">
      <div>
        {eyebrow && <span>{eyebrow}</span>}
        <h2>{title}</h2>
      </div>
      <Link to={link}>
        {linkText} <ArrowRight />
      </Link>
    </div>
  );
}

function HomeProductCard({
  product,
  onAdd,
  favorite,
  onFavorite,
  active,
  position,
  onSelect,
}: {
  product: Product;
  onAdd: HomeProps["onAdd"];
  favorite: boolean;
  onFavorite: (id: string) => void;
  active: boolean;
  position: number;
  onSelect: () => void;
}) {
  const needsConfiguration = Boolean(
    product.options?.length || product.addonIds?.length,
  );
  return (
    <article
      className={`home-product-card${active ? " active" : ""}${Math.abs(position) === 1 ? " near" : ""}${Math.abs(position) > 1 ? " far" : ""}`}
      onClick={onSelect}
      tabIndex={active ? -1 : 0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onSelect();
      }}
    >
      <div className="home-product-image">
        <Link
          to={`/product/${product.slug}`}
          onClick={(event) => event.stopPropagation()}
        >
          <img
            src={product.imageUrl}
            alt={product.name}
            width="640"
            height="480"
            loading="lazy"
            decoding="async"
          />
        </Link>
        <span>Популярное</span>
        <button
          className={favorite ? "favorite" : ""}
          aria-pressed={favorite}
          onClick={(event) => {
            event.stopPropagation();
            onFavorite(product.id);
          }}
          aria-label={`${favorite ? "Убрать" : "Добавить"} ${product.name} ${favorite ? "из" : "в"} избранное`}
        >
          <Heart fill={favorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="home-product-info">
        <div>
          <Link
            to={`/product/${product.slug}`}
            onClick={(event) => event.stopPropagation()}
          >
            <h3>{product.name}</h3>
          </Link>
          <p>{product.description}</p>
        </div>
        <div className="home-product-buy">
          <span>
            <PriceDisplay product={product} />
            {!isWeightedProduct(product) && <small>{product.unit}</small>}
          </span>
          {needsConfiguration ? (
            <Link
              to={`/product/${product.slug}`}
              onClick={(event) => event.stopPropagation()}
              aria-label={`Выбрать вариант ${product.name}`}
            >
              <Plus />
            </Link>
          ) : (
            <button
              disabled={!product.isAvailable}
              onClick={(event) => {
                event.stopPropagation();
                onAdd(product, product.step || 1);
              }}
              aria-label={`Добавить ${product.name} в корзину`}
            >
              <Plus />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function CarouselDots({
  count,
  active,
  onSelect,
  label,
}: {
  count: number;
  active: number;
  onSelect: (index: number) => void;
  label: string;
}) {
  return (
    <div className="production-dots" aria-label="Навигация по слайдам">
      {Array.from({ length: count }, (_, index) => (
        <button
          type="button"
          key={index}
          className={index === active ? "active" : ""}
          aria-current={index === active ? "true" : undefined}
          aria-label={`${label} ${index + 1}`}
          onClick={() => onSelect(index)}
        />
      ))}
    </div>
  );
}

function PromotionsShowcase({
  data,
  standalone = false,
}: {
  data: Bootstrap;
  standalone?: boolean;
}) {
  const sitePromo = data.promotions?.find((promotion) => promotion.code === "САЙТ" && promotion.type === "percent" && promotion.amount === 10);
  const navigate = useNavigate();
  return (
    <section className={`production-section promotion-showcase${standalone ? " standalone" : ""}`} id="promotions" aria-labelledby={standalone ? "promotions-page-title" : "promotions-title"}>
      <div className="home-container promotion-inner">
        <div className="production-heading">
          <p>● &nbsp; АКЦИИ</p>
          {standalone ? <h1 id="promotions-page-title">Скидка 10% на заказ через сайт</h1> : <h2 id="promotions-title">Скидка 10% на заказ через сайт</h2>}
          <span>Заказывайте любимые блюда на нашем сайте и получайте скидку 10% по промокоду САЙТ.</span>
        </div>
        {sitePromo && <div className="promotion-code-feature" aria-label="Скидка десять процентов по промокоду САЙТ"><strong>−10%</strong><span>Промокод <b>САЙТ</b></span></div>}
        {sitePromo ? <button className="button primary" type="button" onClick={() => { sessionStorage.setItem("shashlik-promo", "САЙТ"); window.dispatchEvent(new Event("shashlik-promo-change")); navigate("/menu"); }}>Получить скидку 10% <ArrowRight aria-hidden="true" /></button> : <p>Предложение временно недоступно.</p>}
        {standalone && <p className="promotion-note">Скидка рассчитывается при оформлении заказа. Условия действующего промокода проверяются перед применением.</p>}
      </div>
    </section>
  );
}

function DeliveryShowcase({ data }: { data: Bootstrap }) {
  const roundClock = data.pickupPoints.some(
    (point) => point.isActive && /круглосуточ|24\s*\/\s*7/i.test(point.hours),
  );
  return (
    <section
      className="production-section delivery-showcase"
      aria-labelledby="delivery-showcase-title"
    >
      <div className="home-container">
        <div className="production-heading">
          <p>● &nbsp; ДОСТАВКА И САМОВЫВОЗ</p>
          <h2 id="delivery-showcase-title">
            Любимые блюда <strong>там, где вам удобно</strong>
          </h2>
          <span>Быстро, горячо и без лишних забот.</span>
        </div>
        <div className="delivery-showcase-grid">
          <article className="delivery-showcase-card courier">
            <img
              src="/assets/cinematic-grill-optimized.jpg"
              alt="Горячие блюда с доставкой"
              width="1672"
              height="941"
              loading="lazy"
            />
            <div>
              <span className="delivery-showcase-icon">
                <Bike />
              </span>
              <h3>Доставка</h3>
              <strong>{data.settings.workHours}</strong>
              <p>
                <b>{money(data.settings.deliveryPrice)}</b> при заказе до{" "}
                {money(data.settings.freeDeliveryFrom)}.<br />
                От {money(data.settings.freeDeliveryFrom)} — бесплатно.
              </p>
              <small>
                {data.settings.deliveryRegions.replace(/\n/g, " · ")}
              </small>
              <Link to="/checkout?delivery=delivery">
                Заказать доставку <ArrowRight />
              </Link>
            </div>
          </article>
          <article className="delivery-showcase-card pickup">
            <img
              src="/assets/home-kiosk-evening.webp"
              alt="Самовывоз из фирменного киоска"
              width="1600"
              height="800"
              loading="lazy"
            />
            <div>
              <span className="delivery-showcase-icon">
                <ShoppingBag />
              </span>
              <h3>Самовывоз</h3>
              <strong>
                {roundClock
                  ? "Есть круглосуточная точка"
                  : data.settings.workHours}
              </strong>
              <p>Выберите удобный действующий киоск при оформлении заказа.</p>
              <small>
                {data.pickupPoints.filter((point) => point.isActive).length}{" "}
                точки доступны для выбора
              </small>
              <Link to="/delivery#kiosks">
                Подробнее о самовывозе <ArrowRight />
              </Link>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function KioskShowcase({ data }: { data: Bootstrap }) {
  const points = data.pickupPoints
    .filter((point) => point.isActive)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  const [active, setActive] = useState(0);
  const [details, setDetails] = useState<PickupPoint | null>(null);
  const touchStart = useRef(0);
  const detailsClose = useRef<HTMLButtonElement>(null);
  const detailsTrigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (active > points.length - 1) setActive(Math.max(points.length - 1, 0));
  }, [active, points.length]);
  const select = (index: number) =>
    setActive(Math.max(0, Math.min(index, points.length - 1)));
  useEffect(() => {
    if (!details) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    detailsClose.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDetails(null);
      if (event.key !== "Tab") return;
      const dialog = detailsClose.current?.closest<HTMLElement>("[role='dialog']");
      const focusable = dialog?.querySelectorAll<HTMLElement>("button, a[href], input, [tabindex]:not([tabindex='-1'])");
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      detailsTrigger.current?.focus();
    };
  }, [details]);
  return (
    <section className="production-section kiosk-showcase" aria-labelledby="kiosk-showcase-title">
      <div className="home-container">
        <div className="production-heading with-action">
          <div>
            <p>● &nbsp; НАШИ КИОСКИ</p>
            <h2 id="kiosk-showcase-title">
              Наши <strong>киоски</strong>
            </h2>
            <span>
              Всегда рядом — выбирайте удобную точку и забирайте заказ без
              ожидания.
            </span>
          </div>
          <Link className="production-outline-cta" to="/delivery#kiosks">
            Все киоски <ArrowRight />
          </Link>
        </div>
        {points.length ? (
          <>
            <div
              className="kiosk-carousel"
              onTouchStart={(event) => {
                touchStart.current = event.touches[0]?.clientX || 0;
              }}
              onTouchEnd={(event) => {
                const delta =
                  (event.changedTouches[0]?.clientX || 0) - touchStart.current;
                if (Math.abs(delta) > 42) select(active + (delta < 0 ? 1 : -1));
              }}
            >
              <div
                className="kiosk-track"
                style={{ "--kiosk-index": active } as CSSProperties}
              >
                {points.map((point, index) => {
                  const routeUrl =
                    point.mapUrl ||
                    `https://yandex.ru/maps/?text=${encodeURIComponent(`Воронеж, ${point.address}`)}`;
                  const roundClock = /круглосуточ|24\s*\/\s*7/i.test(
                    point.hours,
                  );
                  return (
                    <article
                      className={`kiosk-card${index === active ? " active" : ""}`}
                      key={point.id}
                    >
                      <div className="kiosk-card-photo">
                        {point.imageUrl ? <img src={point.imageUrl} alt={`Изображение точки: ${point.address}`} width="1600" height="800" loading="lazy" decoding="async" /> : <div className="kiosk-image-placeholder"><span className="kiosk-placeholder-kicker">ШАШЛЫК ЛАЙК / ВОРОНЕЖ</span><Store aria-hidden="true" /><strong>Ваша точка<br />самовывоза</strong><span>Готовим на углях. Забирайте рядом.</span></div>}
                        <span>
                          {index + 1} / {points.length}
                        </span>
                      </div>
                      <div className="kiosk-card-copy">
                        <b>
                          <Flame /> {point.name || "Шашлык Лайк"}
                        </b>
                        <h3>{point.address}</h3>
                        <p>{point.comment || "Ориентир уточняется"}</p>
                        {point.description && (
                          <div className="kiosk-route">
                            <MapPin />
                            <span>
                              <strong>Как пройти</strong>
                              {point.description}
                            </span>
                          </div>
                        )}
                        <div className="kiosk-meta">
                          <span>
                            <Clock3 />
                            <small>Часы работы</small>
                            <strong>
                              {roundClock
                                ? "Круглосуточно"
                                : point.hours || data.settings.workHours}
                            </strong>
                          </span>
                          <span>
                            <ShoppingBag />
                            <small>Самовывоз</small>
                            <strong>
                              {point.services?.includes("pickup") ||
                              !point.services?.length
                                ? "Доступен"
                                : "Уточняется"}
                            </strong>
                          </span>
                        </div>
                        <a href={routeUrl} target="_blank" rel="noreferrer">
                          {point.mapUrl ? "Показать на карте" : "Найти адрес на карте"} <MapPin />
                        </a>
                        <button type="button" className="kiosk-details-button" onClick={(event) => {
                          detailsTrigger.current = event.currentTarget;
                          setDetails(point);
                        }}>
                          Подробнее о точке <ArrowRight />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
              <button
                type="button"
                className="production-arrow previous"
                onClick={() => select(active - 1)}
                disabled={active === 0}
                aria-label="Предыдущий киоск"
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                className="production-arrow next"
                onClick={() => select(active + 1)}
                disabled={active === points.length - 1}
                aria-label="Следующий киоск"
              >
                <ChevronRight />
              </button>
            </div>
            <CarouselDots
              count={points.length}
              active={active}
              onSelect={select}
              label="Показать киоск"
            />
            {details && createPortal((
              <div className="kiosk-modal-shell" role="presentation" onMouseDown={(event) => {
                if (event.target === event.currentTarget) setDetails(null);
              }}>
                <section className="kiosk-modal" role="dialog" aria-modal="true" aria-labelledby="kiosk-modal-title">
                  <button ref={detailsClose} className="kiosk-modal-close" type="button" onClick={() => setDetails(null)} aria-label="Закрыть подробности">
                    <X />
                  </button>
                  <div className="kiosk-modal-media">{details.imageUrl ? <img src={details.imageUrl} alt="" /> : <div className="kiosk-image-placeholder"><Store aria-hidden="true" /><span>Фото точки пока не добавлено</span></div>}</div>
                  <div className="kiosk-modal-copy">
                    <p className="eyebrow">Шашлык Лайк × ШашлычОК</p>
                    <h3 id="kiosk-modal-title">{details.address}</h3>
                    {(details.description || details.comment) && <p>{details.description || details.comment}</p>}
                    <dl>
                      {details.hours && <div><dt>Режим работы</dt><dd>{details.hours}</dd></div>}
                      {details.phone && <div><dt>Телефон</dt><dd><a href={phoneHref(details.phone)}>{details.phone}</a></dd></div>}
                    </dl>
                    <div className="kiosk-modal-actions">
                      {details.mapUrl && <a className="button primary" href={details.mapUrl} target="_blank" rel="noreferrer">Маршрут <MapPin /></a>}
                      {details.yandexFoodUrl && <a className="button ghost" href={details.yandexFoodUrl} target="_blank" rel="noreferrer">Яндекс Еда</a>}
                      {details.deliveryClubUrl && <a className="button ghost" href={details.deliveryClubUrl} target="_blank" rel="noreferrer">Delivery Club</a>}
                    </div>
                  </div>
                </section>
              </div>
            ), document.body)}
          </>
        ) : (
          <div className="production-empty">
            <MapPin />
            <h3>Активных киосков пока нет</h3>
            <p>Адреса появятся после публикации в админ-панели.</p>
          </div>
        )}
      </div>
    </section>
  );
}

type ProductionPageProps = {
  data: Bootstrap;
  cartCount: number;
  cartTotal: number;
  onCartOpen: () => void;
  activeOrder: TrackingOrder | null;
};

function PromotionsPage(props:ProductionPageProps){return <InformationPage {...props} title="Акции"><OffersEditorial data={props.data}/></InformationPage>;}

function FavoritesPage({data,onAdd,cartCount,cartTotal,onCartOpen,activeOrder}:ProductionPageProps & {onAdd:HomeProps['onAdd']}){
 const {favorites,toggleFavorite}=useFavorites();const products=data.products.filter(p=>p.isActive&&favorites.includes(p.id));return <div><HomeHeader settings={data.settings} cartCount={cartCount} cartTotal={cartTotal} onCartOpen={onCartOpen} activeOrder={activeOrder}/><FavoritesEditorial empty={!products.length}><div className={catalog.grid}>{products.map(product=><ProductCard key={product.id} product={product} data={data} onAdd={onAdd} favorite onFavorite={toggleFavorite}/>)}</div></FavoritesEditorial><HomeFooter settings={data.settings}/></div>;
}

function HomeFooter({ settings }: { settings: Settings }) {
  const { enabled } = useContext(WinterContext);
  const phones = [...new Set([homePrimaryPhone, formatRussianPhone(settings.phone)].filter(Boolean))];
  const channels = [...new Set([settings.telegramBrand, settings.telegramOrders].filter(Boolean))];
  return <footer className={editionTokens.scope + " " + storefront.footer} data-surface="inverse">
    <div className={storefront.foot}>
      <div><Link to="/" aria-label="На главную"><EditionLogo winter={enabled}/></Link>
        <strong>Шашлык Лайк × ШашлычОК</strong><small>© {new Date().getFullYear()} · Воронеж</small></div>
      <nav aria-label="Разделы сайта"><Link to="/profile">Профиль и заказы</Link><Link to="/new-year">Новогодний предзаказ</Link><Link to="/menu">Меню</Link><Link to="/promotions">Акции</Link>
        <Link to="/delivery">Доставка и самовывоз</Link><Link to="/favorites">Избранное</Link>
        <Link to="/about">О нас</Link><Link to="/contacts">Контакты</Link></nav>
      <div><strong>Вопросы о заказе</strong>
        {phones.map(phone => <a key={phone} href={phoneHref(phone)}>{phone}</a>)}
        {settings.workHours && <small>{settings.workHours}</small>}
        {channels.map(channel => <a key={channel} href={`https://t.me/${channel.replace(/^@/, "")}`}>{channel}</a>)}</div>
    </div>
  </footer>;
}

function CategoryBand({ categories }: { categories: Category[] }) {
  return (
    <section className="section categories">
      <SectionHead title="ЧТО БУДЕМ ЗАКАЗЫВАТЬ?" text="" />
      <div className="category-grid">
        {categories.map((category) => (
          <Link
            key={category.id}
            to={`/menu?category=${category.id}`}
            className="category-tile"
          >
            <span>{category.name}</span>
            <strong>{category.minPrice}</strong>
          </Link>
        ))}
      </div>
    </section>
  );
}

export type MenuProps = {
  data: Bootstrap;
  onAdd: (
    product: Product,
    quantity: number,
    option?: string,
    addons?: string[],
    modifiers?: ModifierSelection[],
    onionChoice?: "with" | "without" | "",
  ) => void;
  cartCount: number;
  cartTotal: number;
  onCartOpen: () => void;
  activeOrder: TrackingOrder | null;
};

type MenuSort = "default" | "price-asc" | "price-desc" | "name";
type MenuView = "grid" | "list";

function Menu({
  data,
  onAdd,
  cartCount,
  cartTotal,
  onCartOpen,
  activeOrder,
}: MenuProps) {
  const { enabled: winter } = useContext(WinterContext);
  const [params, setParams] = useSearchParams();
  const active = params.get("category") || "all";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<MenuSort>("default");
  const [view, setView] = useState<MenuView>("grid");
  const { favorites, toggleFavorite } = useFavorites();
  const activeProducts = data.products.filter((product) => product.isActive);
  const normalizedQuery = query.trim().toLocaleLowerCase("ru");
  const searchedProducts = activeProducts.filter(
    (product) =>
      !normalizedQuery ||
      `${product.name} ${product.description}`
        .toLocaleLowerCase("ru")
        .includes(normalizedQuery),
  );
  const sortedProducts = [...searchedProducts].sort((a, b) => {
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    if (sort === "name") return a.name.localeCompare(b.name, "ru");
    return a.sortOrder - b.sortOrder;
  });
  const categories = data.categories.filter(category => category.isActive !== false);
  const visibleCategories =
    active === "all"
      ? categories
      : categories.filter((category) => category.id === active);

  useEffect(() => {
    if (active !== "all") trackEvent("category_view", { categoryId: active });
  }, [active]);

  const strip = useRef<HTMLDivElement>(null);
  const [snow, setSnow] = useSnowPreference();
  useEffect(() => {
    const row = strip.current;
    const tab = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !tab) return;
    const reveal = () => {
      const bounds = row.getBoundingClientRect();
      const item = tab.getBoundingClientRect();
      if (item.left < bounds.left || item.right > bounds.right)
        row.scrollLeft += item.left - bounds.left - (row.clientWidth - tab.offsetWidth) / 2;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(row);
    return () => observer.disconnect();
  }, [active]);
  const chooseCategory = (id: string) => {
    setParams(id === "all" ? {} : {category: id}, {preventScrollReset:true});
    if (strip.current && strip.current.getBoundingClientRect().top < 100)
      window.requestAnimationFrame(() => document.getElementById("catalog-results")?.scrollIntoView({block:"start"}));
  };
  const results = visibleCategories.map(category => ({category, items: sortedProducts.filter(p => p.categoryId === category.id)}))
    .filter(group => group.items.length);
  return <div>
    <HomeHeader settings={data.settings} cartCount={cartCount} cartTotal={cartTotal} onCartOpen={onCartOpen} activeOrder={activeOrder}/>
    <main className={editionTokens.scope + " " + catalog.shop} data-catalog="">
      <div className={catalog.wrap}>
        <div className={catalog.intro}><div><div className={catalog.menuTitle}><h1>Меню</h1>
          {winter && <><span className={catalog.flurry} aria-hidden="true"><WinterSnow winter quiet/></span><Switch label="Снег" checked={snow} onChange={e => setSnow(e.target.checked)}/></>}</div>
          <p>Выберите блюда для доставки или самовывоза.</p></div>
          <div className={catalog.tools}>
            <label className={catalog.search}><Search size={19}/><input aria-label="Поиск блюда" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Найти блюдо"/></label>
            <label className={catalog.sort}><SlidersHorizontal aria-hidden="true" size={19}/>
              <select aria-label="Сортировка" value={sort} onChange={e => setSort(e.target.value as MenuSort)}>
                <option value="default">По умолчанию</option><option value="price-asc">Сначала дешевле</option><option value="price-desc">Сначала дороже</option><option value="name">По названию</option>
              </select></label>
            <div className={catalog.view} role="group" aria-label="Вид каталога">{(["grid","list"] as const).map(mode =>
              <button type="button" key={mode} aria-pressed={mode === view} aria-label={mode === "grid" ? "Показывать сеткой" : "Показывать списком"} onClick={() => setView(mode)}>{mode === "grid" ? <Grid2X2 size={18}/> : <List size={19}/>}</button>
            )}</div></div>
        </div>
        <PreorderPromo compact />
        <nav className={catalog.rail} aria-label="Категории меню"><div className={catalog.tabs} ref={strip}>
          <CategoryTab selected={active === "all"} onClick={() => chooseCategory("all")}>Всё меню</CategoryTab>
          {categories.map(c => <CategoryTab key={c.id} selected={active === c.id} onClick={() => chooseCategory(c.id)}>{c.name}</CategoryTab>)}
        </div></nav>
        <div id="catalog-results" className={catalog.results}>
        {results.map(({category,items}, groupIndex) => <section className={catalog.section} key={category.id} data-menu-section={category.id}>
          <h2>{category.name} <small aria-label={`Позиций: ${items.length}`}>{items.length}</small></h2>
          <div className={catalog.grid} data-view={view}>{items.map((product,index) => <ProductCard key={product.id}
            product={product} data={data} priority={groupIndex === 0 && index < 2} favorite={favorites.includes(product.id)} onFavorite={toggleFavorite} onAdd={onAdd}/>)}</div>
        </section>)}
        {!results.length && <section className={catalog.empty} role="status"><h2>{normalizedQuery ? "Блюд не найдено" : "В этой категории пока пусто"}</h2>
          {normalizedQuery && <p>Попробуйте другое название или откройте всё меню.</p>}
          <CatalogButton variant="secondary" onClick={() => {setQuery("");chooseCategory("all")}}>Показать всё меню</CatalogButton></section>}</div>
      </div>
    </main><HomeFooter settings={data.settings}/>
  </div>;
}

function ProductCard(props: Omit<Parameters<typeof CatalogCard>[0], "onConfigure">) {
  return <CatalogCard {...props} onConfigure={id => trackEvent("product_view", { productId: id })} />;
}

function ProductPage({
  data,
  onAdd,
  cartCount,
  cartTotal,
  onCartOpen,
  activeOrder,
}: {
  data: Bootstrap;
  onAdd: (
    product: Product,
    quantity: number,
    option?: string,
    addons?: string[],
    modifiers?: ModifierSelection[],
    onionChoice?: "with" | "without" | "",
  ) => void;
  cartCount: number;
  cartTotal: number;
  onCartOpen: () => void;
  activeOrder: TrackingOrder | null;
}) {
  const { slug = "" } = useParams();
  const product = data.products.find(
    (item) => item.slug === slug && item.isActive,
  );
  const { favorites, toggleFavorite } = useFavorites();
  const [activeImage, setActiveImage] = useState(0);
  const galleryTouch = useRef(0);
  useEffect(() => {
    setActiveImage(0);
    if (product)
      trackEvent("product_view", {
        productId: product.id,
        categoryId: product.categoryId,
      });
  }, [product?.id]);
  if (!product)
    return (
      <SystemState
        title="Товар не найден"
        text="Возможно, он временно отключён или удалён из меню."
      />
    );
  const images = Array.from(
    new Set([productDisplayImage(product), ...(product.images || []), product.imageUrl].filter(Boolean)),
  );
  const related = data.products
    .filter(
      (item) =>
        item.id !== product.id &&
        item.categoryId === product.categoryId &&
        item.isActive,
    )
    .slice(0, 4);
  const suggestedSides = data.products.filter((item) => item.isActive && item.isAvailable && item.categoryId === "sauces" && item.id !== product.id).slice(0, 3);
  const selectImage = (index: number) =>
    setActiveImage(Math.max(0, Math.min(index, images.length - 1)));
  return (
    <div>
      <HomeHeader settings={data.settings} cartCount={cartCount} cartTotal={cartTotal} onCartOpen={onCartOpen} activeOrder={activeOrder} />
      <main className={editionTokens.scope + " " + catalog.shop} data-product-detail="">
        <div className={catalog.wrap}>
        <nav className={catalog.crumb} aria-label="Хлебные крошки"><Link to="/menu"><ArrowLeft size={16}/> Всё меню</Link>
          <Link to={`/menu?category=${encodeURIComponent(product.categoryId)}`}>{data.categories.find(c => c.id === product.categoryId)?.name}</Link></nav>
        <section className={catalog.detail}>
          <div className={catalog.gallery}>
            <div
              className={catalog.galleryMedia}
              onTouchStart={(event) => {
                galleryTouch.current = event.touches[0]?.clientX || 0;
              }}
              onTouchEnd={(event) => {
                const delta =
                  (event.changedTouches[0]?.clientX || 0) -
                  galleryTouch.current;
                if (Math.abs(delta) > 42)
                  selectImage(activeImage + (delta < 0 ? 1 : -1));
              }}
            >
              <ProductPhoto sizes="(max-width: 700px) 96vw, (max-width: 1440px) 50vw, 640px"
                src={images[activeImage] || "/assets/placeholder.svg"}
                alt={`${product.name}, фото ${activeImage + 1}`}
                width="960"
                height="720"
              />

              <button
                type="button"
                className={catalog.favorite}
                aria-pressed={favorites.includes(product.id)}
                aria-label={
                  favorites.includes(product.id)
                    ? "Убрать из избранного"
                    : "Добавить в избранное"
                }
                onClick={() => toggleFavorite(product.id)}
              >
                <Heart
                  fill={
                    favorites.includes(product.id) ? "currentColor" : "none"
                  }
                />
              </button>
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    className={catalog.previous}
                    onClick={() => selectImage(activeImage - 1)}
                    disabled={activeImage === 0}
                    aria-label="Предыдущее фото"
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    type="button"
                    className={catalog.next}
                    onClick={() => selectImage(activeImage + 1)}
                    disabled={activeImage === images.length - 1}
                    aria-label="Следующее фото"
                  >
                    <ChevronRight />
                  </button>
                </>
              )}
            </div>
            <div className={catalog.photoCaption}><span>Ваш выбор. Ваша порция.</span><span>{unitPriceLabel(product)}</span></div>
            {images.length > 1 && (
              <div
                className={catalog.thumbs}
                aria-label="Фотографии товара"
              >
                {images.map((image, index) => (
                  <button
                    type="button"
                    className={index === activeImage ? "active" : ""}
                    key={`${image}-${index}`}
                    onClick={() => setActiveImage(index)}
                    aria-label={`Показать фото ${index + 1}`}
                    aria-current={index === activeImage ? "true" : undefined}
                  >
                    <ProductPhoto sizes="72px"
                      src={image}
                      alt=""
                      width="160"
                      height="120"
                      loading={index > 3 ? "lazy" : "eager"}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className={catalog.detailCopy}>
            <p className={catalog.detailLabel}>{data.categories.find(c=>c.id===product.categoryId)?.name}</p>
            <h1>{product.name}</h1>
            {product.description && <p>{product.description}</p>}
            {product.components?.length ? <details open><summary>В составе сета</summary><ul>{product.components.map(component => {
              const item = data.products.find(p => p.id === component.productId);
              return item && <li key={item.id}>{item.name} · {formatQuantity(item, component.quantity)}</li>;
            })}</ul></details> : null}
            <ProductConfiguration key={product.id} product={product} data={data} onAdd={onAdd}/>
          </div>
        </section>
        {[{title:"Дополните заказ", items:suggestedSides}, {title:"Из этой категории", items:related}].map(({title, items}) => items.length > 0 && <section className={catalog.section} key={title}>
          <h2>{title}</h2><div className={catalog.grid}>{items.map(item =>
            <ProductCard key={item.id} product={item} data={data} onAdd={onAdd} favorite={favorites.includes(item.id)} onFavorite={toggleFavorite} />
          )}</div></section>)}
        </div>
      </main>
      <HomeFooter settings={data.settings} />
    </div>
  );
}

function CartDrawer({
  data,
  cart,
  open,
  onClose,
}: {
  data: Bootstrap;
  cart: ReturnType<typeof useCart>;
  open: boolean;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const positions = cart.detailed.length;
  const positionForm = new Intl.PluralRules("ru").select(positions);
  const positionLabel = positionForm === "one" ? "позиция" : positionForm === "few" ? "позиции" : "позиций";
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!open) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const drawer = closeRef.current?.closest<HTMLElement>(".cart-drawer");
      const focusable = drawer
        ? Array.from(
            drawer.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((element) => !element.hasAttribute("hidden"))
        : [];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0)
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    document.addEventListener("keydown", handleKeyDown);
    window.setTimeout(() => closeRef.current?.focus(), 0);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div
      className={`drawer-shell ${editionTokens.winterPalette}`}
      role="dialog"
      aria-modal="true"
      aria-label="Корзина"
    >
      <button
        className="drawer-backdrop"
        onClick={onClose}
        aria-label="Закрыть корзину"
      />
      <aside className="cart-drawer">
        <header className="cart-drawer-header">
          <div className="cart-drawer-heading"><ShoppingBag aria-hidden="true" /><h2>Корзина</h2>{positions > 0 && <span>{positions} {positionLabel}</span>}</div>
          <p>{positions ? "Отличный выбор! Осталось оформить заказ." : "Здесь появятся выбранные блюда."}</p>
        </header>
        <button
          ref={closeRef}
          className="close"
          onClick={onClose}
          aria-label="Закрыть"
        >
          <X />
        </button>
        <CartContent data={data} cart={cart} compact onCheckout={onClose} />
      </aside>
    </div>
  );
}

type CommercePageProps = {
  data: Bootstrap;
  cart: ReturnType<typeof useCart>;
  onCartOpen: () => void;
  activeOrder: TrackingOrder | null;
};

function CartPage({ data, cart, onCartOpen, activeOrder }: CommercePageProps) {
  useEffect(() => trackEvent("cart_opened", { value: cart.subtotal }), []);
  return (
    <div className={`home-shell commerce-shell ${editionTokens.scope} ${storefront.commerce}`}>
      <HomeHeader
        settings={data.settings}
        cartCount={cart.count}
        cartTotal={cart.subtotal}
        onCartOpen={onCartOpen}
        activeOrder={activeOrder}
      />
      <main className="cart-page">
        <div className="cart-page-shell home-container">
          <div className="cart-page-intro">
            <Link className="cart-page-close" to="/menu" aria-label="Закрыть корзину и вернуться в меню">
              <ArrowLeft aria-hidden="true" />
              <span>Продолжить покупки</span>
            </Link>
            <p>{cart.detailed.length ? "Ваш заказ" : "Корзина"}</p>
            <h1>{cart.detailed.length ? "Почти готово" : "Вкус начинается здесь"}</h1>
            <span>
              {cart.detailed.length
                ? "Проверьте состав заказа — количество и дополнения можно изменить перед оформлением."
                : "Выберите любимые блюда в меню — мы аккуратно соберём заказ здесь."}
            </span>
          </div>
          <section
            className="cart-page-panel"
            aria-labelledby="cart-page-title"
          >
          <CartContent data={data} cart={cart} titleId="cart-page-title" />
          </section>
        </div>
      </main>
      <HomeFooter settings={data.settings} />
    </div>
  );
}

function CartContent({
  data,
  cart,
  compact = false,
  onCheckout,
  titleId,
  checkoutSummary = false,
  checkoutQuote,
}: {
  data: Bootstrap;
  cart: ReturnType<typeof useCart>;
  compact?: boolean;
  onCheckout?: () => void;
  titleId?: string;
  checkoutSummary?: boolean;
  checkoutQuote?: { discount: number; total: number; deliveryPrice: number } | null;
}) {
  const [editing, setEditing] = useState<CartItem | null>(null);
  const editProduct = editing && data.products.find(product => product.id === editing.productId);
  const [promoDraft, setPromoDraft] = useState(cart.promoCode);
  const promoInputId = checkoutSummary ? "checkout-promo-code" : compact ? "drawer-promo-code" : "cart-promo-code";
  const promoControls = checkoutSummary
    ? <div className="cart-promo"><label htmlFor={promoInputId}>Промокод</label><div><input id={promoInputId} value={promoDraft} onChange={(event) => setPromoDraft(event.target.value)} autoComplete="off" placeholder="Введите код" /><button type="button" onClick={() => cart.applyPromoCode(promoDraft)}>Применить</button></div>{cart.promoQuote && <p role="status">Промокод {cart.promoQuote.code} применён. Скидка {money(cart.promoQuote.discount)}. <button type="button" onClick={() => { cart.applyPromoCode(""); setPromoDraft(""); }}>Убрать</button></p>}{cart.promoError && <p className="cart-promo-error" role="alert">{cart.promoError}</p>}</div>
    : <form className="cart-promo" onSubmit={(event) => { event.preventDefault(); cart.applyPromoCode(promoDraft); }}><label htmlFor={promoInputId}>Промокод</label><div><input id={promoInputId} value={promoDraft} onChange={(event) => setPromoDraft(event.target.value)} autoComplete="off" placeholder="Введите код" /><button type="submit">Применить</button></div>{cart.promoQuote && <p role="status">Промокод {cart.promoQuote.code} применён. Скидка {money(cart.promoQuote.discount)}. <button type="button" onClick={() => { cart.applyPromoCode(""); setPromoDraft(""); }}>Убрать</button></p>}{cart.promoError && <p className="cart-promo-error" role="alert">{cart.promoError}</p>}</form>;
  const crossSell = data.products
    .filter((product) =>
      product.isActive && product.isAvailable &&
      ["flatbread", "garlic-sauce", "shippi", "tomato-sauce"].includes(
        product.id,
      ),
    )
    .slice(0, 3);
  if (!cart.detailed.length) return <CartEmpty compact={compact} onChoose={onCheckout}/>;
  const cartRows = (
    <div className="cart-items">
      {cart.detailed.map((item, index) => (
        <article key={`${item.productId}-${index}`} className={cartLine.row} data-cart-item={item.productId}>
          <div className={cartLine.photo}>{productDisplayImage(item.product).includes('placeholder')?<span><Flame size={25}/><small>Фото скоро</small></span>:<ProductPhoto src={productDisplayImage(item.product)} sizes="100px" width={100} height={84} loading="lazy" alt=""/>}</div>
          <div className={cartLine.details}>
            <strong>{item.product.name}</strong>
            {item.option && <small>{item.option}</small>}
            {item.addons.length ? (
              <small>{item.addons.map((addon) => addon.name).join(", ")}</small>
            ) : null}
            {supportsOnionChoice(item.product) && <small>{item.onionChoice === "with" ? "С луком" : "Без лука"}</small>}
            {item.modifiers.length ? <small>{item.modifiers.flatMap((selection) => selection.options.map((option) => `${selection.group.name}: ${option.name}`)).join(" · ")}</small> : null}
            {!checkoutSummary && item.product.isAvailable && <button type="button" className={storefront.edit}
              onClick={() => setEditing(item.original)}>Изменить состав</button>}
          </div>
          <div className={cartLine.controls}>
            <Quantity className={cartLine.quantity}
              value={item.quantity}
              step={item.product.step || 1}
              displayValue={formatQuantity(item.product, item.quantity)}
              onChange={(value) => cart.update(index, value)}
            />
            <strong>{money(item.lineTotal)}</strong>
            <button
              type="button"
              onClick={() => cart.remove(index)}
              aria-label={`Удалить ${item.product.name}`}
            >
              <Trash2 aria-hidden="true" />
              <span>Удалить</span>
            </button>
          </div>
        </article>
      ))}
      {editing && editProduct && <ProductDialog product={editProduct} data={data} initial={editing}
        close={() => setEditing(null)}
        onAdd={(product, quantity, option, addons = [], modifiers, onionChoice) =>
          cart.replaceItem(editing, { productId: product.id, quantity, option, addons, modifiers, onionChoice })}/>}
    </div>
  );
  const crossSellBlock = crossSell.length > 0 && (
    <div className="cross-sell">
      <div className="cross-sell-heading">
        <div>
          <small>{compact ? "Дополните вкус" : "Можно добавить"}</small>
          <h2>{compact ? "Добавить к заказу?" : "К заказу"}</h2>
        </div>
        <span>{crossSell.length} варианта</span>
      </div>
      <div className="cross-sell-list">
        {crossSell.map((product) => (
          <button
            type="button"
            key={product.id}
            onClick={() => cart.add(product, product.step || 1)}
            aria-label={`Добавить ${product.name} за ${money(product.price)}`}
          >
            <img src={productDisplayImage(product)} alt="" />
            <span>{product.name}</span>
            <strong>+ {money(product.price)}</strong>
            <span className="cross-sell-add" aria-hidden="true"><Plus /></span>
          </button>
        ))}
      </div>
    </div>
  );

  if (!compact && !checkoutSummary) {
    return (
      <div className="cart cart-page-cart">
        <div className="cart-heading">
          <div>
            <p>Состав заказа</p>
            <h2 id={titleId}>Состав корзины</h2>
          </div>
          <span className="cart-heading-count">{cart.detailed.length}</span>
        </div>
        <div className="cart-page-layout">
          <div className="cart-page-main">
            {cartRows}
            <DeliveryProgress subtotal={cart.subtotal} settings={data.settings} />
            {crossSellBlock}
          </div>
          <aside className="cart-page-summary" aria-label="Итого по заказу">
            <div className="cart-summary-heading">
              <span>Итого</span>
              <strong>{money(cart.promoQuote?.total ?? cart.total)}</strong>
              <small>Оплата при получении</small>
            </div>
            {promoControls}
            <Totals
              subtotal={cart.subtotal}
              deliveryPrice={cart.deliveryPrice}
              discount={cart.promoQuote?.discount || 0}
              total={cart.promoQuote?.total ?? cart.total}
            />
            <Link className="button primary full" to="/checkout" onClick={onCheckout}>
              Перейти к оформлению <ArrowRight aria-hidden="true" />
            </Link>
            <p className="cart-security">
              <ShieldCheck aria-hidden="true" /> Данные используются только для оформления заказа.
            </p>
          </aside>
        </div>
      </div>
    );
  }
  return (
    <div className={compact ? "cart compact" : "cart"}>
      {!compact && (
        <div className="cart-heading">
          <div>
            <h1 id={titleId}>ВАШ ЗАКАЗ</h1>
            <p>
              {cart.detailed.length} поз. · {money(cart.subtotal)}
            </p>
          </div>
          <ShoppingBag aria-hidden="true" />
        </div>
      )}
      {cartRows}
      {!checkoutSummary && (
        <DeliveryProgress subtotal={cart.subtotal} settings={data.settings} />
      )}
      {crossSellBlock}
      {promoControls}
      <Totals
        subtotal={cart.subtotal}
        deliveryPrice={checkoutSummary ? (checkoutQuote?.deliveryPrice ?? cart.deliveryPrice) : cart.deliveryPrice}
        discount={checkoutSummary ? (checkoutQuote?.discount || 0) : (cart.promoQuote?.discount || 0)}
        total={checkoutSummary ? (checkoutQuote?.total ?? cart.total) : (cart.promoQuote?.total ?? cart.total)}
      />
      {!checkoutSummary && (
        <Link
          className="button primary full"
          to="/checkout"
          onClick={onCheckout}
        >
          ОФОРМИТЬ ЗАКАЗ →
        </Link>
      )}
      {!checkoutSummary && (
        <p className="cart-security">
          <ShieldCheck aria-hidden="true" /> Ваши данные используются только для
          оформления заказа.
        </p>
      )}
    </div>
  );
}

function DeliveryProgress({
  subtotal,
  settings,
}: {
  subtotal: number;
  settings: Settings;
}) {
  const remaining = Math.max(settings.freeDeliveryFrom - subtotal, 0);
  const progress = Math.min((subtotal / settings.freeDeliveryFrom) * 100, 100);
  return (
    <div className="delivery-progress">
      <div className="delivery-progress-heading">
        <Bike aria-hidden="true" />
        <strong>
          {remaining
            ? `До бесплатной доставки осталось ${money(remaining)}`
            : "Доставка бесплатно"}
        </strong>
      </div>
      <div>
        <span style={{ width: `${progress}%` }} />
      </div>
      <small>
        {money(subtotal)} / {money(settings.freeDeliveryFrom)} · порог считается до скидки
      </small>
    </div>
  );
}

function Totals({
  subtotal,
  deliveryPrice,
  discount = 0,
  total,
}: {
  subtotal: number;
  deliveryPrice: number;
  discount?: number;
  total: number;
}) {
  return (
    <div className="totals">
      <p>
        <span>Сумма товаров</span>
        <strong>{money(subtotal)}</strong>
      </p>
      <p>
        <span>Доставка</span>
        <strong>{deliveryPrice ? money(deliveryPrice) : "Бесплатно"}</strong>
      </p>
      {discount > 0 && <p><span>Скидка</span><strong>−{money(discount)}</strong></p>}
      <p>
        <span>Итого</span>
        <strong>{money(total)}</strong>
      </p>
    </div>
  );
}

function Checkout({ data, cart, onCartOpen, activeOrder }: CommercePageProps) {
  const orderMode = useContext(OrderModeContext);
  const isPreorder = orderMode.mode === "new_year";
  const navigate = useNavigate();
  const pendingOrder = useRef<{ key: string; body: string } | null>(null);
  const submitting = useRef(false);
  const [checkoutQuote, setCheckoutQuote] = useState<{ discount: number; total: number; deliveryPrice: number } | null>(null);
  const [deliveryType, setDeliveryType] = useState<"delivery" | "pickup">(
    isPreorder ? orderMode.fulfillment : "delivery",
  );
  const [paymentMethod, setPaymentMethod] = useState<
    "CARD_ON_DELIVERY" | "TRANSFER_ON_DELIVERY" | "CASH_ON_DELIVERY"
  >("CARD_ON_DELIVERY");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [addressState, setAddressState] = useState<{
    status: "idle" | "checking" | "valid" | "invalid";
    message: string;
  }>({ status: "idle", message: "" });
  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    address: "",
    apartment: "",
    entrance: "",
    floor: "",
    intercom: "",
    pickupPointId: isPreorder ? orderMode.pickupPointId : "",
    comment: "",
  });

  useEffect(() => { trackEvent("checkout_started", { value: cart.total }); trackEvent("begin_checkout", { value: cart.total, orderType: orderMode.mode }); }, []);
  useEffect(()=>{if(isPreorder){orderMode.setFulfillment(deliveryType);orderMode.setPickupPointId(form.pickupPointId);}},[isPreorder,deliveryType,form.pickupPointId]);
  useEffect(() => { let active=true; void apiFetch('/api/customer/session',{credentials:'include'}).then(r=>r.json()).then(session=>{if(active&&session.authenticated&&session.profile)setForm(current=>({...current,customerName:current.customerName||session.profile.name,phone:current.phone||formatRussianPhone(session.profile.phone)}));}).catch(()=>undefined);return()=>{active=false;}; }, []);
  useEffect(() => {
    if (deliveryType === "delivery" || !cart.promoCode || !cart.items.length) { setCheckoutQuote(null); return; }
    setCheckoutQuote(null);
    let active = true;
    const controller = new AbortController();
    apiFetch("/api/promotions/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: cart.items, deliveryType, promoCode: cart.promoCode }), signal: controller.signal })
      .then(async (response) => { const quote = await response.json(); if (active) setCheckoutQuote(response.ok ? quote : null); })
      .catch(() => { if (active) setCheckoutQuote(null); });
    return () => { active = false; controller.abort(); };
  }, [cart.items, cart.promoCode, deliveryType]);

  async function validateAddress() {
    if (!form.address.trim()) return false;
    setAddressState({ status: "checking", message: "Проверяем адрес..." });
    try {
      const response = await apiFetch("/api/address/validate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address: form.address }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setAddressState({
          status: "invalid",
          message: payload.error || "Не удалось проверить адрес",
        });
        return false;
      }
      setForm((current) => ({
        ...current,
        address: payload.address.formattedAddress,
      }));
      setAddressState({
        status: "valid",
        message: "Адрес найден, доставка доступна",
      });
      trackEvent("address_selected");
      return true;
    } catch {
      setAddressState({
        status: "invalid",
        message: "Сервис проверки недоступен. Проверьте адрес и повторите.",
      });
      return false;
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    if (isPreorder && !orderMode.availability.slots.some(slot => slot.id === orderMode.selected?.id && slot[deliveryType])) {
      setError("Выберите доступную дату и время предзаказа.");
      setBusy(false); submitting.current = false; void orderMode.refresh(); return;
    }
    if (cart.subtotal < data.settings.minOrderAmount) {
      setError(`Минимальная сумма заказа — ${money(data.settings.minOrderAmount)}.`);
      setBusy(false);
      submitting.current = false;
      return;
    }
    if (cart.subtotal > data.settings.maxOrderAmount) {
      setError(`Максимальная сумма заказа — ${money(data.settings.maxOrderAmount)}.`);
      setBusy(false);
      submitting.current = false;
      return;
    }
    const normalizedPhone = normalizeRussianPhone(form.phone);
    if (!normalizedPhone) {
      setError("Укажите российский номер телефона: +7 (900) 000-00-00.");
      setBusy(false);
      submitting.current = false;
      return;
    }
    if (deliveryType === "delivery" && addressState.status !== "valid") {
      const valid = await validateAddress();
      if (!valid) {
        setError("Уточните адрес в зоне доставки перед оформлением заказа.");
        setBusy(false);
        submitting.current = false;
        return;
      }
    }
    const pickupPoint = data.pickupPoints.find(
      (point) => point.id === form.pickupPointId,
    );
    const payload = {
      ...form,
      phone: normalizedPhone,
      deliveryType,
      paymentMethod,
      promoCode: cart.promoCode,
      pickupPointName: pickupPoint?.name || "",
      attribution: captureAttribution(),
      analyticsSessionId: analyticsSessionId(),
      items: cart.items,
      orderType: orderMode.mode,
      ...(isPreorder ? { preorderSlotId: orderMode.selected?.id } : {}),
    };
    const body = JSON.stringify(payload);
    if (!pendingOrder.current || pendingOrder.current.body !== body) {
      pendingOrder.current = { key: crypto.randomUUID(), body };
    }
    try {
      if(isPreorder)trackEvent("preorder_submit",{orderType:"new_year"});
      const response = await apiFetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json", "Idempotency-Key": pendingOrder.current.key },
        body: pendingOrder.current.body,
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message =
          json.error ||
          "Не удалось отправить заказ. Попробуйте ещё раз или свяжитесь с нами в Telegram.";
        setError(message);
        if (isPreorder) { trackEvent("preorder_error", { errorCode: json.code || `http_${response.status}` }); void orderMode.refresh(); }
        trackEvent("checkout_error", {
          errorCode: json.code || `http_${response.status}`,
        });
        return;
      }
      localStorage.setItem("last-order", JSON.stringify({ ...json.order, ...(isPreorder && orderMode.selected ? { orderType: "new_year", scheduledDate: orderMode.selected.date, scheduledTime: orderMode.selected.startTime, scheduledEndTime: orderMode.selected.endTime } : {}) }));
      try {
        const recent = JSON.parse(
          localStorage.getItem("recentOrders") || "[]",
        ) as Array<{ orderNumber: string; trackingToken: string }>;
        localStorage.setItem(
          "recentOrders",
          JSON.stringify(
            [
              json.order,
              ...recent.filter(
                (item) => item.trackingToken !== json.order.trackingToken,
              ),
            ].slice(0, 5),
          ),
        );
      } catch {
        localStorage.setItem("recentOrders", JSON.stringify([json.order]));
      }
      setActiveOrderToken(json.order.trackingToken);
      pendingOrder.current = null;
      cart.clear();
      if (isPreorder) { orderMode.setMode("regular"); orderMode.select(null); }
      navigate("/order-success");
    } catch {
      setError(
        "Нет связи с сервером. Проверьте интернет: корзина сохранена, можно повторить отправку.",
      );
      trackEvent("checkout_error", { errorCode: "network" });
      if (isPreorder) trackEvent("preorder_error", { errorCode: "network" });
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  }

  if (!cart.detailed.length)
    return (
      <CartPage
        data={data}
        cart={cart}
        onCartOpen={onCartOpen}
        activeOrder={activeOrder}
      />
    );

  const appliedQuote = deliveryType === "delivery" ? cart.promoQuote : checkoutQuote;
  const visibleQuote = appliedQuote ?? (deliveryType === "pickup"
    ? { discount: 0, deliveryPrice: 0, total: cart.subtotal }
    : null);

  return (
    <div className={`home-shell commerce-shell ${editionTokens.scope} ${storefront.commerce}`}>
      <HomeHeader
        settings={data.settings}
        cartCount={cart.count}
        cartTotal={cart.subtotal}
        onCartOpen={onCartOpen}
        activeOrder={activeOrder}
      />
      <main className="checkout-page">
        <div className="home-container checkout-wrap">
          <Link className="checkout-back" to="/cart">
            <ArrowLeft aria-hidden="true" /> Вернуться в корзину
          </Link>
          <div className="page-head">

            <h1>
              Оформление <strong>заказа</strong>
            </h1>
            <span>
              Заполните данные для доставки или самовывоза. Оплата производится
              при получении.
            </span>
          </div>
          <form className="checkout-grid" onSubmit={submit}>
            <div className="form-panel checkout-form-card">
              <section className="checkout-step order-mode-options"><h2>Когда получить заказ</h2><div className="segmented"><button type="button" aria-pressed={!isPreorder} onClick={()=>orderMode.setMode("regular")}>Обычный заказ</button><button type="button" aria-pressed={isPreorder} onClick={orderMode.start}>Предзаказ на дату</button></div></section>
              {isPreorder && <section className="checkout-step"><SlotPicker fulfillment={deliveryType} points={data.pickupPoints} showPoint={false}/></section>}
              <section className="checkout-step checkout-step-fulfillment" aria-labelledby="checkout-fulfillment-title">
              <h2 id="checkout-fulfillment-title">Способ получения</h2>
              <div className="segmented checkout-fulfillment-options">
                <button
                  type="button"
                  className={deliveryType === "delivery" ? "active" : ""}
                  aria-pressed={deliveryType === "delivery"}
                  onClick={() => {
                    if (deliveryType !== "delivery") trackEvent("fulfillment_selected", { fulfillmentType: "delivery" });
                    setDeliveryType("delivery");
                  }}
                >
                  <Bike aria-hidden="true" /><span><strong>Доставка</strong><small>Привезём к вам домой</small></span><Check className="checkout-option-check" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={deliveryType === "pickup" ? "active" : ""}
                  aria-pressed={deliveryType === "pickup"}
                  onClick={() => {
                    if (deliveryType !== "pickup") trackEvent("fulfillment_selected", { fulfillmentType: "pickup" });
                    setDeliveryType("pickup");
                  }}
                >
                  <Store aria-hidden="true" /><span><strong>Самовывоз</strong><small>Заберу в киоске</small></span><Check className="checkout-option-check" aria-hidden="true" />
                </button>
              </div>
              </section>
              <section className="checkout-step checkout-step-address" aria-labelledby="checkout-address-title">
                <h2 id="checkout-address-title">{deliveryType === "delivery" ? "Адрес доставки" : "Точка самовывоза"}</h2>
              {deliveryType === "delivery" ? (
                <>
                  <label>
                    Адрес
                    <span className="checkout-input-wrap">
                    <MapPin aria-hidden="true" />
                    <input
                      required
                      autoComplete="street-address"
                      value={form.address}
                      onChange={(event) => {
                        setForm(current=>({...current, address: event.target.value }));
                        setAddressState({ status: "idle", message: "" });
                      }}
                      onBlur={() => void validateAddress()}
                      placeholder="Улица и номер дома"
                      aria-describedby="address-help address-result"
                      aria-invalid={addressState.status === "invalid"}
                    />
                    </span>
                    <small className="field-hint" id="address-help">
                      Доставка по Воронежу. Обязательно укажите номер дома.
                    </small>
                    {addressState.message && (
                      <small
                        id="address-result"
                        className={`address-result ${addressState.status}`}
                        role="status"
                      >
                        {addressState.message}
                      </small>
                    )}
                  </label>
                  <div className="address-details">
                    <label>
                      Квартира
                      <input
                        inputMode="numeric"
                        autoComplete="address-line2"
                        value={form.apartment}
                        onChange={(event) =>
                          setForm(current=>({...current, apartment: event.target.value }))
                        }
                      />
                    </label>
                    <label>
                      Подъезд
                      <input
                        inputMode="numeric"
                        value={form.entrance}
                        onChange={(event) =>
                          setForm(current=>({...current, entrance: event.target.value }))
                        }
                      />
                    </label>
                    <label>
                      Этаж
                      <input
                        inputMode="numeric"
                        value={form.floor}
                        onChange={(event) =>
                          setForm(current=>({...current, floor: event.target.value }))
                        }
                      />
                    </label>
                    <label>
                      Домофон
                      <input
                        value={form.intercom}
                        onChange={(event) =>
                          setForm(current=>({...current, intercom: event.target.value }))
                        }
                      />
                    </label>
                  </div>
                </>
              ) : (
                <label>
                  Точка самовывоза
                  <span className="checkout-input-wrap checkout-select-wrap">
                  <MapPin aria-hidden="true" />
                  <select
                    required
                    value={form.pickupPointId}
                    onChange={(event) =>
                      setForm(current=>({...current, pickupPointId: event.target.value }))
                    }
                  >
                    <option value="">Выберите действующий киоск</option>
                    {data.pickupPoints
                      .filter((point) => point.isActive)
                      .map((point) => (
                        <option key={point.id} value={point.id}>
                          {point.name} — {point.address || "адрес уточняется"}
                        </option>
                      ))}
                  </select>
                  <ChevronDown className="checkout-select-chevron" aria-hidden="true" />
                  </span>
                </label>
              )}
              </section>
              <section className="checkout-step checkout-step-contact" aria-labelledby="checkout-contact-title">
                <h2 id="checkout-contact-title">Контактные данные</h2>
                <div className="checkout-contact-fields">
                  <label>Ваше имя<span className="checkout-input-wrap"><UserRound aria-hidden="true" /><input required minLength={2} autoComplete="name" value={form.customerName} onChange={(event) => setForm(current=>({...current, customerName: event.target.value }))} placeholder="Как к вам обращаться" /></span></label>
                  <label>Телефон<span className="checkout-input-wrap"><Phone aria-hidden="true" /><input required type="tel" title="Введите номер в формате +7 (900) 000-00-00" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm(current=>({...current, phone: formatRussianPhone(event.target.value) }))} placeholder="+7 (___) ___-__-__" /></span></label>
                </div>
              </section>
              <section className="checkout-step checkout-step-payment" aria-labelledby="checkout-payment-title">
                <h2 id="checkout-payment-title">Способ оплаты при получении</h2>
              <div className="payment-note">
                <div
                  className="segmented checkout-payment-options"
                  role="radiogroup"
                  aria-label="Способ оплаты"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === "CARD_ON_DELIVERY"}
                    className={
                      paymentMethod === "CARD_ON_DELIVERY" ? "active" : ""
                    }
                    onClick={() => setPaymentMethod("CARD_ON_DELIVERY")}
                  >
                    <span className="checkout-payment-icon"><WalletCards aria-hidden="true" /></span><span className="checkout-payment-label">Картой<small>при получении</small></span><Check className="checkout-payment-check" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === "TRANSFER_ON_DELIVERY"}
                    className={
                      paymentMethod === "TRANSFER_ON_DELIVERY" ? "active" : ""
                    }
                    onClick={() => setPaymentMethod("TRANSFER_ON_DELIVERY")}
                  >
                    <span className="checkout-payment-icon"><RefreshCw aria-hidden="true" /></span><span className="checkout-payment-label">Переводом<small>при получении</small></span><Check className="checkout-payment-check" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === "CASH_ON_DELIVERY"}
                    className={
                      paymentMethod === "CASH_ON_DELIVERY" ? "active" : ""
                    }
                    onClick={() => setPaymentMethod("CASH_ON_DELIVERY")}
                  >
                    <span className="checkout-payment-icon"><WalletCards aria-hidden="true" /></span><span className="checkout-payment-label">Наличными<small>при получении</small></span><Check className="checkout-payment-check" aria-hidden="true" />
                  </button>
                </div>
                <p>
                  Онлайн-оплаты на сайте нет. Мы свяжемся с вами для
                  подтверждения заказа.
                </p>
              </div>
              </section>
              <p className="checkout-profile-note"><ShieldCheck size={20}/><span>После оформления заказ появится в вашем профиле на этом устройстве. Статус и время получения всегда под рукой. Для другого устройства сохраните код восстановления в профиле.</span></p>
              <section className="checkout-step checkout-step-comment" aria-labelledby="checkout-comment-title">
                <h2 id="checkout-comment-title"><span className="checkout-step-title">Комментарий к заказу <small>по желанию</small></span></h2>
                <label><span className="sr-only">Комментарий к заказу</span><span className="checkout-input-wrap checkout-textarea-wrap"><MessageCircle aria-hidden="true" /><textarea value={form.comment} onChange={(event) => setForm(current=>({...current, comment: event.target.value }))} placeholder="Например: без лука, больше соуса и т. д." /></span></label>
              </section>
              {error && <p className="form-error" role="alert">{error}</p>}
            </div>
            <aside className="summary-panel">
              <div className="checkout-summary-head"><div><h2>Ваш заказ</h2><span>{cart.detailed.length} {new Intl.PluralRules("ru").select(cart.detailed.length) === "one" ? "позиция" : new Intl.PluralRules("ru").select(cart.detailed.length) === "few" ? "позиции" : "позиций"}</span></div><Link to="/cart" aria-label="Изменить состав заказа"><ArrowRight aria-hidden="true" /> Изменить</Link></div>
              <CartContent data={data} cart={cart} compact checkoutSummary checkoutQuote={visibleQuote} />
              {cart.promoCode && <div className="checkout-promo-summary" role="status">{appliedQuote ? <>Промокод {cart.promoCode}: скидка {money(appliedQuote.discount)}. Итого {money(appliedQuote.total)}.</> : <>Промокод {cart.promoCode} будет проверен при оформлении заказа.</>}</div>}
              <button
                className="button primary full checkout-submit"
                disabled={busy}
                aria-busy={busy}
              >
                {busy ? "Оформляем..." : "Отправить заказ"}
              </button>
              <p className="cart-security">
                <ShieldCheck aria-hidden="true" /> Данные используются только для оформления заказа. Корзина очистится после сохранения заказа.
              </p>
            </aside>
          </form>
        </div>
      </main>
      <HomeFooter settings={data.settings} />
    </div>
  );
}

export function OrderSchedule({order}:{order:{orderType?:string;scheduledDate?:string;scheduledTime?:string;scheduledEndTime?:string}}) {
  if(order.orderType !== "new_year" || !order.scheduledDate) return null;
  return <p className="preorder-schedule"><CalendarDays size={18} aria-hidden="true"/><span><strong>Новогодний предзаказ</strong><br/>{dateLabel(order.scheduledDate)} · {order.scheduledTime}–{order.scheduledEndTime} (МСК)</span></p>;
}

function Success({
  settings,
  cartCount,
  cartTotal,
  onCartOpen,
  activeOrder,
}: {
  settings: Settings;
  cartCount: number;
  cartTotal: number;
  onCartOpen: () => void;
  activeOrder: TrackingOrder | null;
}) {
  const lastOrder = (() => {
    try {
      return JSON.parse(localStorage.getItem("last-order") || "null") as { orderNumber: string; trackingToken: string; orderType?:string;scheduledDate?:string;scheduledTime?:string;scheduledEndTime?:string } | null;
    } catch {
      return null;
    }
  })();
  const orderNumber = lastOrder?.orderNumber;
  const token = lastOrder?.trackingToken;
  if (!orderNumber || !token) return <SystemState title="Нет активного заказа" text="Выберите блюда в меню, чтобы оформить заказ."/>;
  return (
    <div>
      <HomeHeader
        settings={settings}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onCartOpen={onCartOpen}
      />
      <OrderReceived number={orderNumber} token={token}/>
      <HomeFooter settings={settings} />
    </div>
  );
}

type OrderTrackingProps = {
  settings: Settings;
  cartCount: number;
  cartTotal: number;
  onCartOpen: () => void;
};

function OrderStatusState({
  title,
  text,
  action,
  onAction,
}: {
  title: string;
  text: string;
  action?: string;
  onAction?: () => void;
}) {
  return <SystemState title={title} text={text} actionLabel={action} onAction={onAction}/>;
}

function orderHeroCopy(order: TrackingOrder) {
  if (order.status === "new")
    return {
      title: "Заказ",
      accent: "создан",
      lead: "Мы получили заказ. Как только команда подтвердит его, статус обновится автоматически.",
    };
  if(order.status === "accepted") return {title:"Заказ",accent:order.orderType === "new_year" ? "запланирован" : "подтверждён",lead:order.orderType === "new_year" ? "Предзаказ подтверждён сотрудником. Приготовим к назначенному времени." : "Заказ подтверждён. Следите за началом приготовления здесь."};
  if (order.status === "preparing")
    return {
      title: "Ваш заказ",
      accent: "готовится",
      lead: "Команда готовит ваши блюда. Как только заказ будет готов, обновим статус здесь.",
    };
  if (order.status === "ready")
    return {
      title: "Заказ",
      accent: "готов",
      lead:
        order.fulfillmentType === "pickup"
          ? "Заказ готов к выдаче в выбранном киоске."
          : "Заказ приготовлен и ожидает передачи курьеру.",
    };
  if (order.status === "delivering")
    return {
      title: "Ваш заказ",
      accent: "в пути",
      lead: "Заказ передан курьеру и направляется по адресу доставки.",
    };
  if (order.status === "completed")
    return {
      title: "Заказ",
      accent: order.fulfillmentType === "pickup" ? "выдан" : "доставлен",
      lead: "Спасибо, что выбрали Шашлык Лайк × ШашлычОК.",
    };
  return {
    title: "Заказ",
    accent: "отменён",
    lead: "Для уточнения деталей свяжитесь с нами по телефону или в Telegram.",
  };
}

function OrderTracking({
  settings,
  cartCount,
  cartTotal,
  onCartOpen,
}: OrderTrackingProps) {
  const { trackingToken = "" } = useParams();
  const [order, setOrder] = useState<TrackingOrder | null>(null);
  const [state, setState] = useState<
    "loading" | "ready" | "not-found" | "network-error" | "reconnecting"
  >("loading");
  const [reloadVersion, setReloadVersion] = useState(0);
  const [rating, setRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewState, setReviewState] = useState<"idle" | "sending" | "error">(
    "idle",
  );
  const [reviewError, setReviewError] = useState("");
  const completedTracked = useRef(false);

  useEffect(() => {
    if (!/^[A-Za-z0-9_-]{40,}$/.test(trackingToken)) {
      setState("not-found");
      return;
    }
    let active = true;
    let timer = 0;
    let hasConfirmedOrder = Boolean(order);
    trackEvent("order_tracking_opened");
    const load = async (initial = false) => {
      try {
        const response = await fetchTrackingOrder(trackingToken);
        if (response.status === 404) {
          if (active) setState("not-found");
          return;
        }
        if (!response.ok) throw new Error("network");
        const payload = (await response.json()) as { order: TrackingOrder };
        if (active) {
          hasConfirmedOrder = true;
          setOrder(payload.order);
          setState("ready");
          if (["completed", "cancelled"].includes(payload.order.status))
            clearActiveOrderToken(trackingToken);
          else setActiveOrderToken(trackingToken);
          if (
            payload.order.status === "completed" &&
            !completedTracked.current
          ) {
            completedTracked.current = true;
            trackEvent("order_completed", { value: payload.order.total });
          }
        }
      } catch {
        if (active)
          setState(
            initial && !hasConfirmedOrder ? "network-error" : "reconnecting",
          );
      }
    };
    void load(true);
    timer = window.setInterval(() => void load(false), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [trackingToken, reloadVersion]);

  const submitReview = async (event: FormEvent) => {
    event.preventDefault();
    if (!order || rating < 1 || reviewState === "sending") return;
    setReviewState("sending");
    setReviewError("");
    try {
      const response = await apiFetch(
        `/api/orders/track/${encodeURIComponent(trackingToken)}/review`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ rating, comment: reviewComment }),
        },
      );
      const payload = (await response.json()) as {
        order?: TrackingOrder;
        error?: string;
      };
      if (!response.ok || !payload.order)
        throw new Error(payload.error || "Не удалось отправить отзыв");
      setOrder(payload.order);
      setReviewState("idle");
    } catch (error) {
      setReviewError(
        error instanceof Error ? error.message : "Не удалось отправить отзыв",
      );
      setReviewState("error");
    }
  };

  const header = (
    <HomeHeader
      settings={settings}
      cartCount={cartCount}
      cartTotal={cartTotal}
      onCartOpen={onCartOpen}
    />
  );
  if (state === "loading")
    return (
      <div className="order-status-shell home-shell">
        {header}
        <OrderStatusState
          title="Загружаем заказ"
          text="Получаем последний подтверждённый статус с сервера."
        />
      </div>
    );
  if (state === "not-found")
    return (
      <div className="order-status-shell home-shell">
        {header}
        <OrderStatusState
          title="Заказ не найден"
          text="Ссылка недействительна или заказ больше недоступен."
        />
      </div>
    );
  if (state === "network-error" && !order)
    return (
      <div className="order-status-shell home-shell">
        {header}
        <OrderStatusState
          title="Нет связи"
          text="Не удалось загрузить заказ. Проверьте подключение и попробуйте снова."
          action="Повторить"
          onAction={() => {
            setState("loading");
            setReloadVersion((value) => value + 1);
          }}
        />
      </div>
    );
  if (!order) return null;

  const stages = orderStages(order);
  const currentIndex = orderStageIndex(order);
  const hero = orderHeroCopy(order);
  const apartmentDetails = [
    order.apartment && `кв. ${order.apartment}`,
    order.entrance && `подъезд ${order.entrance}`,
    order.floor && `этаж ${order.floor}`,
    order.intercom && `домофон ${order.intercom}`,
  ]
    .filter(Boolean)
    .join(", ");
  const supportPhone = "+7 (909) 211-82-11";

  return (
    <div className={`order-status-shell home-shell status-${order.status} ${editionTokens.scope} ${storefront.tracking}`}>
      {header}
      <main>
        <section className={storefront.orderIntro} aria-labelledby="order-status-title">
          <p>Заказ №{order.orderNumber}</p><h1 id="order-status-title">{hero.title} {hero.accent}</h1><p>{hero.lead}</p>
        </section>

        {state === "reconnecting" && (
          <div
            className="order-status-offline order-status-container"
            role="status"
          >
            <CircleAlert aria-hidden="true" /> Связь восстанавливается. Показан
            последний подтверждённый статус.
          </div>
        )}

        <section
          className="order-status-tracker order-status-container"
          aria-label="Ход выполнения заказа"
          aria-live="polite"
        >
          <div className="order-status-number">Заказ #{order.orderNumber}</div>
          <OrderSchedule order={order} />
          {order.status === "cancelled" ? (
            <div className="order-status-cancelled">
              <CircleAlert aria-hidden="true" />
              <span>
                <strong>Заказ отменён</strong>
                <small>Свяжитесь с нами, если нужна помощь.</small>
              </span>
            </div>
          ) : (
            <ol>
              {stages.map((stage, index) => {
                const complete =
                  Boolean(stage.timestamp) && (index < currentIndex || order.status === "completed");
                const current =
                  index === currentIndex && order.status !== "completed";
                return (
                  <li
                    key={stage.key}
                    className={
                      current ? "current" : complete ? "complete" : "pending"
                    }
                  >
                    <i>
                      <OrderStageIcon kind={stage.kind} />
                    </i>
                    <span>
                      <strong>{stage.label}</strong>
                      <small>{formatOrderTime(stage.timestamp)}</small>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          <div className="order-status-current">
            <Clock3 aria-hidden="true" />
            <span>
              <small>Текущий статус</small>
              <strong>{statusMessage(order)}</strong>
              <b>Обновлено {formatOrderTime(order.updatedAt)}</b>
            </span>
          </div>
        </section>

        <section
          className="order-status-details order-status-container"
          aria-label="Детали заказа"
        >
          <article className="order-status-card order-status-items">
            <h2>
              <Package aria-hidden="true" /> Состав заказа
            </h2>
            <div className="order-status-item-list">
              {order.items.map((item, index) => (
                <div
                  className="order-status-item"
                  key={`${item.productId}-${index}`}
                >
                  <img
                    src={item.imageUrl || "/assets/placeholder.svg"}
                    alt=""
                    width="112"
                    height="82"
                    loading="eager"
                    decoding="async"
                  />
                  <div>
                    <strong>{item.name}</strong>
                    <small>
                      {[
                        item.quantityLabel || `${item.quantity} шт.`,
                        item.option,
                        item.addons.map((addon) => addon.name).join(", "),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </div>
                  <b>{money(item.total)}</b>
                </div>
              ))}
            </div>
            {order.deliveryPrice > 0 && (
              <div className="order-status-price-row">
                <span>Доставка</span>
                <b>{money(order.deliveryPrice)}</b>
              </div>
            )}
            {Boolean(order.discount) && <div className="order-status-price-row"><span>Промокод {order.promoCode}</span><b>−{money(order.discount || 0)}</b></div>}
            <div className="order-status-total">
              <span>Итого</span>
              <strong>{money(order.total)}</strong>
            </div>
          </article>

          <article className="order-status-card order-status-delivery">
            <h2>
              {order.fulfillmentType === "delivery" ? (
                <Bike aria-hidden="true" />
              ) : (
                <Store aria-hidden="true" />
              )}{" "}
              {order.fulfillmentType === "delivery" ? "Доставка" : "Самовывоз"}
            </h2>
            <dl>
              <div>
                <dt>Способ получения</dt>
                <dd>
                  {order.fulfillmentType === "delivery"
                    ? "Доставка"
                    : "Самовывоз"}
                </dd>
              </div>
              {order.fulfillmentType === "delivery" ? (
                <>
                  <div>
                    <dt>Адрес</dt>
                    <dd>
                      <MapPin aria-hidden="true" />{" "}
                      {order.address || "Адрес не указан"}
                    </dd>
                  </div>
                  {apartmentDetails && (
                    <div>
                      <dt>Детали адреса</dt>
                      <dd>{apartmentDetails}</dd>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <dt>Точка выдачи</dt>
                  <dd>
                    <MapPin aria-hidden="true" />{" "}
                    {order.pickupPointName || "Выбранный киоск"}
                  </dd>
                </div>
              )}
              {order.comment && (
                <div>
                  <dt>Комментарий</dt>
                  <dd>{order.comment}</dd>
                </div>
              )}
              <div>
                <dt>Оплата</dt>
                <dd>
                  <WalletCards aria-hidden="true" />{" "}
                  {paymentMethodText(order.paymentMethod)}
                </dd>
              </div>
            </dl>
          </article>

          <article className="order-status-card order-status-handoff">
            <h2>
              {order.fulfillmentType === "delivery" ? (
                <UserRound aria-hidden="true" />
              ) : (
                <ShoppingBag aria-hidden="true" />
              )}{" "}
              {order.fulfillmentType === "delivery" ? "Курьер" : "Получение"}
            </h2>
            <div>
              <strong>
                {order.fulfillmentType === "pickup"
                  ? order.status === "ready"
                    ? "Заказ можно забирать"
                    : "Выдача в выбранном киоске"
                  : order.status === "delivering"
                    ? "Заказ передан курьеру"
                    : order.status === "completed"
                      ? "Доставка завершена"
                      : "Курьер будет назначен после приготовления"}
              </strong>
              <p>
                Телефон курьера появится здесь после назначения.
              </p>
            </div>
            <Flame className="order-status-handoff-mark" aria-hidden="true" />
          </article>
        </section>

        <section
          className="order-status-support order-status-container"
          aria-label="Помощь по заказу"
        >
          <div>
            <span>
              <Phone aria-hidden="true" />
            </span>
            <p>
              <strong>Возникла проблема с заказом? Позвоните — разберёмся!</strong>
              <small>Выберите удобный номер.</small>
            </p>
          </div>
          <a href={phoneHref(supportPhone)}>
            <Phone aria-hidden="true" /> {supportPhone}{" "}
            <ArrowRight aria-hidden="true" />
          </a>
          <a href={phoneHref("+7 (995) 669-12-42")}><Phone aria-hidden="true" /> +7 (995) 669-12-42 <ArrowRight aria-hidden="true" /></a>
          <a
            className="telegram"
            href="https://t.me/iamartush1an"
            target="_blank"
            rel="noreferrer"
          >
            <Send aria-hidden="true" /> Написать в Telegram{" "}
            <ArrowRight aria-hidden="true" />
          </a>
        </section>

        {order.status === "completed" && (
          <section className="order-status-after order-status-container">
            <article className="order-status-thanks">
              <Flame aria-hidden="true" />
              <div>
                <p>Спасибо, что выбираете</p>
                <strong>Шашлык Лайк!</strong>
              </div>
            </article>
            <article className="order-status-review">
              <h2>Оцените заказ</h2>
              {order.review ? (
                <div className="order-status-review-sent">
                  <div aria-label={`Оценка ${order.review.rating} из 5`}>
                    {[1, 2, 3, 4, 5].map((value) => (
                      <Star
                        key={value}
                        fill={
                          value <= order.review!.rating
                            ? "currentColor"
                            : "none"
                        }
                      />
                    ))}
                  </div>
                  <strong>Спасибо за отзыв!</strong>
                  {order.review.comment && <p>{order.review.comment}</p>}
                </div>
              ) : order.canReview ? (
                <form onSubmit={submitReview}>
                  <div
                    className="order-status-stars"
                    role="group"
                    aria-label="Оценка заказа"
                  >
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        type="button"
                        key={value}
                        className={value <= rating ? "active" : ""}
                        onClick={() => setRating(value)}
                        aria-label={`${value} из 5`}
                        aria-pressed={value === rating}
                      >
                        <Star
                          fill={value <= rating ? "currentColor" : "none"}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={reviewComment}
                    onChange={(event) => setReviewComment(event.target.value)}
                    maxLength={500}
                    placeholder="Поделитесь впечатлениями о блюдах и сервисе"
                    aria-label="Комментарий к заказу"
                  />
                  <button
                    className="order-status-review-submit"
                    disabled={rating < 1 || reviewState === "sending"}
                  >
                    {reviewState === "sending"
                      ? "Отправляем…"
                      : "Отправить отзыв"}
                  </button>
                  {reviewError && (
                    <p className="order-status-review-error" role="alert">
                      {reviewError}
                    </p>
                  )}
                </form>
              ) : (
                <p>Отзыв станет доступен после завершения заказа.</p>
              )}
            </article>
          </section>
        )}

        <div className="order-status-repeat order-status-container">
          <Link to="/menu">
            Заказать ещё <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </main>
    </div>
  );
}



function InformationPage({ data, cartCount, cartTotal, onCartOpen, activeOrder, title, children }: ProductionPageProps & {
  title: string; children: ReactNode;
}) {
  return <div>
    <HomeHeader settings={data.settings} cartCount={cartCount} cartTotal={cartTotal} onCartOpen={onCartOpen} activeOrder={activeOrder}/>
    {children}
    <HomeFooter settings={data.settings}/>
  </div>;
}

function PickupLocations({ points }: { points: PickupPoint[] }) {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash !== "#kiosks") return;
    const frame = requestAnimationFrame(() => document.getElementById("kiosks")?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [hash]);
  const activePoints = points.filter(point => point.isActive);
  return <section id="kiosks" className={storefront.locations} aria-labelledby="pickup-title">
    <div className={storefront.head}><h2 id="pickup-title">Точки самовывоза</h2></div>
    {!activePoints.length && <p>Сейчас самовывоз недоступен.</p>}
    <div className={storefront.points}>{activePoints.map(point => <article key={point.id}>
      <h3>{point.address || point.name}</h3>
      {point.hours && <p>{point.hours}</p>}
      {point.phone && <a href={phoneHref(point.phone)}>{point.phone}</a>}
      {point.mapUrl && <a href={point.mapUrl} target="_blank" rel="noreferrer">Маршрут</a>}
      {point.yandexFoodUrl && <a href={point.yandexFoodUrl} target="_blank" rel="noreferrer">Яндекс Еда</a>}
      {point.deliveryClubUrl && <a href={point.deliveryClubUrl} target="_blank" rel="noreferrer">Delivery Club</a>}
      {(point.description || point.comment) && <details><summary>Подробнее</summary><p>{point.description || point.comment}</p></details>}
    </article>)}</div>
  </section>;
}

function Delivery(props:ProductionPageProps){const {hash}=useLocation();useEffect(()=>{if(hash==='#kiosks')requestAnimationFrame(()=>document.getElementById('kiosks')?.scrollIntoView());},[hash]);return <InformationPage {...props} title="Доставка и оплата"><DeliveryEditorial data={props.data}/></InformationPage>;}

function About(props:ProductionPageProps){return <InformationPage {...props} title="О нас"><AboutEditorial data={props.data}/></InformationPage>;}

function Contacts(props:ProductionPageProps){return <InformationPage {...props} title="Контакты"><ContactsEditorial data={props.data}/></InformationPage>;}

function AggregatorBlock({ settings }: { settings: Settings }) {
  return (
    <section className="section aggregators">
      <SectionHead title="ЗАКАЗЫВАЙ ТАМ, ГДЕ ТЕБЕ УДОБНО" text="" />
      <div className="aggregator-grid">
        <article>
          <h3>Яндекс Еда</h3>
          <p>Заказывай Шашлык Лайк через приложение Яндекс Еда.</p>
          {settings.yandexFoodUrl ? (
            <a className="button ghost" href={settings.yandexFoodUrl}>
              ЗАКАЗАТЬ В ЯНДЕКС ЕДЕ
            </a>
          ) : (
            <button disabled>Ссылка появится позже</button>
          )}
        </article>
        <article>
          <h3>Delivery</h3>
          <p>Наше меню также доступно в Delivery.</p>
          {settings.deliveryUrl ? (
            <a className="button ghost" href={settings.deliveryUrl}>
              ЗАКАЗАТЬ В DELIVERY
            </a>
          ) : (
            <button disabled>Ссылка появится позже</button>
          )}
        </article>
      </div>
    </section>
  );
}

export function can(admin: AdminBootstrap, permission: string) {
  return admin.permissions.includes(permission);
}
function SectionHead({ title, text }: { title: string; text: string }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

function SystemState({
  title,
  text,
  actionLabel,
  onAction,
}: {
  title: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return <QuietState {...{title,text,actionLabel,onAction}}/>;
}

export default App;
