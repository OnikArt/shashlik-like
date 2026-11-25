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
  CookingPot,
  CupSoda,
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
  Sandwich,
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
  Wheat,
  X,
} from "lucide-react";
import { apiFetch, apiUrl } from "./api";
import { BrandLogo } from "./components/BrandLogo";
import { UrbanButton } from "./components/UrbanControls";

const WinterContext = createContext({ enabled: false, toggle: () => {} });

function WinterToggle() {
  const { enabled, toggle } = useContext(WinterContext);
  return <button type="button" className={`winter-toggle${enabled ? " is-on" : ""}`} onClick={toggle} aria-pressed={enabled} aria-label={enabled ? "Выключить зимний режим" : "Включить зимний режим"} title={enabled ? "Выключить зимний режим" : "Включить зимний режим"}><Snowflake size={20} aria-hidden="true" /></button>;
}

type Category = {
  id: string;
  name: string;
  minPrice: string;
  sortOrder: number;
  isActive?: boolean;
};
type Addon = {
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
type ModifierGroup = { id: string; name: string; selection: "single" | "multiple"; required: boolean; minSelections: number; maxSelections: number; options: ModifierOption[]; isActive: boolean; sortOrder?: number };
type ModifierSelection = { groupId: string; optionIds: string[] };
type Product = {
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
type PickupPoint = {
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
type Bootstrap = {
  categories: Category[];
  promotions?: Array<{ code: string; type: "percent" | "fixed"; amount: number }>;
  products: Product[];
  addons: Addon[];
  modifierGroups: ModifierGroup[];
  pickupPoints: PickupPoint[];
  settings: Settings;
};
type CartItem = {
  productId: string;
  quantity: number;
  option?: string;
  addons: string[];
  modifiers?: ModifierSelection[];
  onionChoice?: "with" | "without" | "";
};
type UserRole = "EMPLOYEE" | "MANAGER" | "CO_OWNER" | "OWNER";
type ShiftType = "DAY" | "NIGHT";
type ThemeMode = "auto" | "day" | "night";
type ActiveTheme = "day" | "night";
type AdminUser = {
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
type AdminBootstrap = Omit<Bootstrap, "promotions"> & {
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

type Order = {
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

const orderStatusMeta: Record<OrderStatus, { label: string }> = {
  new: { label: "Заказ создан" },
  accepted: { label: "Заказ принят" },
  preparing: { label: "Готовим" },
  ready: { label: "Заказ готов" },
  delivering: { label: "Передан курьеру" },
  completed: { label: "Заказ доставлен" },
  cancelled: { label: "Заказ отменён" },
};

const money = (value: number) => `${value.toLocaleString("ru-RU")} ₽`;
const isWeightedProduct = (product: Product) =>
  product.step > 1 && product.unit.includes("г");
const quantityUnits = (product: Product, quantity: number) =>
  isWeightedProduct(product) ? quantity / product.step : quantity;
const lineItemTotal = (product: Product, quantity: number, addonsTotal = 0) =>
  Math.round((product.price + addonsTotal) * quantityUnits(product, quantity));
const formatQuantity = (product: Product, quantity: number) =>
  isWeightedProduct(product) ? `${quantity} г` : `${quantity} шт`;
// Display rates use the same gram step as the cart. Fixed portions are sold by count.
const pricePer100g = (product: Product) => product.price * 100 / product.step;
const unitPriceLabel = (product: Product) =>
  isWeightedProduct(product) ? `${money(pricePer100g(product))} / 100 г` : money(product.price);

function categoryPriceLabel(products: Product[]) {
  const available = products.filter((product) => product.isActive && product.isAvailable);
  const gramRates = available.filter(isWeightedProduct).map(pricePer100g);
  const portions = available.filter((product) => !isWeightedProduct(product)).map((product) => product.price);
  return [
    gramRates.length ? `От ${money(Math.min(...gramRates))} / 100 г` : "",
    portions.length ? `От ${money(Math.min(...portions))}${gramRates.length ? " / шт" : ""}` : "",
  ].filter(Boolean).join(" · ");
}

const defaultModifierSelections = (product: Product, data: Bootstrap): ModifierSelection[] =>
  (product.modifierGroupIds || []).flatMap((groupId) => {
    const group = data.modifierGroups.find((item) => item.id === groupId && item.isActive);
    if (!group) return [];
    const defaults = group.options.filter((option) => option.isActive && option.defaultSelected).map((option) => option.id);
    const firstAvailable = group.options.find((option) => option.isActive)?.id;
    const optionIds = defaults.length ? defaults : group.required && firstAvailable ? [firstAvailable] : [];
    return [{ groupId, optionIds }];
  });
const modifierSelectionTotal = (selections: ModifierSelection[], data: Bootstrap) => selections.reduce((sum, selection) => {
  const group = data.modifierGroups.find((item) => item.id === selection.groupId);
  return sum + selection.optionIds.reduce((optionSum, id) => optionSum + (group?.options.find((option) => option.id === id)?.price || 0), 0);
}, 0);
const roleLabel = (role: UserRole) =>
  ({
    EMPLOYEE: "Сотрудник",
    MANAGER: "Управляющий",
    CO_OWNER: "Совладелец",
    OWNER: "Владелец",
  })[role];
const shiftLabel = (shift: ShiftType) =>
  shift === "NIGHT"
    ? "Ночная смена · 21:00–09:00"
    : "Дневная смена · 09:00–21:00";
const currentShiftTheme = (): ActiveTheme => {
  const hour = new Date().getHours();
  return hour >= 9 && hour < 21 ? "day" : "night";
};
const formatRussianPhone = (value: string) => {
  let digits = value.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("8")) digits = `7${digits.slice(1)}`;
  if (digits.startsWith("9")) digits = `7${digits}`;
  if (!digits.startsWith("7")) digits = `7${digits}`;
  digits = digits.slice(0, 11);
  const body = digits.slice(1);
  const parts = [
    body.slice(0, 3),
    body.slice(3, 6),
    body.slice(6, 8),
    body.slice(8, 10),
  ];
  let formatted = "+7";
  if (parts[0]) formatted += ` (${parts[0]}`;
  if (parts[0]?.length === 3) formatted += ")";
  if (parts[1]) formatted += ` ${parts[1]}`;
  if (parts[2]) formatted += `-${parts[2]}`;
  if (parts[3]) formatted += `-${parts[3]}`;
  return formatted;
};
const normalizeRussianPhone = (value: string) => {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("9")) digits = `7${digits}`;
  if (digits.length === 11 && digits.startsWith("8")) digits = `7${digits.slice(1)}`;
  return digits.length === 11 && digits.startsWith("79") ? `+${digits}` : "";
};
const readImageAsDataUrl = (file: File, onLoad: (value: string) => void) => {
  const reader = new FileReader();
  reader.onload = () => onLoad(String(reader.result || ""));
  reader.readAsDataURL(file);
};
const userName = (user: AdminUser) =>
  `${user.firstName} ${user.lastName}`.trim() || user.displayName || user.login;
const pointName = (admin: AdminBootstrap, id: string) =>
  admin.pickupPoints.find((point) => point.id === id)?.name || "";
const telegramReasonText = (reason?: string) => {
  if (!reason) return "Нет проверенных заказов";
  if (reason === "not_configured") return "Не настроены данные бота";
  if (reason.toLowerCase().includes("fetch failed"))
    return "Нет доступа к Telegram API";
  if (reason.toLowerCase().includes("telegram"))
    return "Telegram вернул ошибку";
  return "Не отправлено";
};
const paymentMethodText = (method?: string) =>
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
      referrer: document.referrer.slice(0, 300),
      landing_page:
        `${window.location.pathname}${window.location.search}`.slice(0, 300),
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

function trackEvent(name: string, data: Record<string, string | number> = {}) {
  const body = JSON.stringify({
    name,
    data,
    sessionId: analyticsSessionId(),
    pathname: window.location.pathname,
    attribution: captureAttribution(),
  });
  if (navigator.sendBeacon) {
    navigator.sendBeacon(
      apiUrl("/api/analytics"),
      new Blob([body], { type: "application/json" }),
    );
  } else {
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
      const response = await apiFetch("/api/bootstrap", {
        headers: { accept: "application/json" },
      });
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

function useCart(data: Bootstrap | null) {
  const [promoCode, setPromoCode] = useState(() => sessionStorage.getItem("shashlik-promo") || "");
  const [promoQuote, setPromoQuote] = useState<{ code: string; discount: number; total: number } | null>(null);
  const [promoError, setPromoError] = useState("");
  useEffect(() => {
    const syncPromo = () => setPromoCode(sessionStorage.getItem("shashlik-promo") || "");
    window.addEventListener("shashlik-promo-change", syncPromo);
    return () => window.removeEventListener("shashlik-promo-change", syncPromo);
  }, []);
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const stored = JSON.parse(
        localStorage.getItem("shashlik-cart") || "[]",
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
    localStorage.setItem("shashlik-cart", JSON.stringify(items));
  }, [items]);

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
            product,
            addons,
            modifiers,
            lineTotal: lineItemTotal(product, item.quantity, addonsTotal + modifiersTotal),
          };
        })
        .filter(Boolean) as Array<
        Omit<CartItem, "addons" | "modifiers"> & {
          product: Product;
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
    sessionStorage.setItem("shashlik-promo", normalized);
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
  const [winterEnabled, setWinterEnabled] = useState(() => localStorage.getItem("winter-mode") === "on");
  const { data, error, reload } = useBootstrap();
  const cart = useCart(data);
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
  const isOrderPage = location.pathname.startsWith("/order/");
  const isHome = location.pathname === "/";
  const usesHomeDesign =
    isHome ||
    isOrderPage ||
    location.pathname.startsWith("/product/") ||
    location.pathname === "/menu" ||
    location.pathname === "/delivery" ||
    location.pathname === "/promotions" ||
    location.pathname === "/favorites" ||
    location.pathname === "/about" ||
    location.pathname === "/contacts" ||
    location.pathname === "/cart" ||
    location.pathname === "/checkout" ||
    location.pathname === "/order-success";
  const activeOrder = useActiveOrder(!isAdmin && !isOrderPage);

  useRouteMetadata(location.pathname, data);

  useEffect(() => {
    document.documentElement.dataset.theme = activeTheme;
    localStorage.setItem("theme-mode", themeMode);
  }, [activeTheme, themeMode]);

  useEffect(() => {
    document.documentElement.dataset.winter = winterEnabled ? "on" : "off";
    localStorage.setItem("winter-mode", winterEnabled ? "on" : "off");
  }, [winterEnabled]);

  useEffect(() => {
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

  useEffect(() => {
    let observer: IntersectionObserver | null = null;
    const frame = window.requestAnimationFrame(() => {
      const elements = Array.from(
        document.querySelectorAll<HTMLElement>(
          ".production-section, .home-bottom-grid, .menu-products-section, .product-related, .delivery-kiosks, .about-values, .about-brand-photo, .contacts-logistics, .contacts-kiosks, .order-status-details, .order-status-support, .admin-work > section, .admin-dashboard > *",
        ),
      );
      if (!("IntersectionObserver" in window)) return;
      const nextObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-revealed");
            nextObserver.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px -8%", threshold: 0.08 },
      );
      observer = nextObserver;
      elements.forEach((element) => {
        element.classList.add("reveal-section");
        nextObserver.observe(element);
      });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [location.pathname, data]);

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
    <WinterContext.Provider value={{ enabled: winterEnabled, toggle: () => setWinterEnabled((value) => !value) }}>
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
      <div className="delivery-content">
        <Routes>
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
                settings={data.settings}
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
              <Admin
                onChanged={reload}
                themeMode={themeMode}
                activeTheme={activeTheme}
                onThemeMode={setThemeMode}
              />
            }
          />
          <Route
            path="*"
            element={<SystemState title="404" text="Такой страницы нет." />}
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
      <CartDrawer
        data={data}
        cart={cart}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
      {toast && (
        <div className="toast" role="status">
          <strong>{toast}</strong>
          <Link to="/cart">Перейти в корзину</Link>
        </div>
      )}
    </WinterContext.Provider>
  );
}

function useRouteMetadata(pathname: string, data: Bootstrap | null) {
  useEffect(() => {
    const privateRoute =
      pathname.startsWith("/order/") ||
      pathname.startsWith("/admin") ||
      pathname === "/checkout" ||
      pathname === "/cart" ||
      pathname === "/order-success";
    const metadata: Record<string, [string, string]> = {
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
    const productSlug = pathname.startsWith("/product/")
      ? decodeURIComponent(pathname.slice("/product/".length))
      : "";
    const product = productSlug
      ? data?.products.find(
          (item) => item.slug === productSlug && item.isActive,
        )
      : undefined;
    const productMetadata: [string, string] | undefined = product
      ? [
          `${product.name} — ${product.price} ₽ | Шашлык Лайк`,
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
    setMeta('meta[name="description"]', "name:description", description);
    setMeta(
      'meta[name="robots"]',
      "name:robots",
      privateRoute
        ? "noindex,nofollow,noarchive"
        : "index,follow,max-image-preview:large",
    );
    setMeta('meta[property="og:title"]', "property:og:title", title);
    setMeta(
      'meta[property="og:description"]',
      "property:og:description",
      description,
    );
    const canonicalUrl = privateRoute
      ? window.location.origin
      : `${window.location.origin}${pathname}`;
    setMeta('meta[property="og:url"]', "property:og:url", canonicalUrl);
    setMeta(
      'meta[property="og:image"]',
      "property:og:image",
      `${window.location.origin}/assets/shashlik-hero-optimized.jpg`,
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

type OrderStageKind = "created" | "cooking" | "handoff" | "completed";
type OrderStage = {
  key: string;
  label: string;
  kind: OrderStageKind;
  timestamp: string;
};

function orderStages(order: TrackingOrder): OrderStage[] {
  const pickup = order.fulfillmentType === "pickup";
  return [
    {
      key: "created",
      label: "Заказ создан",
      kind: "created",
      timestamp: order.createdAt,
    },
    {
      key: "cooking",
      label: order.status === "ready" ? "Заказ готов" : "Готовим",
      kind: "cooking",
      timestamp: order.preparingAt || order.acceptedAt,
    },
    {
      key: "handoff",
      label: pickup ? "Можно забирать" : "Передан курьеру",
      kind: "handoff",
      timestamp: pickup ? order.readyAt : order.deliveringAt,
    },
    {
      key: "completed",
      label: pickup ? "Заказ выдан" : "Доставлен",
      kind: "completed",
      timestamp: order.completedAt,
    },
  ];
}

function orderStageIndex(order: TrackingOrder) {
  if (order.status === "cancelled") return -1;
  if (order.status === "completed") return 3;
  if (order.fulfillmentType === "pickup" && order.status === "ready") return 2;
  if (order.status === "delivering") return 2;
  if (["accepted", "preparing", "ready"].includes(order.status)) return 1;
  return 0;
}

function OrderStageIcon({ kind }: { kind: OrderStageKind }) {
  if (kind === "created") return <Check aria-hidden="true" />;
  if (kind === "cooking") return <ChefHat aria-hidden="true" />;
  if (kind === "handoff") return <Bike aria-hidden="true" />;
  return <House aria-hidden="true" />;
}

function statusMessage(order: TrackingOrder) {
  if (order.status === "new") return "Ожидает подтверждения";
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

function ActiveOrderIndicator({ order }: { order: TrackingOrder }) {
  const token = localStorage.getItem("activeOrderTrackingToken") || "";
  if (!token) return null;
  const stages = orderStages(order);
  const currentIndex = orderStageIndex(order);
  return (
    <aside
      className="active-order-indicator"
      aria-label={`Активный заказ ${order.orderNumber}`}
      aria-live="polite"
    >
      <div className="active-order-summary">
        <span className="active-order-pulse" aria-hidden="true" />
        <span>
          <strong>Ваш заказ #{order.orderNumber}</strong>
          <small>{statusMessage(order)}</small>
        </span>
      </div>
      <ol className="active-order-progress active-order-progress-desktop" aria-label="Этапы заказа">
        {stages.map((stage, index) => (
          <li
            key={stage.key}
            className={
              index < currentIndex
                ? "complete"
                : index === currentIndex
                  ? "current"
                  : "pending"
            }
          >
            <i>
              <OrderStageIcon kind={stage.kind} />
            </i>
            <span>{stage.label}</span>
          </li>
        ))}
      </ol>
      <details className="active-order-mobile-progress">
        <summary>Все этапы</summary>
        <ol className="active-order-progress" aria-label="Все этапы заказа">
          {stages.map((stage, index) => (
            <li
              key={stage.key}
              className={index < currentIndex ? "complete" : index === currentIndex ? "current" : "pending"}
            >
              <i><OrderStageIcon kind={stage.kind} /></i>
              <span>{stage.label}</span>
            </li>
          ))}
        </ol>
      </details>
      <Link
        className="active-order-link"
        to={`/order/${encodeURIComponent(token)}`}
        aria-label={`Открыть статус заказа ${order.orderNumber}`}
      >
        Статус заказа <ArrowRight aria-hidden="true" />
      </Link>
    </aside>
  );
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

function ThemeToggle({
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

function HomeReboot({ data, cartCount, cartTotal, onCartOpen, activeOrder }: HomeProps) {
  const categories = data.categories.filter((item) => item.isActive !== false && data.products.some((product) => product.isActive && product.categoryId === item.id));
  const sitePromo = data.promotions?.find((promotion) => promotion.code === "САЙТ" && promotion.type === "percent" && promotion.amount === 10);
  return <div className="urban-home">
    <HomeHeader settings={data.settings} cartCount={cartCount} cartTotal={cartTotal} onCartOpen={onCartOpen} activeOrder={activeOrder} />
    <main>
      <section className="urban-hero" aria-labelledby="urban-home-title">
        <div className="urban-hero-copy">
          <p className="urban-eyebrow"><span />Доставка из мангала по Воронежу</p>
          <h1 id="urban-home-title">Настоящий<br />шашлык<br /><em>с мангала</em></h1>
          <p className="urban-hero-lead">Сочные блюда на углях готовим для вас и доставляем по Воронежу.</p>
          <div className="urban-hero-actions"><Link className="urban-link-button urban-link-button--primary" to="/menu"><span>Заказать сейчас</span><ArrowRight size={20} aria-hidden="true" /></Link><Link className="urban-link-button urban-link-button--secondary" to="/menu"><Grid2X2 size={18} aria-hidden="true" /> Смотреть меню</Link></div>
          <div className="urban-hero-benefits" aria-label="Преимущества"><span><Flame aria-hidden="true" /><span>Готовим на углях</span></span><span><Truck aria-hidden="true" /><span>Доставка по Воронежу</span></span><span><Leaf aria-hidden="true" /><span>Свежие продукты</span></span></div>
        </div>
        <div className="urban-hero-visual"><picture><source media="(max-width: 640px)" srcSet="/assets/home-hero-cinematic.webp" /><img src="/assets/home-hero-reference-v2.jpg" alt="Шашлык на шампурах с овощами и картофелем" width="1774" height="887" fetchPriority="high" /></picture></div>
      </section>
      <section className="urban-section urban-categories" aria-labelledby="urban-categories-title">
        <div className="urban-heading">
          <div><p className="urban-eyebrow">Выбери свой вкус</p><h2 id="urban-categories-title">Наше меню</h2></div>
          <Link to="/menu">Смотреть всё меню <ArrowRight size={18} /></Link>
        </div>
        <div className="urban-category-grid">
          {categories.slice(0, 4).map((item) => {
            const entries = data.products.filter((entry) => entry.categoryId === item.id);
            const product = entries.find((entry) => entry.isActive && entry.imageUrl);
            const priceLabel = categoryPriceLabel(entries);
            return (
              <Link key={item.id} to={`/menu?category=${encodeURIComponent(item.id)}`} className="urban-category">
                {product && <img src={product.imageUrl} alt="" loading="lazy" decoding="async" />}
                <span className="urban-category-copy">
                  <strong>{item.name}</strong>
                  {priceLabel && <small>{priceLabel}</small>}
                </span>
                <span className="urban-category-arrow"><ArrowRight size={19} aria-hidden="true" /></span>
              </Link>
            );
          })}
        </div>
      </section>
      {sitePromo && <section className="urban-promo" aria-labelledby="urban-promo-title"><Gift size={40} aria-hidden="true" /><h2 id="urban-promo-title">Выгодные <em>акции</em></h2><p>Актуальные предложения для вашего заказа</p><Link className="urban-link-button urban-link-button--secondary" to="/promotions">Смотреть акции <ArrowRight size={18} /></Link></section>}
      <section className="urban-section urban-reasons" aria-labelledby="urban-reasons-title"><div><p className="urban-eyebrow">Нам доверяют</p><h2 id="urban-reasons-title">Почему<br />выбирают нас</h2></div><div className="urban-reasons-grid"><div><span className="urban-reason-number">01 / ОГОНЬ</span><Flame aria-hidden="true" /><strong>Настоящий мангал</strong><small>Готовим на углях, а не на конвейере.</small></div><div><span className="urban-reason-number">02 / ВКУС</span><Beef aria-hidden="true" /><strong>Блюда на углях</strong><small>Сочный вкус в каждом заказе.</small></div><div><span className="urban-reason-number">03 / СЕРВИС</span><Clock3 aria-hidden="true" /><strong>Удобный заказ</strong><small>От выбора блюда до получения.</small></div><div><span className="urban-reason-number">04 / ГОРОД</span><Heart aria-hidden="true" /><strong>Любимый вкус Воронежа</strong><small>Для тех, кто любит по-настоящему.</small></div></div></section>
      <section className="urban-section urban-story" aria-labelledby="urban-story-title"><img src="/assets/cinematic-grill-optimized.jpg" alt="Шашлык готовится на мангале" loading="lazy" decoding="async" /><div><p className="urban-eyebrow">О нас</p><h2 id="urban-story-title">Шашлык Лайк —<br />больше, чем еда</h2><p>Готовим блюда на углях и делаем заказ удобным для вас.</p><Link className="urban-link-button urban-link-button--secondary" to="/about">Узнать больше <ArrowRight size={18} /></Link></div></section>
    </main><HomeFooter settings={data.settings} />
  </div>;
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
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { favorites } = useFavorites();
  const secondaryPhone = formatRussianPhone(settings.phone);
  const [phonesOpen, setPhonesOpen] = useState(false);
  const phonePopoverRef = useRef<HTMLDivElement>(null);
  const phoneButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!phonesOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setPhonesOpen(false); phoneButtonRef.current?.focus(); }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!phonePopoverRef.current?.contains(event.target as Node)) setPhonesOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [phonesOpen]);
  useEffect(() => {
    if (!open) return;
    const compactHeader = window.matchMedia("(max-width: 900px)");
    const closeOnDesktop = () => { if (!compactHeader.matches) setOpen(false); };
    compactHeader.addEventListener("change", closeOnDesktop);
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
      compactHeader.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);
  useEffect(() => { setOpen(false); }, [location.pathname]);
  const navigation = [
    ["Главная", "/"],
    ["Меню", "/menu"],
    ["Акции", "/promotions"],
    ["Доставка", "/delivery"],
    ["О нас", "/about"],
    ["Контакты", "/contacts"],
  ];
  return (
    <>
      <header className="urban-header">
        <div className="urban-header-inner">
          <Link
            className="urban-brand"
            to="/"
            aria-label="Шашлык Лайк и ШашлычОК, главная"
          >
            <BrandLogo />
          </Link>
          <nav
            className={open ? "urban-nav open" : "urban-nav"}
            aria-label="Навигация по сайту"
          >
            <div className="urban-nav-mobile-heading"><span>ШАШЛЫК ЛАЙК / ВОРОНЕЖ</span><strong>Куда отправимся?</strong></div>
            {navigation.map(([label, href]) => (
              <Link
                className={(activePath || location.pathname) === href ? "active" : ""}
                key={href}
                to={href}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            ))}
            <div className="urban-nav-mobile-phones">
              <a href={phoneHref(homePrimaryPhone)}>{homePrimaryPhone}</a>
              <a href={phoneHref(secondaryPhone)}>{secondaryPhone}</a>
            </div>
            <div className="urban-nav-winter"><WinterToggle /><span>Зимний режим</span></div>
          </nav>
          <div className="urban-header-actions">
            <span className="urban-desktop-winter"><WinterToggle /></span>
            <div className="urban-phone-menu" ref={phonePopoverRef}>
              <button type="button" ref={phoneButtonRef} className="urban-icon-button" aria-label="Показать телефоны для звонка" aria-haspopup="true" aria-expanded={phonesOpen} onClick={() => setPhonesOpen((value) => !value)}><Phone size={20} aria-hidden="true" /></button>
              {phonesOpen && <div className="urban-phone-popover" role="group" aria-label="Телефоны для звонка"><a href={phoneHref(homePrimaryPhone)} onClick={() => setPhonesOpen(false)}>{homePrimaryPhone}</a><a href={phoneHref(secondaryPhone)} onClick={() => setPhonesOpen(false)}>{secondaryPhone}</a></div>}
            </div>
            <Link
              className="urban-icon-button urban-favorites-button"
              to="/favorites"
              aria-label={`Открыть избранное, товаров ${favorites.length}`}
            >
              <Heart />
              {favorites.length > 0 && <b>{favorites.length}</b>}
            </Link>
            <button
              className="urban-cart-button"
              onClick={onCartOpen}
              aria-label={`Открыть корзину, товаров ${cartCount}`}
            >
              <ShoppingBag />
              {cartCount > 0 && <b>{cartCount}</b>}
              <span>{cartTotal > 0 ? money(cartTotal) : "Корзина"}</span>
            </button>
            <button
              className="urban-icon-button urban-menu-button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-label={open ? "Закрыть меню" : "Открыть меню"}
            >
              {open ? <X /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </header>
      {activeOrder && <ActiveOrderIndicator order={activeOrder} />}
    </>
  );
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
            <strong>{unitPriceLabel(product)}</strong>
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

function PromotionsPage({
  data,
  cartCount,
  cartTotal,
  onCartOpen,
  activeOrder,
}: ProductionPageProps) {
  return (
    <div className="home-shell production-standalone">
      <HomeHeader
        settings={data.settings}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onCartOpen={onCartOpen}
        activePath="/promotions"
        activeOrder={activeOrder}
      />
      <main>
        <PromotionsShowcase data={data} standalone />
      </main>
      <HomeFooter settings={data.settings} />
    </div>
  );
}

function FavoritesPage({
  data,
  onAdd,
  cartCount,
  cartTotal,
  onCartOpen,
  activeOrder,
}: ProductionPageProps & { onAdd: HomeProps["onAdd"] }) {
  const { favorites, toggleFavorite } = useFavorites();
  const products = data.products.filter(
    (product) => product.isActive && favorites.includes(product.id),
  );
  return (
    <div className="home-shell production-standalone">
      <HomeHeader
        settings={data.settings}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onCartOpen={onCartOpen}
        activePath="/favorites"
        activeOrder={activeOrder}
      />
      <main className="favorites-page home-container">
        <div className="production-heading">
          <p>● &nbsp; СОХРАНЁННЫЕ БЛЮДА</p>
          <h1>
            Ваше <strong>избранное</strong>
          </h1>
          <span>Любимые позиции всегда под рукой.</span>
        </div>
        {products.length ? (
          <>
            <div className="favorites-grid">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  data={data}
                  onAdd={onAdd}
                  favorite
                  onFavorite={toggleFavorite}
                />
              ))}
            </div>
            <Link className="urban-link-button urban-link-button--secondary favorites-menu-link" to="/menu">Продолжить выбор <ArrowRight size={18} aria-hidden="true" /></Link>
          </>
        ) : (
          <div className="production-empty">
            <Heart />
            <h2>В избранном пока пусто</h2>
            <p>Нажимайте на сердце в карточках блюд — они появятся здесь.</p>
            <Link className="home-button home-button-primary" to="/menu">
              Перейти в меню <ArrowRight />
            </Link>
          </div>
        )}
      </main>
      <HomeFooter settings={data.settings} />
    </div>
  );
}

function HomeFooter({ settings }: { settings: Settings }) {
  const secondaryPhone = formatRussianPhone(settings.phone);
  const telegramBrand = settings.telegramBrand.toLowerCase();
  const telegramOrders = settings.telegramOrders.toLowerCase();
  return (
    <footer className="home-footer">
      <div className="home-container">
        <div>
          <Link className="home-brand" to="/">
            <span className="home-brand-mark">
              <ThumbsUp />
            </span>
            <span>
              <strong>
                ШАШЛЫК <i>ЛАЙК</i> × ШАШЛЫЧ<i>ОК</i>
              </strong>
              <small>Воронеж · настоящий вкус на углях</small>
            </span>
          </Link>
          <p>Две сети — одна любовь к настоящему вкусу.</p>
        </div>
        <nav>
          <strong>Навигация</strong>
          <Link to="/menu">Меню</Link>
          <Link to="/promotions">Акции</Link>
          <Link to="/delivery">Доставка</Link>
          <Link to="/favorites">Избранное</Link>
          <Link to="/about">О нас</Link>
          <Link to="/contacts">Контакты</Link>
        </nav>
        <div>
          <strong>Контакты</strong>
          <a href={phoneHref(homePrimaryPhone)}>{homePrimaryPhone}</a>
          <a href={phoneHref(secondaryPhone)}>{secondaryPhone}</a>
          <span>Ежедневно {settings.workHours}</span>
        </div>
        <div>
          <strong>Мы в Telegram</strong>
          <a href={`https://t.me/${telegramBrand.replace("@", "")}`}>
            {telegramBrand}
          </a>
          <a href={`https://t.me/${telegramOrders.replace("@", "")}`}>
            {telegramOrders}
          </a>
        </div>
      </div>
      <div className="home-footer-bottom home-container">
        <span>
          © {new Date().getFullYear()} Шашлык Лайк × ШашлычОК. Все права
          защищены.
        </span>
        <span>Воронеж</span>
      </div>
    </footer>
  );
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

type MenuProps = {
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
  const categories = [
    ...data.categories.filter((category) =>
      category.id === "combo" || activeProducts.some((product) => product.categoryId === category.id),
    ),
    ...(data.categories.some((category) => category.id === "combo")
      ? []
      : [{ id: "combo", name: "Сеты", minPrice: "Скоро появятся", sortOrder: 999, isActive: true }]),
  ];
  const visibleCategories =
    active === "all"
      ? categories
      : categories.filter((category) => category.id === active);

  useEffect(() => {
    if (active !== "all") trackEvent("category_view", { categoryId: active });
  }, [active]);

  const chooseCategory = (categoryId: string) => {
    setParams(categoryId === "all" ? {} : { category: categoryId }, { preventScrollReset: true });
    window.requestAnimationFrame(() => {
      document.querySelector(".menu-catalog")?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    });
  };
  const categoryImage = (categoryId: string) =>
    activeProducts.find((product) => product.categoryId === categoryId)
      ?.imageUrl || "/assets/placeholder.svg";
  const categoryIcons: Record<string, ReactNode> = {
    shashlik: <Beef aria-hidden="true" />,
    shawarma: <Sandwich aria-hidden="true" />,
    doner: <Sandwich aria-hidden="true" />,
    lyulya: <UtensilsCrossed aria-hidden="true" />,
    fajitas: <Flame aria-hidden="true" />,
    sauces: <CookingPot aria-hidden="true" />,
    bread: <Wheat aria-hidden="true" />,
    drinks: <CupSoda aria-hidden="true" />,
    combo: <Gift aria-hidden="true" />,
  };

  return (
    <div className={`menu-shell${active !== "all" ? " category-filtered" : ""}`}>
      <HomeHeader
        settings={data.settings}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onCartOpen={onCartOpen}
        activePath="/menu"
        activeOrder={activeOrder}
      />

      <section className="menu-hero" aria-labelledby="menu-title">
        <div className="menu-hero-media" aria-hidden="true">
          <img
            src="/assets/chicken-skewer-reference-v1.jpg"
            alt=""
            width="1792"
            height="1024"
            fetchPriority="high"
            decoding="async"
          />
        </div>
        <div className="menu-hero-inner home-container">
          <div className="menu-hero-copy">
            <span className="menu-hero-kicker">Настоящий вкус на углях</span>
            <h1 id="menu-title">
              Меню
            </h1>
            <p>
              Шашлыки, шаурма, донеры и многое другое — готовим на углях и доставляем по Воронежу.
            </p>
            <div className="menu-hero-benefits" aria-label="Преимущества">
              <span>
                <Flame />
                <small>На углях</small>
              </span>
              <span>
                <Bike />
                <small>Быстрая доставка</small>
              </span>
              <span>
                <Leaf />
                <small>Свежие продукты</small>
              </span>
            </div>
            <label className="menu-search menu-search-mobile">
              <Search />
              <span className="sr-only">Поиск блюда</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Поиск блюда..."
              />
              <SlidersHorizontal />
            </label>
          </div>
        </div>
      </section>

      <section
        className="menu-mobile-categories home-container"
        aria-labelledby="mobile-categories-title"
      >
        <h2 id="mobile-categories-title" className="sr-only">Категории меню</h2>
        <div className="menu-mobile-category-list">
          <button type="button" className={active === "all" ? "active" : ""} onClick={() => chooseCategory("all")} aria-pressed={active === "all"}>
            <Grid2X2 aria-hidden="true" /><strong>Всё меню</strong>
          </button>
          {categories.map((category) => {
            const count = activeProducts.filter(
              (product) => product.categoryId === category.id,
            ).length;
            return (
              <button
                type="button"
                className={active === category.id ? "active" : ""}
                key={category.id}
                onClick={() => chooseCategory(category.id)}
                aria-pressed={active === category.id}
              >
                {categoryIcons[category.id] || <ChefHat aria-hidden="true" />}
                <strong>{category.name}</strong>
                <span className="sr-only">{category.id === "combo" && count === 0 ? "Скоро" : `${count} товаров`}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="menu-catalog home-container">
        <aside className="menu-sidebar" aria-label="Категории меню">
          <div className="menu-sidebar-head">
            <h2>Категории</h2>
            <button
              type="button"
              className={active === "all" ? "active" : ""}
              onClick={() => chooseCategory("all")}
            >
              Все
            </button>
          </div>
          {categories.map((category, index) => {
            const count = activeProducts.filter(
              (product) => product.categoryId === category.id,
            ).length;
            return (
              <button
                type="button"
                className={
                  active === category.id || (active === "all" && index === 0)
                    ? "active"
                    : ""
                }
                key={category.id}
                onClick={() => chooseCategory(category.id)}
              >
                <img
                  src={categoryImage(category.id)}
                  alt=""
                  width="56"
                  height="56"
                  loading="lazy"
                />
                <strong>{category.name}</strong>
                <span>{category.id === "combo" && count === 0 ? "Скоро" : count}</span>
              </button>
            );
          })}
          <Link className="menu-sidebar-promo" to="/cart">
            <img
              src="/assets/home-hero-cinematic.webp"
              alt=""
              width="640"
              height="480"
              loading="lazy"
            />
            <span>
              <strong>Соберите любимый заказ</strong>
              <small>Всё актуальное меню</small>
            </span>
            <ArrowRight />
          </Link>
        </aside>

        <div className="menu-products-area">
          <div className="menu-toolbar">
            <label className="menu-search">
              <Search />
              <span className="sr-only">Поиск блюда</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Поиск блюда..."
              />
            </label>
            <label className="menu-sort">
              <SlidersHorizontal />
              <span className="sr-only">Сортировка</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as MenuSort)}
              >
                <option value="default">По умолчанию</option>
                <option value="price-asc">Сначала дешевле</option>
                <option value="price-desc">Сначала дороже</option>
                <option value="name">По названию</option>
              </select>
              <ChevronDown />
            </label>
            <div className="menu-view-switch" aria-label="Вид каталога">
              <button
                type="button"
                className={view === "grid" ? "active" : ""}
                aria-pressed={view === "grid"}
                aria-label="Показывать сеткой"
                onClick={() => setView("grid")}
              >
                <Grid2X2 />
              </button>
              <button
                type="button"
                className={view === "list" ? "active" : ""}
                aria-pressed={view === "list"}
                aria-label="Показывать списком"
                onClick={() => setView("list")}
              >
                <List />
              </button>
            </div>
          </div>

          {visibleCategories.map((category) => {
            const categoryProducts = sortedProducts.filter(
              (product) => product.categoryId === category.id,
            );
            if (!categoryProducts.length && (category.id !== "combo" || normalizedQuery)) return null;
            return (
              <section
                className={`menu-products-section category-${category.id}`}
                data-menu-section={category.id}
                key={category.id}
              >
                <div className="menu-product-section-head">
                  <div>
                    <span>
                      {category.id === "shashlik" ? "Наши хиты" : "В меню"}
                    </span>
                    <h2>{category.name}</h2>
                  </div>
                  <button type="button" className="menu-section-view-all" onClick={() => chooseCategory(category.id)}>Смотреть все <ArrowRight size={20} /></button>
                </div>
                {category.id === "combo" && !categoryProducts.length ? (
                  <div className="combo-coming-soon" role="status">
                    <div className="combo-coming-soon-copy"><span>Новая категория</span><h3>Сеты <em>скоро</em></h3><p>Готовим наборы для компании. Пока соберите свой заказ из любимых блюд.</p><button type="button" onClick={() => chooseCategory("all")}>Выбрать блюда <ArrowRight size={20} /></button></div>
                    <div className="combo-coming-soon-art" aria-hidden="true"><Gift /><span>Шашлык<br />Лайк</span></div>
                  </div>
                ) : <div className={`menu-product-grid ${view}`}>
                  {categoryProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      data={data}
                      onAdd={onAdd}
                      favorite={favorites.includes(product.id)}
                      onFavorite={toggleFavorite}
                    />
                  ))}
                </div>}
              </section>
            );
          })}
          {active !== "combo" && !visibleCategories.some((category) =>
            sortedProducts.some(
              (product) => product.categoryId === category.id,
            ),
          ) && <EmptyProducts />}
        </div>
      </div>

      <section className="menu-footer-cta home-container">
        <div>
          <span>Готовим на углях</span>
          <h2>Закажите сейчас и наслаждайтесь настоящим вкусом</h2>
          <Link className="home-button home-button-primary" to="/cart">
            Перейти в корзину <ArrowRight />
          </Link>
        </div>
      </section>
      <HomeFooter settings={data.settings} />
    </div>
  );
}

function productDisplayImage(product: Product) {
  if (product.id === "garlic-sauce" && product.imageUrl === "/assets/sauce.svg") return "/assets/garlic-sauce-modern.svg";
  if (product.id === "tomato-sauce" && product.imageUrl === "/assets/sauce.svg") return "/assets/tomato-sauce-modern.svg";
  if (product.id === "flatbread" && product.imageUrl === "/assets/bread.svg") return "/assets/flatbread-modern.svg";
  return product.id === "chicken-fillet" && product.imageUrl === "/assets/shashlik-hero-optimized.jpg"
    ? "/assets/chicken-skewer-reference-v1.jpg"
    : product.imageUrl || "/assets/placeholder.svg";
}

function supportsOnionChoice(product: Product) {
  return Boolean(product.freeOnionEnabled || ["shashlik", "shawarma", "doner", "fajitas"].includes(product.categoryId));
}

function ProductCard({
  product,
  data,
  onAdd,
  favorite,
  onFavorite,
}: {
  product: Product;
  data: Bootstrap;
  onAdd: (
    product: Product,
    quantity: number,
    option?: string,
    addons?: string[],
    modifiers?: ModifierSelection[],
    onionChoice?: "with" | "without" | "",
  ) => void;
  favorite: boolean;
  onFavorite: (productId: string) => void;
}) {
  const [quantity, setQuantity] = useState(product.step || 1);
  const [option, setOption] = useState(product.options?.[0] || "");
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [selectedModifiers, setSelectedModifiers] = useState<ModifierSelection[]>(() => defaultModifierSelections(product, data));
  const [onionChoice, setOnionChoice] = useState<"with" | "without">("without");
  const [configuring, setConfiguring] = useState(false);
  const configureButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const addons = data.addons.filter(
    (addon) =>
      addon.isActive &&
      (product.addonIds?.includes(addon.id) ||
        (!product.addonIds?.length &&
          product.addonGroup &&
          addon.group === product.addonGroup)),
  );
  const modifierGroups = data.modifierGroups.filter((group) => group.isActive && product.modifierGroupIds?.includes(group.id));
  const hasModifiers = Boolean(product.options?.length || addons.length || modifierGroups.length || supportsOnionChoice(product));
  const addonTotal = selectedAddons.reduce(
    (sum, id) =>
      sum + (data.addons.find((addon) => addon.id === id)?.price || 0),
    0,
  );
  const linePrice = lineItemTotal(product, quantity, addonTotal + modifierSelectionTotal(selectedModifiers, data));

  useEffect(() => {
    if (!configuring) return;
    const closeOnEscape = (event: KeyboardEvent) =>
      event.key === "Escape" && setConfiguring(false);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    window.setTimeout(() => closeButtonRef.current?.focus(), 0);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
      configureButtonRef.current?.focus();
    };
  }, [configuring]);

  function addConfigured() {
    onAdd(product, quantity, option, selectedAddons, selectedModifiers, supportsOnionChoice(product) ? onionChoice : "");
    setConfiguring(false);
  }

  const handleAdd = () => {
    if (!product.isAvailable) return;
    if (hasModifiers || isWeightedProduct(product)) {
      trackEvent("product_view", { productId: product.id });
      setConfiguring(true);
      return;
    }
    onAdd(product, product.step || 1);
  };

  return (
    <article
      className={`menu-product-card${product.isAvailable ? "" : " is-unavailable"}${configuring ? " is-configuring" : ""}`}
      aria-disabled={!product.isAvailable || undefined}
    >
      <div className="product-media">
        <Link
          className="product-media-link"
          to={`/product/${product.slug}`}
          aria-label={`Открыть ${product.name}`}
        >
          <img
            src={productDisplayImage(product)}
            alt={product.name}
            loading="lazy"
            decoding="async"
            width="800"
            height="600"
          />
        </Link>
        {product.badge && <span>{product.badge}</span>}
        <button
          type="button"
          className={`menu-favorite${favorite ? " active" : ""}`}
          aria-pressed={favorite}
          onClick={() => onFavorite(product.id)}
          aria-label={`${favorite ? "Убрать" : "Добавить"} ${product.name} ${favorite ? "из" : "в"} избранное`}
        >
          <Heart fill={favorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="product-body">
        <div>
          <h3 className="product-title" title={product.name}>
            <Link to={`/product/${product.slug}`}>{product.name}</Link>
          </h3>
          <p className="product-description" title={product.description}>
            {product.description}
          </p>
          <Link
            className="product-details-link"
            to={`/product/${product.slug}`}
          >
             Подробнее {/* <ArrowRight /> */}
          </Link>
        </div>
        <div className="menu-product-buy">
          <strong className="price">{unitPriceLabel(product)}</strong>
          {!isWeightedProduct(product) && <small>{product.unit}</small>}
          <button
            ref={configureButtonRef}
            type="button"
            disabled={!product.isAvailable}
            onClick={handleAdd}
            aria-label={
              product.isAvailable
                ? `Добавить ${product.name} в корзину`
                : `${product.name} недоступен`
            }
          >
            <Plus />
          </button>
        </div>
      </div>
      {configuring && createPortal(
        <div
          className="configurator-shell"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`config-title-${product.id}`}
        >
          <button
            className="configurator-backdrop"
            type="button"
            onClick={() => setConfiguring(false)}
            aria-label="Закрыть настройку"
          />
          <section className="product-configurator">
            <header>
              <div>
                <p>Настройте товар</p>
                <h2 id={`config-title-${product.id}`}>{product.name}</h2>
              </div>
              <button
                ref={closeButtonRef}
                className="configurator-close"
                type="button"
                onClick={() => setConfiguring(false)}
                aria-label="Закрыть"
              >
                <X />
              </button>
            </header>
            <div className="configurator-content">
              {isWeightedProduct(product) && (
                <fieldset className="configurator-addons">
                  <legend>Вес · {unitPriceLabel(product)}</legend>
                  <Quantity value={quantity} step={product.step}
                    displayValue={formatQuantity(product, quantity)} onChange={setQuantity} />
                </fieldset>
              )}
              {product.options?.length ? (
                <label className="configurator-field">
                  <span>Лаваш</span>
                  <select
                    value={option}
                    onChange={(event) => setOption(event.target.value)}
                  >
                    {product.options.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
              ) : null}
              {addons.length ? (
                <fieldset className="configurator-addons">
                  <legend>Добавки</legend>
                  {addons.map((addon) => (
                    <label key={addon.id}>
                      <input
                        type="checkbox"
                        checked={selectedAddons.includes(addon.id)}
                        onChange={(event) =>
                          setSelectedAddons((current) =>
                            event.target.checked
                              ? [...current, addon.id]
                              : current.filter((id) => id !== addon.id),
                          )
                        }
                      />
                      <span>{addon.name}</span>
                      <strong>+{money(addon.price)}</strong>
                    </label>
                  ))}
                </fieldset>
              ) : null}
              {supportsOnionChoice(product) ? (
                <fieldset className="configurator-addons modifier-group">
                  <legend>Лук бесплатно</legend>
                  <label>
                    <input type="checkbox" checked={onionChoice === "with"} onChange={(event) => setOnionChoice(event.target.checked ? "with" : "without")} />
                    <span>С луком</span><strong>0 ₽</strong>
                  </label>
                </fieldset>
              ) : null}
              {modifierGroups.map((group) => {
                const selected = selectedModifiers.find((item) => item.groupId === group.id)?.optionIds || [];
                return (
                  <fieldset className="configurator-addons modifier-group" key={group.id}>
                    <legend>{group.name}{group.required ? " · обязательно" : ""}</legend>
                    {group.options.filter((item) => item.isActive).map((modifier) => (
                      <label key={modifier.id}>
                        <input type={group.selection === "single" ? "radio" : "checkbox"} name={`modifier-${product.id}-${group.id}`} checked={selected.includes(modifier.id)} onChange={(event) => setSelectedModifiers((current) => current.map((selection) => selection.groupId !== group.id ? selection : { ...selection, optionIds: group.selection === "single" ? [modifier.id] : event.target.checked ? [...selection.optionIds, modifier.id].slice(0, group.maxSelections) : selection.optionIds.filter((id) => id !== modifier.id) }))} />
                        <span>{modifier.name}</span><strong>{modifier.price ? `+${money(modifier.price)}` : "0 ₽"}</strong>
                      </label>
                    ))}
                  </fieldset>
                );
              })}
            </div>
            <footer>
              <div className="configurator-total">
                <span>Итого</span>
                <strong>{money(linePrice)}</strong>
              </div>
              <button
                className="button primary"
                type="button"
                disabled={!product.isAvailable}
                onClick={addConfigured}
              >
                {product.isAvailable
                  ? `ДОБАВИТЬ В КОРЗИНУ · ${money(linePrice)}`
                  : "НЕДОСТУПНО"}
              </button>
            </footer>
          </section>
        </div>,
        document.body,
      )}
    </article>
  );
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
  const [quantity, setQuantity] = useState(product?.step || 1);
  const [option, setOption] = useState(product?.options?.[0] || "");
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [selectedModifiers, setSelectedModifiers] = useState<ModifierSelection[]>(() => product ? defaultModifierSelections(product, data) : []);
  const [onionChoice, setOnionChoice] = useState<"with" | "without">("without");
  const [activeImage, setActiveImage] = useState(0);
  const [detailTab, setDetailTab] = useState<"description" | "details">("description");
  const galleryTouch = useRef(0);
  useEffect(() => {
    setQuantity(product?.step || 1);
    setOption(product?.options?.[0] || "");
    setSelectedAddons([]);
    setSelectedModifiers(product ? defaultModifierSelections(product, data) : []);
    setOnionChoice("without");
    setActiveImage(0);
    setDetailTab("description");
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
  const addons = data.addons.filter(
    (addon) => addon.isActive && product.addonIds?.includes(addon.id),
  );
  const modifierGroups = data.modifierGroups.filter((group) => group.isActive && product.modifierGroupIds?.includes(group.id));
  const addonTotal = selectedAddons.reduce(
    (sum, id) =>
      sum + (data.addons.find((addon) => addon.id === id)?.price || 0),
    0,
  );
  const total = lineItemTotal(product, quantity, addonTotal + modifierSelectionTotal(selectedModifiers, data));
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
    <div className="home-shell product-shell">
      <HomeHeader
        settings={data.settings}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onCartOpen={onCartOpen}
        activePath="/menu"
        activeOrder={activeOrder}
      />
      <main className="product-page">
        <nav className="menu-breadcrumb" aria-label="Хлебные крошки">
          <Link to="/">Главная</Link>
          <ChevronRight />
          <Link to="/menu">Меню</Link>
          <ChevronRight />
          <span>{product.name}</span>
        </nav>
        <section className="product-detail">
          <div className="product-detail-gallery">
            <div
              className="product-detail-media"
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
              <img
                src={images[activeImage] || "/assets/placeholder.svg"}
                alt={`${product.name}, фото ${activeImage + 1}`}
                width="960"
                height="720"
              />
              {product.badge && <span>{product.badge}</span>}
              <button
                type="button"
                className={`product-detail-favorite${favorites.includes(product.id) ? " active" : ""}`}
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
                    className="product-gallery-arrow previous"
                    onClick={() => selectImage(activeImage - 1)}
                    disabled={activeImage === 0}
                    aria-label="Предыдущее фото"
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    type="button"
                    className="product-gallery-arrow next"
                    onClick={() => selectImage(activeImage + 1)}
                    disabled={activeImage === images.length - 1}
                    aria-label="Следующее фото"
                  >
                    <ChevronRight />
                  </button>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div
                className="product-gallery-thumbs"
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
                    <img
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
          <div className="product-detail-copy">
            <p className="eyebrow">/// {data.categories.find((category) => category.id === product.categoryId)?.name || "На углях"}</p>
            <h1>{product.name}</h1>
            <p>{product.description}</p>
            <div className="product-feature-strip" aria-label="Особенности блюда">
              <span><Flame aria-hidden="true" /><b>На углях</b><small>Аромат дыма</small></span>
              <span><Leaf aria-hidden="true" /><b>Свежие продукты</b><small>Готовим для вас</small></span>
              <span><ShoppingBag aria-hidden="true" /><b>Удобный заказ</b><small>Доставка и самовывоз</small></span>
            </div>
            {product.categoryId === "combo" && <div className="product-set-components"><h2>В составе сета</h2><ul>{(product.components || []).map((component) => { const included = data.products.find((item) => item.id === component.productId); return included ? <li key={included.id}>{included.name} — {component.quantity} {included.unit}</li> : null; })}</ul></div>}
            <div className="product-detail-meta">
              <span>{isWeightedProduct(product) ? unitPriceLabel(product) : product.unit}</span>
              <span
                className={
                  product.isAvailable ? "status-pill ok" : "status-pill stop"
                }
              >
                {product.isAvailable ? "В наличии" : "Временно недоступен"}
              </span>
            </div>
            {!!suggestedSides.length && <section className="product-suggested-sides" aria-labelledby="suggested-sides-title">
              <div className="product-suggested-head"><h2 id="suggested-sides-title">Дополните заказ</h2><Link to="/menu?category=sauces">Выбрать ещё <ArrowRight size={18} /></Link></div>
              <div className="product-suggested-grid">{suggestedSides.map((side) => <article key={side.id}>
                <img src={side.imageUrl || "/assets/placeholder.svg"} alt="" loading="lazy" width="160" height="120" />
                <h3>{side.name}</h3><strong>{money(side.price)}</strong>
                <button type="button" onClick={() => onAdd(side, side.step || 1)} aria-label={`Добавить ${side.name} в корзину`}><Plus size={20} /></button>
              </article>)}</div>
            </section>}
            {!!product.options?.length && (
              <label>
                Вариант
                <select
                  value={option}
                  onChange={(event) => setOption(event.target.value)}
                >
                  {product.options.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            )}
            {!!addons.length && (
              <fieldset className="product-detail-addons">
                <legend>Добавьте к заказу</legend>
                {addons.map((addon) => (
                  <label className={selectedAddons.includes(addon.id) ? "selected" : ""} key={addon.id}>
                    <input
                      type="checkbox"
                      checked={selectedAddons.includes(addon.id)}
                      onChange={(event) =>
                        setSelectedAddons((current) =>
                          event.target.checked
                            ? [...current, addon.id]
                            : current.filter((id) => id !== addon.id),
                        )
                      }
                    />
                    <i aria-hidden="true"><Check /></i>
                    <span>{addon.name}</span>
                    <b>+{money(addon.price)}</b>
                  </label>
                ))}
              </fieldset>
            )}
            {supportsOnionChoice(product) && (
              <fieldset className="product-detail-addons product-detail-modifiers">
                <legend>Лук бесплатно</legend>
                <label className={onionChoice === "with" ? "selected" : ""}>
                  <input type="checkbox" checked={onionChoice === "with"} onChange={(event) => setOnionChoice(event.target.checked ? "with" : "without")} />
                  <i aria-hidden="true"><Check /></i><span>С луком</span><b>0 ₽</b>
                </label>
              </fieldset>
            )}
            {modifierGroups.map((group) => {
              const selected = selectedModifiers.find((item) => item.groupId === group.id)?.optionIds || [];
              return (
                <fieldset className="product-detail-addons product-detail-modifiers" key={group.id}>
                  <legend>{group.name}{group.required ? " · обязательно" : ""}</legend>
                  {group.options.filter((item) => item.isActive).map((modifier) => (
                    <label className={selected.includes(modifier.id) ? "selected" : ""} key={modifier.id}>
                      <input type={group.selection === "single" ? "radio" : "checkbox"} name={`product-modifier-${product.id}-${group.id}`} checked={selected.includes(modifier.id)} onChange={(event) => setSelectedModifiers((current) => current.map((selection) => selection.groupId !== group.id ? selection : { ...selection, optionIds: group.selection === "single" ? [modifier.id] : event.target.checked ? [...selection.optionIds, modifier.id].slice(0, group.maxSelections) : selection.optionIds.filter((id) => id !== modifier.id) }))} />
                      <i aria-hidden="true"><Check /></i><span>{modifier.name}</span><b>{modifier.price ? `+${money(modifier.price)}` : "0 ₽"}</b>
                    </label>
                  ))}
                </fieldset>
              );
            })}
            <div className="product-detail-buy">
              <Quantity
                value={quantity}
                step={product.step || 1}
                displayValue={formatQuantity(product, quantity)}
                onChange={setQuantity}
              />
              <strong>{money(total)}</strong>
            </div>
            <button
              className="button primary"
              disabled={!product.isAvailable}
              onClick={() => onAdd(product, quantity, option, selectedAddons, selectedModifiers, supportsOnionChoice(product) ? onionChoice : "")}
            >
              <ShoppingBag size={19} />{" "}
              {product.isAvailable ? "Добавить в корзину" : "Недоступно"}
            </button>
          </div>
        </section>
        <section className="product-story" aria-label="О товаре">
          <div className="product-story-tabs" role="tablist" aria-label="Информация о товаре">
            <button type="button" role="tab" aria-selected={detailTab === "description"} onClick={() => setDetailTab("description")}>Описание</button>
            <button type="button" role="tab" aria-selected={detailTab === "details"} onClick={() => setDetailTab("details")}>Детали заказа</button>
          </div>
          <div className="product-story-content" role="tabpanel">
            <div><span className="product-story-kicker">Настоящий вкус</span><h2>{detailTab === "description" ? <>Сочность настоящего <em>шашлыка</em></> : <>Приготовим так, <em>как вам нравится</em></>}</h2><p>{detailTab === "description" ? product.description : `Порция: ${product.unit}. ${product.isAvailable ? "Блюдо доступно для заказа." : "Блюдо временно недоступно."} Выберите количество и доступные варианты выше.`}</p></div>
            <aside className="product-gallery-notes" aria-label="Наши преимущества">
              <div><Flame /><span><strong>Готовим на углях</strong><small>Настоящий аромат и вкус</small></span></div>
              <div><Leaf /><span><strong>Свежие продукты</strong><small>От проверенных поставщиков</small></span></div>
              <div><ChefHat /><span><strong>Готовим для вас</strong><small>После оформления заказа</small></span></div>
            </aside>
            <img className="product-story-image" src={images[activeImage] || "/assets/placeholder.svg"} alt={product.name} loading="lazy" width="640" height="420" />
          </div>
        </section>
        {!!related.length && (
          <section className="product-related">
            <div className="section-head">
              <h2>Вам также может понравиться</h2>
              <p>Ещё несколько блюд из этой категории.</p>
            </div>
            <div className="product-related-grid">
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  data={data}
                  onAdd={onAdd}
                  favorite={favorites.includes(item.id)}
                  onFavorite={toggleFavorite}
                />
              ))}
            </div>
          </section>
        )}
      </main>
      <HomeFooter settings={data.settings} />
    </div>
  );
}

function Quantity({
  value,
  step,
  displayValue,
  onChange,
}: {
  value: number;
  step: number;
  displayValue?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="quantity">
      <button
        type="button"
        onClick={() => onChange(Math.max(value - step, step))}
        aria-label="Уменьшить количество"
      >
        −
      </button>
      <span>{displayValue || value}</span>
      <button
        type="button"
        onClick={() => onChange(value + step)}
        aria-label="Увеличить количество"
      >
        +
      </button>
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
      className="drawer-shell"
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
    <div className="home-shell commerce-shell">
      <HomeHeader
        settings={data.settings}
        cartCount={cart.count}
        cartTotal={cart.subtotal}
        onCartOpen={onCartOpen}
        activeOrder={activeOrder}
      />
      <main className="cart-page">
        <div className="commerce-backdrop" aria-hidden="true">
          <img src="/assets/home-hero-cinematic.webp" alt="" />
        </div>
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
  if (!cart.detailed.length) {
    return (
      <div className={`empty-cart${compact ? " compact" : ""}`}>
        <img className="empty-cart-visual" src="/assets/basket-3d.png" alt="" aria-hidden="true" />
        {compact ? <h2>Пока пусто</h2> : <h2>Выберите блюдо по вкусу</h2>}
        <p>{compact ? "Выберите блюда — мы сохраним их здесь." : "Шашлык, шаурма и другие блюда уже ждут вас в меню."}</p>
        <Link className="button primary" to="/menu" onClick={onCheckout}>
          Смотреть меню <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    );
  }
  const cartRows = (
    <div className="cart-items">
      {cart.detailed.map((item, index) => (
        <article key={`${item.productId}-${index}`} className="cart-row">
          <img src={productDisplayImage(item.product)} alt="" />
          <div>
            <strong>{item.product.name}</strong>
            {item.option && <small>{item.option}</small>}
            {item.addons.length ? (
              <small>{item.addons.map((addon) => addon.name).join(", ")}</small>
            ) : null}
            {supportsOnionChoice(item.product) && <small>{item.onionChoice === "with" ? "С луком" : "Без лука"}</small>}
            {item.modifiers.length ? <small>{item.modifiers.flatMap((selection) => selection.options.map((option) => `${selection.group.name}: ${option.name}`)).join(" · ")}</small> : null}
            <Quantity
              value={item.quantity}
              step={item.product.step || 1}
              displayValue={formatQuantity(item.product, item.quantity)}
              onChange={(value) => cart.update(index, value)}
            />
          </div>
          <div className="cart-row-end">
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
            <h1 id={titleId}>В корзине</h1>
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
  const navigate = useNavigate();
  const pendingOrder = useRef<{ key: string; body: string } | null>(null);
  const submitting = useRef(false);
  const [checkoutQuote, setCheckoutQuote] = useState<{ discount: number; total: number; deliveryPrice: number } | null>(null);
  const [deliveryType, setDeliveryType] = useState<"delivery" | "pickup">(
    "delivery",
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
    pickupPointId: "",
    comment: "",
  });

  useEffect(() => trackEvent("checkout_started", { value: cart.total }), []);
  useEffect(() => {
    if (!cart.promoCode || !cart.items.length) { setCheckoutQuote(null); return; }
    setCheckoutQuote(null);
    let active = true;
    apiFetch("/api/promotions/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: cart.items, deliveryType, promoCode: cart.promoCode }) })
      .then(async (response) => { const quote = await response.json(); if (active) setCheckoutQuote(response.ok ? quote : null); })
      .catch(() => { if (active) setCheckoutQuote(null); });
    return () => { active = false; };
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
    };
    const body = JSON.stringify(payload);
    if (!pendingOrder.current || pendingOrder.current.body !== body) {
      pendingOrder.current = { key: crypto.randomUUID(), body };
    }
    try {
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
        trackEvent("checkout_error", {
          errorCode: json.code || `http_${response.status}`,
        });
        return;
      }
      localStorage.setItem("last-order", JSON.stringify(json.order));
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
      navigate(`/order/${json.order.trackingToken}`);
    } catch {
      setError(
        "Нет связи с сервером. Проверьте интернет: корзина сохранена, можно повторить отправку.",
      );
      trackEvent("checkout_error", { errorCode: "network" });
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

  const visibleQuote = checkoutQuote ?? (deliveryType === "pickup"
    ? { discount: 0, deliveryPrice: 0, total: cart.subtotal }
    : null);

  return (
    <div className="home-shell commerce-shell">
      <HomeHeader
        settings={data.settings}
        cartCount={cart.count}
        cartTotal={cart.subtotal}
        onCartOpen={onCartOpen}
        activeOrder={activeOrder}
      />
      <main className="checkout-page">
        <div className="checkout-hero" aria-hidden="true">
          <img src="/assets/chicken-skewer-reference-v1.jpg" alt="" />
        </div>
        <div className="home-container checkout-wrap">
          <Link className="checkout-back" to="/cart">
            <ArrowLeft aria-hidden="true" /> Вернуться в корзину
          </Link>
          <div className="page-head">
            <p>Оформление заказа</p>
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
              <section className="checkout-step checkout-step-fulfillment" aria-labelledby="checkout-fulfillment-title">
              <h2 id="checkout-fulfillment-title"><span className="checkout-step-number">1</span>Способ получения</h2>
              <div className="segmented checkout-fulfillment-options">
                <button
                  type="button"
                  className={deliveryType === "delivery" ? "active" : ""}
                  aria-pressed={deliveryType === "delivery"}
                  onClick={() => setDeliveryType("delivery")}
                >
                  <Bike aria-hidden="true" /><span><strong>Доставка</strong><small>Привезём к вам домой</small></span><Check className="checkout-option-check" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={deliveryType === "pickup" ? "active" : ""}
                  aria-pressed={deliveryType === "pickup"}
                  onClick={() => setDeliveryType("pickup")}
                >
                  <Store aria-hidden="true" /><span><strong>Самовывоз</strong><small>Заберу в киоске</small></span><Check className="checkout-option-check" aria-hidden="true" />
                </button>
              </div>
              </section>
              <section className="checkout-step checkout-step-address" aria-labelledby="checkout-address-title">
                <h2 id="checkout-address-title"><span className="checkout-step-number">2</span>{deliveryType === "delivery" ? "Адрес доставки" : "Точка самовывоза"}</h2>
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
                        setForm({ ...form, address: event.target.value });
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
                          setForm({ ...form, apartment: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Подъезд
                      <input
                        inputMode="numeric"
                        value={form.entrance}
                        onChange={(event) =>
                          setForm({ ...form, entrance: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Этаж
                      <input
                        inputMode="numeric"
                        value={form.floor}
                        onChange={(event) =>
                          setForm({ ...form, floor: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Домофон
                      <input
                        value={form.intercom}
                        onChange={(event) =>
                          setForm({ ...form, intercom: event.target.value })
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
                      setForm({ ...form, pickupPointId: event.target.value })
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
                <h2 id="checkout-contact-title"><span className="checkout-step-number">3</span>Контактные данные</h2>
                <div className="checkout-contact-fields">
                  <label>Ваше имя<span className="checkout-input-wrap"><UserRound aria-hidden="true" /><input required minLength={2} autoComplete="name" value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} placeholder="Как к вам обращаться" /></span></label>
                  <label>Телефон<span className="checkout-input-wrap"><Phone aria-hidden="true" /><input required title="Введите номер в формате +7 (900) 000-00-00" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: formatRussianPhone(event.target.value) })} placeholder="+7 (___) ___-__-__" /></span></label>
                </div>
              </section>
              <section className="checkout-step checkout-step-payment" aria-labelledby="checkout-payment-title">
                <h2 id="checkout-payment-title"><span className="checkout-step-number">4</span>Способ оплаты при получении</h2>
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
              <section className="checkout-step checkout-step-comment" aria-labelledby="checkout-comment-title">
                <h2 id="checkout-comment-title"><span className="checkout-step-number">5</span><span className="checkout-step-title">Комментарий к заказу <small>по желанию</small></span></h2>
                <label><span className="sr-only">Комментарий к заказу</span><span className="checkout-input-wrap checkout-textarea-wrap"><MessageCircle aria-hidden="true" /><textarea value={form.comment} onChange={(event) => setForm({ ...form, comment: event.target.value })} placeholder="Например: без лука, больше соуса и т. д." /></span></label>
              </section>
              {error && <p className="form-error">{error}</p>}
            </div>
            <aside className="summary-panel">
              <div className="checkout-summary-head"><div><h2>Ваш заказ</h2><span>{cart.detailed.length} {new Intl.PluralRules("ru").select(cart.detailed.length) === "one" ? "позиция" : new Intl.PluralRules("ru").select(cart.detailed.length) === "few" ? "позиции" : "позиций"}</span></div><Link to="/cart" aria-label="Изменить состав заказа"><ArrowRight aria-hidden="true" /> Изменить</Link></div>
              <CartContent data={data} cart={cart} compact checkoutSummary checkoutQuote={visibleQuote} />
              {cart.promoCode && <div className="checkout-promo-summary" role="status">{checkoutQuote ? <>Промокод {cart.promoCode}: скидка {money(checkoutQuote.discount)}. Итого {money(checkoutQuote.total)}.</> : <>Промокод {cart.promoCode} будет проверен при оформлении заказа.</>}</div>}
              <button
                className="button primary full checkout-submit"
                disabled={busy}
                aria-busy={busy}
              >
                {busy ? "Оформляем..." : "Подтвердить заказ →"}
              </button>
              <p className="cart-security">
                <ShieldCheck aria-hidden="true" /> Данные используются только для оформления заказа. Корзина очистится после подтверждения.
              </p>
            </aside>
          </form>
        </div>
      </main>
      <HomeFooter settings={data.settings} />
    </div>
  );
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
  const [params] = useSearchParams();
  const orderNumber =
    params.get("order") ||
    (() => {
      try {
        return (JSON.parse(localStorage.getItem("last-order") || "{}") as Order)
          .orderNumber;
      } catch {
        return "";
      }
    })();
  const token = localStorage.getItem("activeOrderTrackingToken") || "";
  return (
    <div className="home-shell success-shell">
      <HomeHeader
        settings={settings}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onCartOpen={onCartOpen}
        activeOrder={activeOrder}
      />
      <main className="success-page">
        <div className="success-mark">
          <Check />
        </div>
        <p className="eyebrow">Заказ подтверждён сервером</p>
        <h1>Заказ принят</h1>
        <p>
          Мы получили ваш заказ и передали его команде. Оплата производится при
          получении.
        </p>
        {orderNumber && (
          <div className="order-number">
            <small>Номер заказа</small>
            <strong>#{orderNumber}</strong>
          </div>
        )}
        <div className="hero-actions">
          {token && (
            <Link
              className="button primary"
              to={`/order/${encodeURIComponent(token)}`}
            >
              Следить за заказом <ArrowRight />
            </Link>
          )}
          <Link className="button ghost" to="/menu">
            Вернуться в меню
          </Link>
          <a
            className="button ghost"
            href={`https://t.me/${settings.telegramOrders.replace("@", "")}`}
            target="_blank"
            rel="noreferrer"
          >
            <Send /> Написать в Telegram
          </a>
        </div>
      </main>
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
  return (
    <main className="order-status-state">
      <span>
        <Flame aria-hidden="true" />
      </span>
      <p>Статус заказа</p>
      <h1>{title}</h1>
      <div>{text}</div>
      {action && onAction && (
        <button type="button" onClick={onAction}>
          <RefreshCw aria-hidden="true" /> {action}
        </button>
      )}
      <Link to="/">
        Вернуться на главную <ArrowRight aria-hidden="true" />
      </Link>
    </main>
  );
}

function orderHeroCopy(order: TrackingOrder) {
  if (order.status === "new")
    return {
      title: "Заказ",
      accent: "создан",
      lead: "Мы получили заказ. Как только команда подтвердит его, статус обновится автоматически.",
    };
  if (["accepted", "preparing"].includes(order.status))
    return {
      title: "Ваш заказ",
      accent: "готовится",
      lead: "Команда уже готовит ваши блюда. Здесь отображается только подтверждённый сервером статус.",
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
    <div className={`order-status-shell home-shell status-${order.status}`}>
      {header}
      <main>
        <section
          className="order-status-hero"
          aria-labelledby="order-status-title"
        >
          <img
            src="/assets/home-hero-cinematic.webp"
            alt=""
            width="1792"
            height="1024"
            fetchPriority="high"
            decoding="async"
          />
          <div className="order-status-hero-overlay" />
          <div className="order-status-container order-status-hero-copy">
            <p className="order-status-eyebrow">
              <Flame aria-hidden="true" /> Статус заказа
            </p>
            <h1 id="order-status-title">
              {hero.title}
              <strong>{hero.accent}</strong>
            </h1>
            <p>{hero.lead}</p>
            <span className="order-status-handwrite" aria-hidden="true">
              Готовим
              <br />с любовью!
            </span>
          </div>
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
                  index < currentIndex || order.status === "completed";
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
                Здесь отображаются только подтверждённые данные заказа — без
                вымышленных имён и геопозиции.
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

type DeliveryProps = {
  data: Bootstrap;
  cartCount: number;
  cartTotal: number;
  onCartOpen: () => void;
  activeOrder: TrackingOrder | null;
};

function Delivery({
  data,
  cartCount,
  cartTotal,
  onCartOpen,
  activeOrder,
}: DeliveryProps) {
  const { settings } = data;
  const location = useLocation();
  const kioskRailRef = useRef<HTMLDivElement>(null);
  const [activeKiosk, setActiveKiosk] = useState(0);
  const [canScrollKiosks, setCanScrollKiosks] = useState({
    previous: false,
    next: true,
  });
  const points = data.pickupPoints.filter((point) => point.isActive);
  const pickupPoint =
    points.find((point) =>
      point.address.toLocaleLowerCase("ru-RU").includes("бульвар победы"),
    ) || points[0];
  const regionNames = settings.deliveryRegions
    .split(/\r?\n/)
    .map((region) => region.trim().replace(/\s+Воронежа$/i, ""))
    .filter(Boolean);
  const deliveryZone =
    regionNames.join(" и ") || "Правый берег и Центральный район";
  const aggregatorLinks = [
    { name: "Яндекс Еда", url: settings.yandexFoodUrl, className: "yandex" },
    {
      name: "Delivery Club",
      url: settings.deliveryUrl,
      className: "delivery-club",
    },
  ];

  useEffect(() => {
    if (location.hash === "#kiosks") {
      window.requestAnimationFrame(() =>
        document
          .getElementById("kiosks")
          ?.scrollIntoView({ behavior: "smooth" }),
      );
    }
  }, [location.hash]);

  useEffect(() => {
    const update = () => updateActiveKiosk();
    const frame = window.requestAnimationFrame(update);
    window.addEventListener("resize", update);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
    };
  }, [points.length]);

  const scrollKiosks = (direction: -1 | 1) => {
    const rail = kioskRailRef.current;
    if (!rail) return;
    const maxScroll = Math.max(rail.scrollWidth - rail.clientWidth, 0);
    const step =
      points.length > 1 ? maxScroll / (points.length - 1) : maxScroll;
    rail.scrollBy({
      left: direction * Math.max(step, 280),
      behavior: "smooth",
    });
  };

  const selectKiosk = (index: number) => {
    const rail = kioskRailRef.current;
    if (!rail) return;
    const maxScroll = Math.max(rail.scrollWidth - rail.clientWidth, 0);
    rail.scrollTo({
      left: points.length > 1 ? (maxScroll * index) / (points.length - 1) : 0,
      behavior: "smooth",
    });
  };

  const updateActiveKiosk = () => {
    const rail = kioskRailRef.current;
    if (!rail || !rail.children.length) return;
    const maxScroll = Math.max(rail.scrollWidth - rail.clientWidth, 0);
    const progress = maxScroll > 0 ? rail.scrollLeft / maxScroll : 0;
    setActiveKiosk(Math.round(progress * Math.max(points.length - 1, 0)));
    setCanScrollKiosks({
      previous: rail.scrollLeft > 2,
      next: rail.scrollLeft < maxScroll - 2,
    });
  };

  return (
    <div className="delivery-page">
      <HomeHeader
        settings={settings}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onCartOpen={onCartOpen}
        activePath="/delivery"
        activeOrder={activeOrder}
      />
      <main>
        <section
          className="delivery-cinematic"
          aria-labelledby="delivery-title"
        >
          <div className="delivery-cinematic-media" aria-hidden="true">
            <img
              src="/assets/home-hero-cinematic.webp"
              alt=""
              width="1792"
              height="1024"
              fetchPriority="high"
              decoding="async"
            />
          </div>
          <div className="delivery-cinematic-inner home-container">
            <div className="delivery-copy">
              <p className="delivery-eyebrow">Доставка</p>
              <h1 id="delivery-title">
                Доставка{" "}
                <span>
                  и <strong>самовывоз</strong>
                </span>
              </h1>
              <p className="delivery-lead">
                Быстро, горячо, с любовью! Доставляем ваш любимый шашлык по
                Правому берегу и Центральному району Воронежа.
              </p>
              <Link className="urban-link-button urban-link-button--primary secondary-hero-cta" to="/menu">Выбрать блюда <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
            <p className="delivery-handwrite" aria-hidden="true">
              Доставим
              <br />
              горячим!
            </p>
            <div className="delivery-info-grid">
              <article>
                <span className="delivery-info-icon">
                  <Bike />
                </span>
                <div>
                  <h2>Доставка курьером</h2>
                  <strong>{settings.workHours}</strong>
                  <p>
                    При заказе до {money(settings.freeDeliveryFrom)}{" "}
                    <b>{money(settings.deliveryPrice)}</b>
                    <br />
                    При заказе от {money(settings.freeDeliveryFrom)}{" "}
                    <b>бесплатно</b>
                  </p>
                </div>
              </article>
              <article>
                <span className="delivery-info-icon">
                  <ShoppingBag />
                </span>
                <div>
                  <h2>Самовывоз</h2>
                  <strong>{pickupPoint?.address || "Адрес уточняется"}</strong>
                  {pickupPoint?.comment && (
                    <p>
                      {pickupPoint.comment}
                      <br />
                      <b>{pickupPoint.hours || settings.workHours}</b>
                    </p>
                  )}
                </div>
              </article>
              <article>
                <span className="delivery-info-icon">
                  <Target />
                </span>
                <div>
                  <h2>Зона доставки</h2>
                  <strong>{deliveryZone}</strong>
                  <p>Доставляем только по указанным районам Воронежа.</p>
                </div>
              </article>
            </div>
            <div className="delivery-services">
              <p>
                Также вы можете
                <br />
                заказать через
              </p>
              {aggregatorLinks.map((service) =>
                service.url ? (
                  <a
                    className={service.className}
                    href={service.url}
                    target="_blank"
                    rel="noreferrer"
                    key={service.name}
                  >
                    <i />
                    {service.name}
                  </a>
                ) : (
                  <span className={service.className} key={service.name}>
                    <i />
                    {service.name}
                  </span>
                ),
              )}
              {aggregatorLinks.some((service) => service.url) && (
                <a
                  className="delivery-services-action"
                  href={aggregatorLinks.find((service) => service.url)?.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Открыть сервис доставки"
                >
                  <ArrowRight />
                </a>
              )}
            </div>
          </div>
        </section>

        <section
          className="delivery-kiosks"
          id="kiosks"
          aria-labelledby="kiosks-title"
        >
          <div className="home-container">
            <div className="delivery-kiosks-head">
              <div>
                <p>Наши киоски</p>
                <h2 id="kiosks-title">
                  Наши точки <strong>в Воронеже</strong>
                </h2>
                <span>
                  Всегда рядом, чтобы радовать вас настоящим шашлыком на углях.
                </span>
              </div>
              {points[0] && (
                <a
                  href={
                    points[0].mapUrl ||
                    `https://yandex.ru/maps/?text=${encodeURIComponent(`Воронеж, ${points[0].address}`)}`
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  <MapPin /> Смотреть на карте <ArrowRight />
                </a>
              )}
            </div>
            {points.length ? (
              <>
                <div className="delivery-kiosk-carousel">
                  <button
                    className="delivery-carousel-arrow previous"
                    type="button"
                    onClick={() => scrollKiosks(-1)}
                    disabled={!canScrollKiosks.previous}
                    aria-label="Предыдущая точка"
                  >
                    <ChevronLeft />
                  </button>
                  <div
                    className="delivery-kiosk-track"
                    ref={kioskRailRef}
                    onScroll={updateActiveKiosk}
                  >
                    {points.map((point, index) => {
                      const routeUrl =
                        point.mapUrl ||
                        `https://yandex.ru/maps/?text=${encodeURIComponent(`Воронеж, ${point.address}`)}`;
                      const isRoundTheClock = /круглосуточ|24\s*\/\s*7/i.test(
                        point.hours,
                      );
                      return (
                        <article
                          className={
                            index === 0
                              ? "delivery-kiosk-card featured"
                              : "delivery-kiosk-card"
                          }
                          key={point.id}
                        >
                          <div className="delivery-kiosk-photo">
                            <img
                              src="/assets/home-kiosk-evening.webp"
                              alt="Фирменный киоск Шашлык Лайк вечером"
                              width="1792"
                              height="1024"
                              loading="lazy"
                              decoding="async"
                            />
                            {isRoundTheClock && <span>24/7</span>}
                          </div>
                          <div className="delivery-kiosk-body">
                            <div>
                              <h3>{point.address}</h3>
                              {point.comment && (
                                <p>
                                  {point.comment}
                                  {point.name === "ШашлычОК" ? (
                                    <>
                                      <br />({point.name})
                                    </>
                                  ) : null}
                                </p>
                              )}
                            </div>
                            <div className="delivery-kiosk-bottom">
                              <span>
                                <Clock3 />{" "}
                                {isRoundTheClock
                                  ? "Круглосуточно"
                                  : point.hours || settings.workHours}
                              </span>
                              <a
                                href={routeUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Построить маршрут <ArrowRight />
                              </a>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  <button
                    className="delivery-carousel-arrow next"
                    type="button"
                    onClick={() => scrollKiosks(1)}
                    disabled={!canScrollKiosks.next}
                    aria-label="Следующая точка"
                  >
                    <ChevronRight />
                  </button>
                </div>
                <div
                  className="delivery-carousel-dots"
                  aria-label="Навигация по точкам"
                >
                  {points.map((point, index) => (
                    <button
                      type="button"
                      className={activeKiosk === index ? "active" : ""}
                      aria-label={`Показать точку ${point.address}`}
                      onClick={() => selectKiosk(index)}
                      key={point.id}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="delivery-kiosks-empty">
                <MapPin />
                <h3>Адреса уточняются</h3>
                <p>Активные точки появятся здесь после добавления в админке.</p>
              </div>
            )}
          </div>
        </section>
      </main>
      <HomeFooter settings={settings} />
    </div>
  );
}

type AboutProps = {
  settings: Settings;
  cartCount: number;
  cartTotal: number;
  onCartOpen: () => void;
  activeOrder: TrackingOrder | null;
};

function About({
  settings,
  cartCount,
  cartTotal,
  onCartOpen,
  activeOrder,
}: AboutProps) {
  const benefits = [
    {
      title: "Качество",
      text: "Вкус, который хочется повторить.",
      icon: <Beef />,
      position: "left",
    },
    {
      title: "Натуральные продукты",
      text: "Свежие продукты и ингредиенты для любимых блюд.",
      icon: <Leaf />,
      position: "center",
    },
    {
      title: "Опыт",
      text: "Знаем, каким должен быть настоящий вкус блюд на углях.",
      icon: <ChefHat />,
      position: "experience",
    },
    {
      title: "Команда",
      text: "Готовим для вас с вниманием к вкусу и качеству.",
      icon: <Users />,
      position: "right",
    },
  ];

  return (
    <div className="about-page">
      <HomeHeader
        settings={settings}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onCartOpen={onCartOpen}
        activePath="/about"
        activeOrder={activeOrder}
      />
      <div className="about-content">
        <section className="about-cinematic" aria-labelledby="about-title">
          <div className="about-cinematic-media" aria-hidden="true">
            <img
              src="/assets/home-hero-cinematic.webp"
              alt=""
              width="1792"
              height="1024"
              fetchPriority="high"
              decoding="async"
            />
          </div>
          <div className="about-hero-inner home-container">
            <div className="about-copy">
              <p className="about-eyebrow">О нас</p>
              <h1 id="about-title">
                Больше чем <strong>шашлык</strong>
              </h1>
              <p className="about-lead">
                Шашлык Лайк × ШашлычОК — две сети, которые объединяет любовь к
                настоящему шашлыку, качественным продуктам и вкусу блюд,
                приготовленных на углях.
              </p>
              <Link className="urban-link-button urban-link-button--primary secondary-hero-cta" to="/menu">Смотреть меню <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
            <p className="about-handwrite" aria-hidden="true">
              Настоящий
              <br />
              вкус на углях!
            </p>
            <div className="about-promises" aria-label="Наши принципы">
              <div>
                <Leaf />
                <span>
                  <strong>Свежее</strong>
                  <small>любимые продукты</small>
                </span>
              </div>
              <div>
                <Flame />
                <span>
                  <strong>На углях</strong>
                  <small>настоящий вкус</small>
                </span>
              </div>
              <div>
                <Heart />
                <span>
                  <strong>С любовью</strong>
                  <small>готовим для вас</small>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          className="about-values home-container"
          aria-label="Ценности бренда"
        >
          {benefits.map((benefit, index) => (
            <article
              className={`about-value-card ${benefit.position}`}
              key={benefit.title}
            >
              <span className="about-value-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <span className="about-value-icon">{benefit.icon}</span>
                <h2>{benefit.title}</h2>
                <p>{benefit.text}</p>
              </div>
            </article>
          ))}
        </section>

        <figure className="about-brand-photo">
          <div className="about-photo-frame">
            <BrandLogo className="about-official-logo" />
            <i aria-hidden="true" />
            <b aria-hidden="true" />
          </div>
          <figcaption>Фирменный знак</figcaption>
          <p aria-hidden="true">
            Всегда рады
            <br />
            вас видеть!
          </p>
          <div
            className="about-stamp"
            aria-label="Шашлык Лайк и ШашлычОК, Воронеж"
          >
            <svg viewBox="0 0 180 180" aria-hidden="true">
              <defs>
                <path
                  id="about-stamp-path"
                  d="M 24 90 A 66 66 0 1 1 156 90 A 66 66 0 1 1 24 90"
                />
              </defs>
              <circle cx="90" cy="90" r="73" />
              <text>
                <textPath href="#about-stamp-path" startOffset="2%">
                  ШАШЛЫК ЛАЙК × ШАШЛЫЧОК • ВОРОНЕЖ •{" "}
                </textPath>
              </text>
            </svg>
            <Flame aria-hidden="true" />
          </div>
        </figure>
      </div>
      <HomeFooter settings={settings} />
    </div>
  );
}

type ContactsProps = {
  data: Bootstrap;
  cartCount: number;
  cartTotal: number;
  onCartOpen: () => void;
  activeOrder: TrackingOrder | null;
};

function Contacts({
  data,
  cartCount,
  cartTotal,
  onCartOpen,
  activeOrder,
}: ContactsProps) {
  const { settings } = data;
  const points = data.pickupPoints.filter((point) => point.isActive);
  const pickupPoint =
    points.find((point) =>
      point.address.toLocaleLowerCase("ru-RU").includes("бульвар победы"),
    ) || points[0];
  const deliveryZone =
    settings.deliveryRegions
      .split(/\r?\n/)
      .map((region) => region.trim().replace(/\s+Воронежа$/i, ""))
      .filter(Boolean)
      .join(" и ") || "Правый берег и Центральный район";
  const secondaryPhone = formatRussianPhone(settings.phone);
  const telegramChannel = settings.telegramBrand.toLowerCase();
  const telegramSupport = settings.telegramOrders.toLowerCase();
  const mapHref =
    points[0]?.mapUrl ||
    `https://yandex.ru/maps/?text=${encodeURIComponent("Шашлык Лайк ШашлычОК Воронеж")}`;

  return (
    <div className="contacts-page">
      <HomeHeader
        settings={settings}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onCartOpen={onCartOpen}
        activePath="/contacts"
        activeOrder={activeOrder}
      />
      <main>
        <section className="contacts-hero" aria-labelledby="contacts-title">
          <div className="contacts-hero-inner home-container">
            <div className="contacts-intro">
              <p className="contacts-eyebrow">Контакты</p>
              <h1 id="contacts-title">
                Всегда <strong>на связи</strong>
              </h1>
              <p>
                Отвечаем на вопросы, принимаем заказы и ждём вас в наших киосках
                в Воронеже.
              </p>
              <Link className="urban-link-button urban-link-button--primary secondary-hero-cta" to="/menu">Перейти в меню <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
            <p className="contacts-handwrite" aria-hidden="true">
              Ждём вас в наших
              <br />
              киосках!
            </p>
            <div className="contacts-actions" aria-label="Способы связи">
              <a href={phoneHref(homePrimaryPhone)}>
                <span className="contacts-action-icon">
                  <Phone />
                </span>
                <span>
                  <small>Заказы и доставка</small>
                  <strong>{homePrimaryPhone}</strong>
                </span>
                <ArrowRight />
              </a>
              <a href={phoneHref(secondaryPhone)}>
                <span className="contacts-action-icon">
                  <Phone />
                </span>
                <span>
                  <small>Вопросы и поддержка</small>
                  <strong>{secondaryPhone}</strong>
                </span>
                <ArrowRight />
              </a>
              <a
                className="telegram"
                href={`https://t.me/${telegramChannel.replace("@", "")}`}
                target="_blank"
                rel="noreferrer"
              >
                <span className="contacts-action-icon">
                  <Send />
                </span>
                <span>
                  <small>Наш канал в Telegram</small>
                  <strong>{telegramChannel}</strong>
                </span>
                <ArrowRight />
              </a>
              <a
                className="telegram"
                href={`https://t.me/${telegramSupport.replace("@", "")}`}
                target="_blank"
                rel="noreferrer"
              >
                <span className="contacts-action-icon">
                  <MessageCircle />
                </span>
                <span>
                  <small>Поддержка в Telegram</small>
                  <strong>{telegramSupport}</strong>
                </span>
                <ArrowRight />
              </a>
            </div>
          </div>
        </section>

        <section
          className="contacts-logistics home-container"
          aria-label="Доставка, самовывоз и карта"
        >
          <div className="contacts-delivery-grid">
            <article>
              <span className="contacts-info-icon">
                <Clock3 />
              </span>
              <div>
                <h2>Доставка курьером</h2>
                <strong>{settings.workHours}</strong>
                <p>
                  При заказе до {money(settings.freeDeliveryFrom)}{" "}
                  <b>{money(settings.deliveryPrice)}</b>
                  <br />
                  При заказе от {money(settings.freeDeliveryFrom)}{" "}
                  <b>бесплатно</b>
                </p>
              </div>
            </article>
            <article>
              <span className="contacts-info-icon">
                <ShoppingBag />
              </span>
              <div>
                <h2>Самовывоз</h2>
                <strong>{pickupPoint?.address || "Адрес уточняется"}</strong>
                <p>
                  {pickupPoint?.comment || "Комментарий к адресу уточняется"}
                  {pickupPoint?.name === "ШашлычОК" ? (
                    <>
                      <br />({pickupPoint.name})
                    </>
                  ) : null}
                  <br />
                  <b>{pickupPoint?.hours || settings.workHours}</b>
                </p>
              </div>
            </article>
            <article>
              <span className="contacts-info-icon">
                <Target />
              </span>
              <div>
                <h2>Зона доставки</h2>
                <strong>{deliveryZone}</strong>
                <p>Доставляем только по указанным районам Воронежа.</p>
              </div>
            </article>
          </div>
          <a
            className="contacts-map"
            href={mapHref}
            target="_blank"
            rel="noreferrer"
            aria-label="Открыть подтверждённые адреса киосков в Яндекс Картах"
          >
            <div className="contacts-map-top">
              <span>
                <MapPin /> Наши киоски на карте
              </span>
              <ArrowRight />
            </div>
            <div className="contacts-map-lines" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <b />
              <b />
              <b />
              <b />
            </div>
            <div className="contacts-map-copy">
              <strong>Воронеж</strong>
              <span>Открыть подтверждённые адреса в Яндекс Картах</span>
            </div>
          </a>
        </section>

        <section
          className="contacts-kiosks"
          aria-labelledby="contacts-kiosks-title"
        >
          <div className="home-container">
            <div className="contacts-kiosks-head">
              <div>
                <p>Наши киоски</p>
                <h2 id="contacts-kiosks-title">Наши киоски</h2>
                <span>Выберите ближайшую точку и постройте маршрут.</span>
              </div>
              <a href={mapHref} target="_blank" rel="noreferrer">
                Смотреть все <ArrowRight />
              </a>
            </div>
            <div className="contacts-kiosk-grid">
              {points.map((point, index) => {
                const routeUrl =
                  point.mapUrl ||
                  `https://yandex.ru/maps/?text=${encodeURIComponent(`Воронеж, ${point.address}`)}`;
                const isRoundTheClock = /круглосуточ|24\s*\/\s*7/i.test(
                  point.hours,
                );
                return (
                  <article
                    className={
                      index === 0
                        ? "contacts-kiosk-card featured"
                        : "contacts-kiosk-card"
                    }
                    key={point.id}
                  >
                    <div className="contacts-kiosk-photo">
                      <img
                        src="/assets/home-kiosk-evening.webp"
                        alt="Брендированная визуализация фирменной точки"
                        width="1792"
                        height="1024"
                        loading="lazy"
                        decoding="async"
                      />
                      <small>Фирменная визуализация</small>
                      {isRoundTheClock && <span>24/7</span>}
                    </div>
                    <div className="contacts-kiosk-body">
                      <h3>{point.address}</h3>
                      {point.comment && (
                        <p>
                          {point.comment}
                          {point.name === "ШашлычОК" ? (
                            <>
                              <br />({point.name})
                            </>
                          ) : null}
                        </p>
                      )}
                      <div>
                        <span>
                          <Clock3 />{" "}
                          {isRoundTheClock
                            ? "Круглосуточно"
                            : point.hours || settings.workHours}
                        </span>
                        <a href={routeUrl} target="_blank" rel="noreferrer">
                          Построить маршрут <ArrowRight />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <HomeFooter settings={settings} />
    </div>
  );
}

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

function can(admin: AdminBootstrap, permission: string) {
  return admin.permissions.includes(permission);
}

function Admin({
  onChanged,
  themeMode,
  activeTheme,
  onThemeMode,
}: {
  onChanged: () => void;
  themeMode: ThemeMode;
  activeTheme: ActiveTheme;
  onThemeMode: (mode: ThemeMode) => void;
}) {
  const [token, setToken] = useState(localStorage.getItem("admin-token") || "");
  const [loginName, setLoginName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [admin, setAdmin] = useState<AdminBootstrap | null>(null);
  const [tab, setTab] = useState("dashboard");
  const [busy, setBusy] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [success, setSuccess] = useState("");

  async function load(nextToken = token) {
    try {
      const response = await apiFetch("/api/admin/bootstrap", {
        headers: { authorization: `Bearer ${nextToken}` },
      });
      if (response.status === 401 || response.status === 403) {
        setToken("");
        setAdmin(null);
        localStorage.removeItem("admin-token");
        setError("Сессия завершена. Войдите снова.");
        return false;
      }
      if (!response.ok) throw new Error("Admin API unavailable");
      setAdmin(await response.json());
      return true;
    } catch {
      setError("Нет связи с сервером админки. Проверьте API и повторите.");
      return false;
    }
  }

  useEffect(() => {
    if (token) void load(token);
    if (!token) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void load(token);
    };
    const timer = window.setInterval(refresh, 10_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [token]);

  async function login(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ login: loginName, password }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(json.error || "Не удалось войти");
        return;
      }
      localStorage.setItem("admin-token", json.token);
      setToken(json.token);
      await load(json.token);
    } catch {
      setError("Нет связи с сервером. Проверьте адрес API и CORS.");
    } finally {
      setBusy(false);
    }
  }

  async function authorized(url: string, init: RequestInit = {}) {
    setError("");
    setSuccess("");
    try {
      const response = await apiFetch(url, {
        ...init,
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
          ...(init.headers || {}),
        },
      });
      if (!response.ok) {
        const json = await response.json().catch(() => ({}));
        setError(json.error || "Не удалось сохранить изменения");
        await load();
        return;
      }
      await load();
      onChanged();
      setSuccess("Изменения сохранены");
      window.setTimeout(() => setSuccess(""), 2600);
    } catch {
      setError("Изменения не сохранены: нет связи с сервером.");
    }
  }

  async function uploadImage(file: File) {
    if (
      !/^image\/(png|jpeg|webp)$/.test(file.type) ||
      file.size > 5 * 1024 * 1024
    )
      throw new Error("Используйте PNG, JPG или WebP до 5 МБ");
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () =>
        reject(new Error("Не удалось прочитать изображение"));
      reader.readAsDataURL(file);
    });
    const response = await apiFetch("/api/admin/uploads", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ dataUrl }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok)
      throw new Error(payload.error || "Не удалось загрузить изображение");
    return String(payload.url);
  }

  function logout() {
    localStorage.removeItem("admin-token");
    setToken("");
    setAdmin(null);
  }

  if (!token || !admin) {
    return (
      <section className="admin-login">
        <div className="admin-login-theme">
          <ThemeToggle
            mode={themeMode}
            activeTheme={activeTheme}
            onChange={onThemeMode}
          />
        </div>
        <form onSubmit={login}>
          <div className="admin-login-brand">
            <span className="admin-flame-mark">
              <Flame aria-hidden="true" />
            </span>
            <span>Шашлык Лайк</span>
          </div>
          <h1>АДМИН-ПАНЕЛЬ</h1>
          <p>Используйте выданные вам данные сотрудника.</p>
          <label>
            Логин
            <input
              autoComplete="username"
              value={loginName}
              onChange={(event) => setLoginName(event.target.value)}
              placeholder="Логин"
            />
          </label>
          <label>
            Пароль
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Пароль"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="button primary" disabled={busy} aria-busy={busy}>
            {busy ? "Входим..." : "Войти"}
          </button>
        </form>
      </section>
    );
  }

  const tabs = [
    { id: "dashboard", label: "Главная", icon: <House />, visible: true },
    {
      id: "orders",
      label: "Заказы",
      icon: <ShoppingBag />,
      visible: can(admin, "orders.view"),
    },
    {
      id: "products",
      label: "Меню / Товары",
      icon: <Beef />,
      visible:
        can(admin, "products.view") ||
        can(admin, "products.edit") ||
        can(admin, "products.availability"),
    },
    {
      id: "categories",
      label: "Категории",
      icon: <Grid2X2 />,
      visible: can(admin, "products.edit"),
    },
    { id: "sets", label: "Сеты", icon: <Package />, visible: can(admin, "products.edit") },
    {
      id: "addons",
      label: "Дополнения",
      icon: <Plus />,
      visible: can(admin, "products.edit"),
    },
    { id: "promotions", label: "Промокоды", icon: <Star />, visible: can(admin, "products.price_edit") },
    {
      id: "pickup",
      label: "Киоски",
      icon: <Store />,
      visible: can(admin, "settings.manage"),
    },
    {
      id: "clients",
      label: "Клиенты",
      icon: <UserRound />,
      visible: can(admin, "orders.manage"),
    },
    {
      id: "users",
      label: "Сотрудники",
      icon: <Users />,
      visible: can(admin, "users.view"),
    },
    {
      id: "analytics",
      label: "Аналитика",
      icon: <Target />,
      visible: can(admin, "analytics.basic"),
    },
    { id: "profile", label: "Профиль", icon: <UserRound />, visible: true },
    {
      id: "settings",
      label: "Настройки",
      icon: <SlidersHorizontal />,
      visible: can(admin, "settings.manage"),
    },
  ].filter((item) => item.visible);
  const currentName = userName(admin.currentUser);

  return (
    <section className="admin admin-shell">
      {navOpen && (
        <button
          className="admin-nav-backdrop"
          aria-label="Закрыть меню"
          onClick={() => setNavOpen(false)}
        />
      )}
      <aside
        className={`admin-nav ${navOpen ? "open" : ""}`}
        aria-label="Разделы админ-панели"
      >
        <button
          className="admin-nav-close"
          type="button"
          aria-label="Закрыть меню"
          onClick={() => setNavOpen(false)}
        >
          <X />
        </button>
        <div className="admin-product-brand">
          <span className="admin-flame-mark">
            <Flame aria-hidden="true" />
          </span>
          <span>
            <strong>
              ШАШЛЫК <b>ЛАЙК</b>
            </strong>
            <small>Админ-панель</small>
          </span>
        </div>
        <div className="admin-nav-brand employee-brand">
          <div className="admin-avatar small">
            {admin.currentUser.avatarUrl ? (
              <img src={admin.currentUser.avatarUrl} alt="" />
            ) : (
              <span>{currentName.slice(0, 1)}</span>
            )}
          </div>
          <span>
            <strong>{currentName}</strong>
            <small>
              {admin.currentUser.position || roleLabel(admin.currentUser.role)}
            </small>
          </span>
        </div>
        <div className="admin-nav-list">
          {tabs.map(({ id, label, icon }) => (
            <button
              key={id}
              className={tab === id ? "active" : ""}
              onClick={() => {
                setTab(id);
                setNavOpen(false);
                setQuery("");
              }}
            >
              <span>{icon}</span>
              {label}
            </button>
          ))}
        </div>
        <button className="admin-logout" onClick={logout}>
          Выйти
        </button>
      </aside>
      <div className="admin-work">
        <div className="admin-topbar">
          <button
            className="admin-mobile-menu"
            type="button"
            aria-label="Открыть меню"
            onClick={() => setNavOpen(true)}
          >
            <MenuIcon />
          </button>
          <label className="admin-search">
            <Search size={20} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Поиск в текущем разделе..."
              aria-label="Поиск"
            />
          </label>
          <div className="admin-top-actions">
            <WinterToggle />
            <ThemeToggle
              mode={themeMode}
              activeTheme={activeTheme}
              onChange={onThemeMode}
            />
            <span className="admin-clock">
              {new Intl.DateTimeFormat("ru-RU", {
                hour: "2-digit",
                minute: "2-digit",
              }).format(new Date())}
            </span>
            <div className="admin-avatar">
              {admin.currentUser.avatarUrl ? (
                <img src={admin.currentUser.avatarUrl} alt="" />
              ) : (
                <span>{currentName.slice(0, 1)}</span>
              )}
            </div>
          </div>
        </div>
        {error && <p className="form-error admin-error">{error}</p>}
        {success && (
          <p className="admin-success" role="status">
            {success}
          </p>
        )}
        {tab === "dashboard" && <AdminDashboard admin={admin} />}
        {tab === "analytics" && <AdminAnalytics admin={admin} />}
        {tab === "orders" && (
          <AdminOrders admin={admin} save={authorized} query={query} />
        )}
        {tab === "products" && (
          <AdminProducts
            admin={admin}
            save={authorized}
            uploadImage={uploadImage}
            query={query}
          />
        )}
        {tab === "sets" && <AdminProducts admin={admin} save={authorized} uploadImage={uploadImage} query={query} setOnly />}
        {tab === "categories" && (
          <AdminCategories admin={admin} save={authorized} query={query} />
        )}
        {tab === "addons" && (
          <AdminAddons
            admin={admin}
            save={authorized}
            uploadImage={uploadImage}
            query={query}
          />
        )}
        {tab === "promotions" && <AdminPromotions admin={admin} save={authorized} />}
        {tab === "pickup" && (
          <AdminPickup
            admin={admin}
            save={authorized}
            uploadImage={uploadImage}
            query={query}
          />
        )}
        {tab === "clients" && <AdminClients admin={admin} query={query} />}
        {tab === "users" && (
          <AdminUsers
            admin={admin}
            save={authorized}
            uploadImage={uploadImage}
            query={query}
          />
        )}
        {tab === "profile" && (
          <AdminProfile
            admin={admin}
            save={authorized}
            uploadImage={uploadImage}
          />
        )}
        {tab === "settings" && (
          <AdminSettings admin={admin} save={authorized} />
        )}
      </div>
    </section>
  );
}

function AdminPromotions({ admin, save }: { admin: AdminBootstrap; save: (url: string, init?: RequestInit) => Promise<void> }) {
  const toMoscowInput = (value: string) => value ? new Date(Date.parse(value) + 3 * 60 * 60 * 1000).toISOString().slice(0, 16) : "";
  const fromMoscowInput = (value: string) => value ? `${value}:00+03:00` : "";
  const [draft, setDraft] = useState({ code: "", type: "percent" as "percent" | "fixed", amount: 10, startsAt: "", endsAt: "", isActive: true });
  const [editingId, setEditingId] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void save(editingId ? `/api/admin/promotions/${editingId}` : "/api/admin/promotions", { method: editingId ? "PUT" : "POST", body: JSON.stringify({ ...draft, startsAt: fromMoscowInput(draft.startsAt), endsAt: fromMoscowInput(draft.endsAt) }) });
    setEditingId("");
  };
  return <section className="admin-promotions"><h1>Промокоды</h1><p>Скидка рассчитывается сервером при оформлении заказа. Время — московское.</p><form onSubmit={submit}><label>Код<input required value={draft.code} onChange={(event) => setDraft({ ...draft, code: event.target.value })} /></label><label>Тип скидки<select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as "percent" | "fixed" })}><option value="percent">Процент</option><option value="fixed">Сумма в ₽</option></select></label><label>Размер<input type="number" required min="1" max={draft.type === "percent" ? 100 : undefined} value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: Number(event.target.value) })} /></label><label>Начало<input type="datetime-local" value={draft.startsAt} onChange={(event) => setDraft({ ...draft, startsAt: event.target.value })} /></label><label>Окончание<input type="datetime-local" value={draft.endsAt} onChange={(event) => setDraft({ ...draft, endsAt: event.target.value })} /></label><label><input type="checkbox" checked={draft.isActive} onChange={(event) => setDraft({ ...draft, isActive: event.target.checked })} /> Активен</label><button type="submit" className="button primary">{editingId ? "Сохранить" : "Создать промокод"}</button></form><div className="admin-promotion-list">{admin.promotions.map((promotion) => <article key={promotion.id}><strong>{promotion.code}</strong><span>{promotion.type === "percent" ? `${promotion.amount}%` : money(promotion.amount)}</span><span>{!promotion.isActive ? "Отключён" : promotion.startsAt && Date.parse(promotion.startsAt) > Date.now() ? "Запланирован" : promotion.endsAt && Date.parse(promotion.endsAt) <= Date.now() ? "Истёк" : "Активен"} · применений: {promotion.uses || 0}</span><button type="button" onClick={() => { setEditingId(promotion.id); setDraft({ code: promotion.code, type: promotion.type, amount: promotion.amount, startsAt: toMoscowInput(promotion.startsAt), endsAt: toMoscowInput(promotion.endsAt), isActive: promotion.isActive }); }}>Изменить</button><button type="button" onClick={() => void save(`/api/admin/promotions/${promotion.id}`, { method: "DELETE" })}>Отключить</button></article>)}</div></section>;
}

function AdminProfile({
  admin,
  save,
  uploadImage,
}: {
  admin: AdminBootstrap;
  save: (url: string, init?: RequestInit) => Promise<void>;
  uploadImage: (file: File) => Promise<string>;
}) {
  const [profile, setProfile] = useState(admin.currentUser);
  const [uploadError, setUploadError] = useState("");

  useEffect(
    () => setProfile(admin.currentUser),
    [admin.currentUser.id, admin.currentUser.updatedAt],
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    await save(`/api/admin/users/${admin.currentUser.id}`, {
      method: "PUT",
      body: JSON.stringify(profile),
    });
  }

  async function setProfileImage(file: File) {
    try {
      setUploadError("");
      const avatarUrl = await uploadImage(file);
      setProfile((current) => ({ ...current, avatarUrl }));
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Ошибка загрузки",
      );
    }
  }

  return (
    <>
      <div className="admin-section-title">
        <h2>Профиль</h2>
        <p>Эти данные видят сотрудники в справочнике команды.</p>
      </div>
      <form
        className="admin-form admin-card-form profile-form"
        onSubmit={submit}
      >
        <div className="profile-photo-row">
          <div className="admin-avatar profile-photo">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt="" />
            ) : (
              <span>{userName(profile).slice(0, 1)}</span>
            )}
          </div>
          <label className="file-field">
            Фото профиля
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) =>
                event.target.files?.[0] &&
                void setProfileImage(event.target.files[0])
              }
            />
          </label>
        </div>
        {uploadError && <p className="form-error">{uploadError}</p>}
        <div className="two-fields">
          <input
            value={profile.firstName}
            onChange={(event) =>
              setProfile({ ...profile, firstName: event.target.value })
            }
            placeholder="Имя"
            required
          />
          <input
            value={profile.lastName}
            onChange={(event) =>
              setProfile({ ...profile, lastName: event.target.value })
            }
            placeholder="Фамилия"
            required
          />
        </div>
        <input
          inputMode="tel"
          value={profile.phone || ""}
          onChange={(event) =>
            setProfile({
              ...profile,
              phone: formatRussianPhone(event.target.value),
            })
          }
          placeholder="+7 (___) ___-__-__"
        />
        <div className="two-fields">
          <select
            value={profile.workPointId || ""}
            onChange={(event) =>
              setProfile({ ...profile, workPointId: event.target.value })
            }
          >
            <option value="">Точка не выбрана</option>
            {admin.pickupPoints.map((point) => (
              <option key={point.id} value={point.id}>
                {point.name}
              </option>
            ))}
          </select>
          <select
            value={profile.shiftType || "DAY"}
            onChange={(event) =>
              setProfile({
                ...profile,
                shiftType: event.target.value as ShiftType,
              })
            }
          >
            <option value="DAY">Дневная смена · 09:00–21:00</option>
            <option value="NIGHT">Ночная смена · 21:00–09:00</option>
          </select>
        </div>
        <button className="button primary">Сохранить профиль</button>
      </form>
    </>
  );
}
function AdminDashboard({ admin }: { admin: AdminBootstrap }) {
  const today = new Date().toISOString().slice(0, 10);
  const todayOrders = admin.orders.filter((order) =>
    order.createdAt.startsWith(today),
  );
  const cancelledOrders = admin.orders.filter(
    (order) => order.status === "cancelled",
  );
  const revenue = todayOrders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.total, 0);
  const lostRevenue = cancelledOrders.reduce(
    (sum, order) => sum + order.total,
    0,
  );
  const avg = admin.orders.length
    ? Math.round(
        admin.orders.reduce((sum, order) => sum + order.total, 0) /
          admin.orders.length,
      )
    : 0;
  const productCounts = new Map<string, number>();
  admin.orders.forEach((order) =>
    order.items.forEach((item) =>
      productCounts.set(
        item.name,
        (productCounts.get(item.name) || 0) + item.quantity,
      ),
    ),
  );
  const popular =
    [...productCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ||
    "Пока нет данных";
  const telegram = admin.orders.find((order) => order.telegram)?.telegram;

  return (
    <div className="admin-dashboard">
      <AdminSectionHero
        eyebrow="Добро пожаловать"
        title={userName(admin.currentUser).toUpperCase()}
        text="Здесь вы управляете заказами, меню, сотрудниками и всеми процессами заведения."
      />
      <div className="metric-grid">
        <Metric label="Заказы сегодня" value={todayOrders.length} />
        {can(admin, "analytics.basic") && (
          <Metric label="Средний чек" value={money(avg)} />
        )}
        {can(admin, "analytics.basic") && (
          <Metric label="Отменено" value={cancelledOrders.length} />
        )}
        {can(admin, "analytics.financial") && (
          <Metric label="Упущенная выгода" value={money(lostRevenue)} />
        )}
        {can(admin, "analytics.financial") && (
          <Metric label="Выручка сегодня" value={money(revenue)} highlight />
        )}
      </div>
      {can(admin, "analytics.basic") ? (
        <div className="admin-insight-grid">
          <article className="admin-panel-card wide">
            <span>Популярный товар</span>
            <strong>{popular}</strong>
            <p>Показывается по фактическим позициям в заказах.</p>
          </article>
          <article className="admin-panel-card">
            <span>Telegram</span>
            <strong>
              {telegram?.sent
                ? "Работает"
                : telegramReasonText(telegram?.reason)}
            </strong>
            <p>Новые заказы должны приходить в рабочий чат.</p>
          </article>
        </div>
      ) : (
        <article className="admin-panel-card wide">
          <span>Доступ сотрудника</span>
          <strong>Активные заказы и рабочие действия</strong>
          <p>Финансовая статистика скрыта для этой роли.</p>
        </article>
      )}
      <div className="admin-dashboard-grid">
        <section className="admin-dashboard-orders">
          <div className="admin-section-title compact">
            <h3>Последние заказы</h3>
            <p>Только реальные записи из базы</p>
          </div>
          <div className="admin-table order-table dashboard-order-table">
            {admin.orders.slice(0, 6).map((order) => (
              <article key={order.id}>
                <div>
                  <strong>#{order.orderNumber}</strong>
                  <p>
                    {order.customerName} ·{" "}
                    {order.items.map((item) => item.name).join(", ")}
                  </p>
                </div>
                <b>{money(order.total)}</b>
                <span className={`status-pill status-${order.status}`}>
                  {admin.orderStatusLabels[order.status]}
                </span>
              </article>
            ))}
            {!admin.orders.length && (
              <AdminEmpty
                title="Заказов пока нет"
                text="Новые заказы появятся здесь автоматически."
              />
            )}
          </div>
        </section>
        <aside className="admin-status-summary">
          <div className="admin-section-title compact">
            <h3>Статусы сегодня</h3>
          </div>
          <div className="admin-status-ring">
            <strong>{todayOrders.length}</strong>
            <span>всего</span>
          </div>
          <ul>
            {admin.orderStatuses.map((status) => (
              <li key={status}>
                <span>{admin.orderStatusLabels[status]}</span>
                <b>
                  {
                    todayOrders.filter((order) => order.status === status)
                      .length
                  }
                </b>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}

function AdminAnalytics({ admin }: { admin: AdminBootstrap }) {
  const analytics = admin.analyticsSummary;
  if (!analytics)
    return (
      <div className="placeholder-panel">
        <h2>Нет доступа</h2>
        <p>Аналитика недоступна для этой роли.</p>
      </div>
    );
  const funnel = [
    ["Посетили сайт", analytics.funnel.page_view || 0],
    ["Открыли меню", analytics.funnel.menu_view || 0],
    ["Добавили товар", analytics.funnel.add_to_cart || 0],
    ["Начали оформление", analytics.funnel.checkout_started || 0],
    ["Создали заказ", analytics.funnel.order_created || 0],
  ] as const;
  return (
    <div className="admin-dashboard">
      <div className="admin-section-title">
        <h2>Аналитика</h2>
        <p>События не содержат имя, телефон, адрес или tracking-токен.</p>
      </div>
      <div className="metric-grid analytics-metrics">
        <Metric label="Сессии" value={analytics.sessions} />
        <Metric label="События" value={analytics.events} />
        <Metric label="Ошибки checkout" value={analytics.checkoutErrors} />
      </div>
      <section className="admin-analytics-section">
        <div className="admin-section-title compact">
          <h3>Воронка</h3>
          <p>Уникальные сессии на каждом этапе.</p>
        </div>
        <div className="analytics-funnel">
          {funnel.map(([label, value], index) => (
            <article key={label}>
              <small>{String(index + 1).padStart(2, "0")}</small>
              <strong>{value}</strong>
              <span>{label}</span>
            </article>
          ))}
        </div>
      </section>
      <section className="admin-analytics-section">
        <div className="admin-section-title compact">
          <h3>Источники заказов</h3>
          <p>UTM source, referral или direct.</p>
        </div>
        <div className="admin-table analytics-source-table">
          {analytics.sources.length ? (
            analytics.sources.map((source) => (
              <article key={source.source}>
                <strong>{source.source || "direct"}</strong>
                <span>{source.orders} заказов</span>
                {typeof source.revenue === "number" && (
                  <b>{money(source.revenue)}</b>
                )}
              </article>
            ))
          ) : (
            <p>Заказы с атрибуцией пока не накоплены.</p>
          )}
        </div>
      </section>
    </div>
  );
}
function Metric({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <article className={highlight ? "metric highlight" : "metric"}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function AdminOrders({
  admin,
  save,
  query,
}: {
  admin: AdminBootstrap;
  save: (url: string, init?: RequestInit) => Promise<void>;
  query: string;
}) {
  const [status, setStatus] = useState("active");
  const [selected, setSelected] = useState<Order | null>(null);
  useEffect(() => {
    if (!selected) return;
    const fresh = admin.orders.find((order) => order.id === selected.id);
    if (fresh && fresh.updatedAt !== selected.updatedAt) setSelected(fresh);
  }, [admin.orders, selected]);
  const normalized = query.trim().toLowerCase();
  const filtered = admin.orders.filter((order) => {
    const matchesStatus =
      status === "active"
        ? !order.archivedAt
        : status === "archived"
          ? Boolean(order.archivedAt)
          : !order.archivedAt && order.status === status;
    const haystack =
      `${order.orderNumber} ${order.customerName} ${order.phone} ${order.address} ${order.items.map((item) => item.name).join(" ")}`.toLowerCase();
    return matchesStatus && (!normalized || haystack.includes(normalized));
  });
  return (
    <>
      <AdminSectionHero
        eyebrow="Управление заказами"
        title="ЗАКАЗЫ"
        text="Принимайте и контролируйте реальные заказы. Статусы синхронизируются с клиентской страницей."
      />
      <div className="admin-filter-row" aria-label="Фильтр заказов">
        <button
          className={status === "active" ? "active" : ""}
          onClick={() => setStatus("active")}
        >
          Активные{" "}
          <b>{admin.orders.filter((order) => !order.archivedAt).length}</b>
        </button>
        {admin.orderStatuses.map((item) => (
          <button
            key={item}
            className={status === item ? "active" : ""}
            onClick={() => setStatus(item)}
          >
            {admin.orderStatusLabels[item]}{" "}
            <b>
              {
                admin.orders.filter(
                  (order) => !order.archivedAt && order.status === item,
                ).length
              }
            </b>
          </button>
        ))}
        <button
          className={status === "archived" ? "active" : ""}
          onClick={() => setStatus("archived")}
        >
          Архив <b>{admin.orders.filter((order) => order.archivedAt).length}</b>
        </button>
      </div>
      <div className="admin-table order-table">
        {!filtered.length && (
          <AdminEmpty
            title="Заказов не найдено"
            text="Измените фильтр или поисковый запрос."
          />
        )}
        {filtered.map((order) => (
          <article
            key={order.id}
            className={`${order.status === "new" ? "is-new" : ""}${order.archivedAt ? " is-archived" : ""}`}
            onClick={() => setSelected(order)}
          >
            <div>
              <strong>#{order.orderNumber}</strong>
              <p>
                {new Date(order.createdAt).toLocaleString("ru-RU", {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                · {order.customerName}
              </p>
              <p>
                {order.phone} ·{" "}
                {order.deliveryType === "pickup" ? "Самовывоз" : "Доставка"}
              </p>
              <p>
                {order.items
                  .map(
                    (item) =>
                      `${item.name} · ${item.quantityLabel || item.quantity}`,
                  )
                  .join(", ")}
              </p>
              {order.telegram && (
                <small>
                  Telegram:{" "}
                  {order.telegram.sent
                    ? "отправлено"
                    : telegramReasonText(order.telegram.reason)}
                </small>
              )}
            </div>
            {can(admin, "analytics.financial") && (
              <strong>{money(order.total)}</strong>
            )}
            <select
              aria-label={`Статус заказа ${order.orderNumber}`}
              value={order.status}
              disabled={
                Boolean(order.archivedAt) ||
                !can(admin, "orders.change_status") ||
                !order.availableTransitions.length
              }
              onClick={(event) => event.stopPropagation()}
              onChange={(event) =>
                save(`/api/admin/orders/${order.id}`, {
                  method: "PUT",
                  body: JSON.stringify({
                    status: event.target.value,
                    expectedStatus: order.status,
                  }),
                })
              }
            >
              <option value={order.status}>
                {orderStatusMeta[order.status].label}
              </option>
              {order.availableTransitions.map((status) => (
                <option key={status} value={status}>
                  {orderStatusMeta[status].label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setSelected(order);
              }}
            >
              Открыть
            </button>
          </article>
        ))}
      </div>
      {selected && (
        <AdminOrderDialog
          admin={admin}
          order={selected}
          save={save}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}

type OrderEditDraft = {
  customerName: string;
  phone: string;
  deliveryType: "delivery" | "pickup";
  address: string;
  apartment: string;
  entrance: string;
  floor: string;
  intercom: string;
  pickupPointId: string;
  comment: string;
  items: Array<{
    productId: string;
    quantity: number;
    option: string;
    addons: string[];
  }>;
};

function orderEditDraft(order: Order): OrderEditDraft {
  return {
    customerName: order.customerName,
    phone: order.phone,
    deliveryType: order.deliveryType,
    address: order.address,
    apartment: order.apartment || "",
    entrance: order.entrance || "",
    floor: order.floor || "",
    intercom: order.intercom || "",
    pickupPointId: order.pickupPointId || "",
    comment: order.comment || "",
    items: order.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      option: item.option || "",
      addons: item.addons.map((addon) => addon.id),
    })),
  };
}

function AdminOrderDialog({
  admin,
  order,
  save,
  onClose,
}: {
  admin: AdminBootstrap;
  order: Order;
  save: (url: string, init?: RequestInit) => Promise<void>;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [draft, setDraft] = useState<OrderEditDraft>(() =>
    orderEditDraft(order),
  );
  const dialogRef = useRef<HTMLElement>(null);
  const canEdit =
    can(admin, "orders.edit") &&
    !order.archivedAt &&
    ["new", "accepted", "preparing"].includes(order.status);
  const canArchive =
    can(admin, "orders.archive") &&
    ["completed", "cancelled"].includes(order.status);

  useEffect(() => {
    if (!editing) setDraft(orderEditDraft(order));
  }, [order.updatedAt, editing]);

  useEffect(() => {
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => dialogRef.current?.focus());
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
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
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", handleKey);
      previous?.focus();
    };
  }, []);

  function updateItem(
    index: number,
    patch: Partial<OrderEditDraft["items"][number]>,
  ) {
    setDraft((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
  }

  function changeProduct(index: number, productId: string) {
    const product = admin.products.find((item) => item.id === productId);
    if (!product) return;
    updateItem(index, {
      productId,
      quantity: product.step || 1,
      option: product.options?.[0] || "",
      addons: [],
    });
  }

  function toggleAddon(index: number, addonId: string) {
    const item = draft.items[index];
    updateItem(index, {
      addons: item.addons.includes(addonId)
        ? item.addons.filter((id) => id !== addonId)
        : [...item.addons, addonId],
    });
  }

  const estimatedTotal = draft.items.reduce((sum, item) => {
    const product = admin.products.find(
      (candidate) => candidate.id === item.productId,
    );
    if (!product) return sum;
    const addons = item.addons.reduce(
      (addonSum, id) =>
        addonSum + (admin.addons.find((addon) => addon.id === id)?.price || 0),
      0,
    );
    return sum + lineItemTotal(product, item.quantity, addons);
  }, 0);

  async function persistEdit() {
    setConfirming(false);
    await save(`/api/admin/orders/${order.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        ...draft,
        expectedUpdatedAt: order.updatedAt,
        agreedWithCustomer: true,
      }),
    });
    setEditing(false);
  }

  return (
    <div className="admin-editor-shell" role="presentation">
      <button
        className="admin-editor-backdrop"
        aria-label="Закрыть заказ"
        onClick={onClose}
      />
      <aside
        ref={dialogRef}
        className="admin-editor order-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-dialog-title"
        tabIndex={-1}
      >
        <button
          className="admin-editor-close"
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
        >
          <X />
        </button>
        <header className="order-editor-head">
          <div>
            <p>Заказ</p>
            <h3 id="order-dialog-title">#{order.orderNumber}</h3>
            <small>{new Date(order.createdAt).toLocaleString("ru-RU")}</small>
          </div>
          <span className={`status-pill status-${order.status}`}>
            {order.archivedAt
              ? "В архиве"
              : admin.orderStatusLabels[order.status]}
          </span>
        </header>

        {editing ? (
          <form
            className="order-edit-form"
            onSubmit={(event) => {
              event.preventDefault();
              setConfirming(true);
            }}
          >
            <section>
              <h4>Клиент</h4>
              <div className="two-fields">
                <label>
                  Имя
                  <input
                    required
                    value={draft.customerName}
                    onChange={(event) =>
                      setDraft({ ...draft, customerName: event.target.value })
                    }
                  />
                </label>
                <label>
                  Телефон
                  <input
                    required
                    inputMode="tel"
                    value={draft.phone}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        phone: formatRussianPhone(event.target.value),
                      })
                    }
                  />
                </label>
              </div>
            </section>
            <section>
              <h4>Получение</h4>
              <div className="segmented">
                <button
                  type="button"
                  className={draft.deliveryType === "delivery" ? "active" : ""}
                  onClick={() =>
                    setDraft({ ...draft, deliveryType: "delivery" })
                  }
                >
                  Доставка
                </button>
                <button
                  type="button"
                  className={draft.deliveryType === "pickup" ? "active" : ""}
                  onClick={() => setDraft({ ...draft, deliveryType: "pickup" })}
                >
                  Самовывоз
                </button>
              </div>
              {draft.deliveryType === "delivery" ? (
                <>
                  <label>
                    Адрес
                    <input
                      required
                      value={draft.address}
                      onChange={(event) =>
                        setDraft({ ...draft, address: event.target.value })
                      }
                    />
                  </label>
                  <div className="order-address-fields">
                    <input
                      value={draft.entrance}
                      onChange={(event) =>
                        setDraft({ ...draft, entrance: event.target.value })
                      }
                      placeholder="Подъезд"
                    />
                    <input
                      value={draft.floor}
                      onChange={(event) =>
                        setDraft({ ...draft, floor: event.target.value })
                      }
                      placeholder="Этаж"
                    />
                    <input
                      value={draft.apartment}
                      onChange={(event) =>
                        setDraft({ ...draft, apartment: event.target.value })
                      }
                      placeholder="Квартира"
                    />
                    <input
                      value={draft.intercom}
                      onChange={(event) =>
                        setDraft({ ...draft, intercom: event.target.value })
                      }
                      placeholder="Домофон"
                    />
                  </div>
                </>
              ) : (
                <label>
                  Точка
                  <select
                    required
                    value={draft.pickupPointId}
                    onChange={(event) =>
                      setDraft({ ...draft, pickupPointId: event.target.value })
                    }
                  >
                    <option value="">Выберите точку</option>
                    {admin.pickupPoints
                      .filter((point) => point.isActive)
                      .map((point) => (
                        <option key={point.id} value={point.id}>
                          {point.address}
                        </option>
                      ))}
                  </select>
                </label>
              )}
            </section>
            <section>
              <div className="order-edit-section-head">
                <h4>Состав заказа</h4>
                <button
                  type="button"
                  onClick={() => {
                    const product = admin.products.find(
                      (item) => item.isActive && item.isAvailable,
                    );
                    if (product)
                      setDraft((current) => ({
                        ...current,
                        items: [
                          ...current.items,
                          {
                            productId: product.id,
                            quantity: product.step || 1,
                            option: product.options?.[0] || "",
                            addons: [],
                          },
                        ],
                      }));
                  }}
                >
                  <Plus /> Добавить позицию
                </button>
              </div>
              {draft.items.map((item, index) => {
                const product = admin.products.find(
                  (candidate) => candidate.id === item.productId,
                );
                const availableAddons = admin.addons.filter(
                  (addon) =>
                    addon.isActive && product?.addonIds?.includes(addon.id),
                );
                return (
                  <div
                    className="order-edit-item"
                    key={`${item.productId}-${index}`}
                  >
                    <div className="order-edit-item-main">
                      <select
                        value={item.productId}
                        onChange={(event) =>
                          changeProduct(index, event.target.value)
                        }
                      >
                        {admin.products
                          .filter((candidate) => candidate.isActive)
                          .map((candidate) => (
                            <option key={candidate.id} value={candidate.id}>
                              {candidate.name}
                            </option>
                          ))}
                      </select>
                      <Quantity
                        value={item.quantity}
                        step={product?.step || 1}
                        displayValue={
                          product
                            ? formatQuantity(product, item.quantity)
                            : String(item.quantity)
                        }
                        onChange={(quantity) => updateItem(index, { quantity })}
                      />
                      <button
                        type="button"
                        className="order-remove-item"
                        onClick={() =>
                          setDraft((current) => ({
                            ...current,
                            items: current.items.filter(
                              (_, itemIndex) => itemIndex !== index,
                            ),
                          }))
                        }
                        aria-label="Удалить позицию"
                      >
                        <Trash2 />
                      </button>
                    </div>
                    {Boolean(product?.options?.length) && (
                      <select
                        value={item.option}
                        onChange={(event) =>
                          updateItem(index, { option: event.target.value })
                        }
                      >
                        {product?.options?.map((option) => (
                          <option key={option}>{option}</option>
                        ))}
                      </select>
                    )}
                    {availableAddons.length > 0 && (
                      <div className="order-edit-addons">
                        {availableAddons.map((addon) => (
                          <label key={addon.id}>
                            <input
                              type="checkbox"
                              checked={item.addons.includes(addon.id)}
                              onChange={() => toggleAddon(index, addon.id)}
                            />{" "}
                            {addon.name} · +{money(addon.price)}
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="order-edit-estimate">
                <span>Предварительная сумма</span>
                <b>{money(estimatedTotal)}</b>
                <small>
                  Окончательная сумма и доставка пересчитываются сервером.
                </small>
              </div>
            </section>
            <section>
              <label>
                Комментарий
                <textarea
                  value={draft.comment}
                  onChange={(event) =>
                    setDraft({ ...draft, comment: event.target.value })
                  }
                  maxLength={500}
                />
              </label>
            </section>
            <div className="order-editor-actions">
              <button
                className="button ghost"
                type="button"
                onClick={() => {
                  setEditing(false);
                  setDraft(orderEditDraft(order));
                }}
              >
                Отмена
              </button>
              <button
                className="button primary"
                type="submit"
                disabled={!draft.items.length}
              >
                Проверить и сохранить
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="order-editor-grid">
              <section>
                <h4>Клиент</h4>
                <p>
                  <b>{order.customerName}</b>
                  <br />
                  <a href={`tel:${order.phone}`}>{order.phone}</a>
                </p>
              </section>
              <section>
                <h4>
                  {order.deliveryType === "pickup" ? "Самовывоз" : "Доставка"}
                </h4>
                <p>
                  {order.deliveryType === "pickup"
                    ? order.pickupPointName || "Точка не указана"
                    : order.address || "Адрес не указан"}
                </p>
                {order.deliveryType === "delivery" && (
                  <p className="muted">
                    Подъезд {order.entrance || "—"} · этаж {order.floor || "—"}{" "}
                    · квартира {order.apartment || "—"} · домофон{" "}
                    {order.intercom || "—"}
                  </p>
                )}
              </section>
            </div>
            <section>
              <h4>Состав заказа</h4>
              {order.items.map((item, index) => (
                <div
                  className="order-detail-line"
                  key={`${item.name}-${index}`}
                >
                  <span>
                    {item.name}
                    <small>
                      {item.quantityLabel || `${item.quantity} ${item.unit}`}
                      {item.option ? ` · ${item.option}` : ""}
                      {item.addons.length
                        ? ` · ${item.addons.map((addon) => addon.name).join(", ")}`
                        : ""}
                    </small>
                  </span>
                  <b>{money(item.total)}</b>
                </div>
              ))}
              {Boolean(order.discount) && <div className="order-detail-line"><span>Промокод {order.promoCode}: скидка</span><b>−{money(order.discount || 0)}</b></div>}
              <div className="order-detail-total">
                <span>Итого</span>
                <b>{money(order.total)}</b>
              </div>
            </section>
            <section>
              <h4>Дополнительно</h4>
              {order.comment && <p>Комментарий: {order.comment}</p>}
              <p>Оплата: {paymentMethodText(order.paymentMethod)}</p>
              {order.telegram && (
                <p>
                  Telegram:{" "}
                  {order.telegram.sent
                    ? "отправлено"
                    : telegramReasonText(order.telegram.reason)}
                </p>
              )}
            </section>
            <section>
              <h4>История статусов</h4>
              <ol className="admin-history">
                {admin.orderStatusHistory
                  .filter((entry) => entry.orderId === order.id)
                  .map((entry) => (
                    <li key={entry.id}>
                      <span>{admin.orderStatusLabels[entry.toStatus]}</span>
                      <small>
                        {new Date(entry.changedAt).toLocaleString("ru-RU")} ·{" "}
                        {entry.source === "telegram"
                          ? "Telegram"
                          : entry.source === "admin"
                            ? "Админка"
                            : "Система"}
                      </small>
                    </li>
                  ))}
              </ol>
            </section>
            {Boolean(order.changeLog?.length) && (
              <section>
                <h4>Согласованные изменения</h4>
                <ol className="admin-history order-change-history">
                  {order.changeLog?.map((entry) => (
                    <li key={entry.id}>
                      <span>{entry.changedBy}</span>
                      <small>
                        {new Date(entry.changedAt).toLocaleString("ru-RU")} ·
                        подтверждено сотрудником
                      </small>
                      {entry.changes.map((change) => (
                        <em key={change}>{change}</em>
                      ))}
                    </li>
                  ))}
                </ol>
              </section>
            )}
            <div className="order-editor-actions">
              {canEdit && (
                <button
                  className="button primary"
                  type="button"
                  onClick={() => setEditing(true)}
                >
                  Редактировать заказ
                </button>
              )}
              {canArchive && !order.archivedAt && (
                <button
                  className="button danger"
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Архивировать заказ #${order.orderNumber}?`,
                      )
                    )
                      void save(`/api/admin/orders/${order.id}`, {
                        method: "DELETE",
                      });
                  }}
                >
                  Архивировать
                </button>
              )}
              {canArchive && order.archivedAt && (
                <button
                  className="button ghost"
                  type="button"
                  onClick={() =>
                    void save(`/api/admin/orders/${order.id}/restore`, {
                      method: "POST",
                    })
                  }
                >
                  Восстановить
                </button>
              )}
            </div>
          </>
        )}

        {confirming && (
          <div
            className="order-confirm-overlay"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="order-confirm-title"
          >
            <div>
              <ShieldCheck />
              <h4 id="order-confirm-title">
                Изменения согласованы с клиентом?
              </h4>
              <p>
                После подтверждения заказ будет пересчитан на сервере, а
                действие попадёт в журнал.
              </p>
              <button
                className="button primary"
                type="button"
                onClick={() => void persistEdit()}
              >
                Да, согласовано — сохранить
              </button>
              <button
                className="button ghost"
                type="button"
                onClick={() => setConfirming(false)}
              >
                Отмена
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

function AdminProducts({
  admin,
  save,
  uploadImage,
  query,
  setOnly = false,
}: {
  admin: AdminBootstrap;
  save: (url: string, init?: RequestInit) => Promise<void>;
  uploadImage: (file: File) => Promise<string>;
  query: string;
  setOnly?: boolean;
}) {
  const blank: Product = {
    id: "",
    slug: "",
    name: "",
    description: "",
    price: 0,
    unit: "1 шт",
    step: 1,
    categoryId: setOnly ? "combo" : (admin.categories[0]?.id || "shashlik"),
    components: [],
    imageUrl: "/assets/placeholder.svg",
    images: [],
    isActive: true,
    isAvailable: true,
    isFeatured: false,
    options: [],
    addonIds: [],
    modifierGroupIds: [],
    freeOnionEnabled: false,
    sortOrder: 999,
  };
  const [editing, setEditing] = useState<Product>(blank);
  const editable = can(admin, "products.edit");
  const canEditPrice = can(admin, "products.price_edit");
  const canChangeAvailability = editable || can(admin, "products.availability");
  const [editorOpen, setEditorOpen] = useState(false);
  const [uploadError, setUploadError] = useState("");

  function toggleProductAddon(addonId: string) {
    setEditing((current) => ({
      ...current,
      addonIds: current.addonIds?.includes(addonId)
        ? current.addonIds.filter((id) => id !== addonId)
        : [...(current.addonIds || []), addonId],
    }));
  }
  function toggleProductModifierGroup(groupId: string) {
    setEditing((current) => ({ ...current, modifierGroupIds: current.modifierGroupIds?.includes(groupId) ? current.modifierGroupIds.filter((id) => id !== groupId) : [...(current.modifierGroupIds || []), groupId] }));
  }

  async function handleImages(files: FileList) {
    setUploadError("");
    try {
      const currentImages = (editing.images || []).filter(
        (url) => url && url !== "/assets/placeholder.svg",
      );
      const remaining = Math.max(0, 8 - currentImages.length);
      if (!remaining) throw new Error("Можно добавить не более 8 фотографий");
      const selected = Array.from(files).slice(0, remaining);
      const uploaded: string[] = [];
      for (const file of selected) uploaded.push(await uploadImage(file));
      setEditing((current) => {
        const existing = (current.images || []).filter(
          (url) => url && url !== "/assets/placeholder.svg",
        );
        const images = [...existing, ...uploaded].slice(0, 8);
        return { ...current, images, imageUrl: images[0] || current.imageUrl };
      });
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Не удалось загрузить фото",
      );
    }
  }

  function setMainImage(imageUrl: string) {
    setEditing((current) => {
      const images = [
        imageUrl,
        ...(current.images || [current.imageUrl]).filter(
          (url) => url !== imageUrl,
        ),
      ];
      return { ...current, imageUrl, images };
    });
  }

  function moveImage(index: number, direction: -1 | 1) {
    setEditing((current) => {
      const images = [...(current.images || [current.imageUrl])];
      const target = index + direction;
      if (target < 0 || target >= images.length) return current;
      [images[index], images[target]] = [images[target], images[index]];
      return {
        ...current,
        images,
        imageUrl: images[0] || "/assets/placeholder.svg",
      };
    });
  }

  function removeImage(imageUrl: string) {
    setEditing((current) => {
      const images = (current.images || [current.imageUrl]).filter(
        (url) => url !== imageUrl,
      );
      return {
        ...current,
        images,
        imageUrl: images[0] || "/assets/placeholder.svg",
      };
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!editable) return;
    const isNew = !editing.id;
    await save(
      isNew ? "/api/admin/products" : `/api/admin/products/${editing.id}`,
      { method: isNew ? "POST" : "PUT", body: JSON.stringify(editing) },
    );
    setEditing(blank);
    setEditorOpen(false);
  }

  const normalized = query.trim().toLowerCase();
  const products = admin.products.filter(
    (product) =>
      (!setOnly || product.categoryId === "combo") && (!normalized || `${product.name} ${product.description} ${admin.categories.find((category) => category.id === product.categoryId)?.name || ""}`.toLowerCase().includes(normalized)),
  );

  return (
    <>
      <AdminSectionHero
        eyebrow="Управление меню"
        title={setOnly ? "СЕТЫ" : "МЕНЮ / ТОВАРЫ"}
        text="Доступность, цены и популярные позиции сразу отражаются на витрине."
        action={
          editable && canEditPrice ? (
            <button
              className="button primary"
              onClick={() => {
                setEditing(blank);
                setEditorOpen(true);
              }}
            >
              <Plus size={18} /> Добавить товар
            </button>
          ) : undefined
        }
      />
      {editable && editorOpen && (
        <div
          className="admin-editor-shell"
          role="dialog"
          aria-modal="true"
          aria-label={
            editing.id ? "Редактирование товара" : "Добавление товара"
          }
        >
          <button
            className="admin-editor-backdrop"
            aria-label="Закрыть"
            onClick={() => setEditorOpen(false)}
          />
          <form
            className="admin-form admin-card-form admin-editor"
            onSubmit={submit}
          >
            <button
              className="admin-editor-close"
              type="button"
              aria-label="Закрыть"
              onClick={() => setEditorOpen(false)}
            >
              <X />
            </button>
            <div className="admin-section-title compact">
              <h3>{editing.id ? "Редактировать товар" : "Новый товар"}</h3>
              <p>Все поля сохраняются на сервере.</p>
            </div>
            <input
              value={editing.name}
              onChange={(event) =>
                setEditing({ ...editing, name: event.target.value })
              }
              placeholder="Название"
              required
            />
            <input
              value={editing.slug}
              onChange={(event) =>
                setEditing({ ...editing, slug: event.target.value })
              }
              placeholder="slug"
            />
            <textarea
              value={editing.description}
              onChange={(event) =>
                setEditing({ ...editing, description: event.target.value })
              }
              placeholder="Описание"
            />
            <div className="two-fields">
              <input
                type="number"
                value={editing.price}
                disabled={!canEditPrice}
                onChange={(event) =>
                  setEditing({ ...editing, price: Number(event.target.value) })
                }
                placeholder="Цена"
                title={
                  canEditPrice ? "Цена" : "Изменение цены доступно владельцу"
                }
              />
              <input
                value={editing.unit}
                onChange={(event) =>
                  setEditing({ ...editing, unit: event.target.value })
                }
                placeholder="Единица"
              />
            </div>
            <select
              value={editing.categoryId}
              onChange={(event) =>
                setEditing({ ...editing, categoryId: event.target.value })
              }
            >
              {admin.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {editing.categoryId === "combo" && <fieldset className="admin-addon-picker"><legend>Состав сета</legend><p>Цена сета задаётся отдельно. Все обязательные товары должны быть доступны для заказа.</p>{admin.products.filter((product) => product.categoryId !== "combo").map((product) => { const component = editing.components?.find((item) => item.productId === product.id); return <label key={product.id}><input type="checkbox" checked={Boolean(component)} onChange={(event) => setEditing((current) => ({ ...current, components: event.target.checked ? [...(current.components || []), { productId: product.id, quantity: product.step || 1 }] : (current.components || []).filter((item) => item.productId !== product.id) }))} /> {product.name} {component && <input type="number" min={product.step || 1} step={product.step || 1} value={component.quantity} aria-label={`Количество ${product.name}`} onChange={(event) => setEditing((current) => ({ ...current, components: (current.components || []).map((item) => item.productId === product.id ? { ...item, quantity: Number(event.target.value) } : item) }))} />}</label>; })}</fieldset>}
            <label className="admin-wide-field">
              Варианты выбора
              <input
                value={(editing.options || []).join(", ")}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    options: event.target.value
                      .split(",")
                      .map((item) => item.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Стандартный лаваш, Сырный лаваш"
              />
            </label>
            <fieldset className="admin-addon-picker">
              <legend>Дополнения-чекбоксы для этой позиции</legend>
              {admin.addons.map((addon) => (
                <label key={addon.id}>
                  <input
                    type="checkbox"
                    checked={Boolean(editing.addonIds?.includes(addon.id))}
                    onChange={() => toggleProductAddon(addon.id)}
                  />{" "}
                  {addon.name} · {money(addon.price)}
                </label>
              ))}
              {!admin.addons.length && <p>Сначала добавьте дополнение ниже.</p>}
            </fieldset>
            <fieldset className="admin-addon-picker">
              <legend>Настройка товара</legend>
              <label><input type="checkbox" checked={Boolean(editing.freeOnionEnabled)} onChange={(event) => setEditing({ ...editing, freeOnionEnabled: event.target.checked })} /> Бесплатный выбор: с луком / без лука</label>
              {admin.modifierGroups.map((group) => (
                <label key={group.id}><input type="checkbox" checked={Boolean(editing.modifierGroupIds?.includes(group.id))} onChange={() => toggleProductModifierGroup(group.id)} /> {group.name} · {group.selection === "single" ? "один вариант" : "несколько"}</label>
              ))}
              {!admin.modifierGroups.length && <p>Группы модификаторов пока не созданы.</p>}
            </fieldset>
            <label className="admin-wide-field">
              URL главного фото
              <input
                value={editing.imageUrl}
                onChange={(event) => {
                  const imageUrl = event.target.value;
                  setEditing((current) => ({
                    ...current,
                    imageUrl,
                    images: [
                      imageUrl,
                      ...(current.images || []).filter(
                        (url) => url !== imageUrl,
                      ),
                    ]
                      .filter(Boolean)
                      .slice(0, 8),
                  }));
                }}
                placeholder="/assets/photo.webp"
              />
            </label>
            <div className="admin-product-gallery" aria-label="Галерея товара">
              {(editing.images?.length ? editing.images : [editing.imageUrl])
                .filter(Boolean)
                .map((imageUrl, index) => (
                  <article
                    className={index === 0 ? "is-main" : ""}
                    key={`${imageUrl}-${index}`}
                  >
                    <img src={imageUrl} alt={`Фото ${index + 1}`} />
                    <div>
                      <span>
                        {index === 0 ? "Главное фото" : `Фото ${index + 1}`}
                      </span>
                      <div className="admin-gallery-actions">
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => setMainImage(imageUrl)}
                          >
                            Сделать главным
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => moveImage(index, -1)}
                          disabled={index === 0}
                          aria-label="Переместить фото левее"
                        >
                          <ChevronLeft />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(index, 1)}
                          disabled={index === (editing.images?.length || 1) - 1}
                          aria-label="Переместить фото правее"
                        >
                          <ChevronRight />
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => removeImage(imageUrl)}
                          aria-label="Удалить фото"
                        >
                          <Trash2 />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
            </div>
            <label className="admin-upload-field">
              <span>
                <Plus /> Добавить фотографии
              </span>
              <small>PNG, JPG или WebP, до 5 МБ каждое. Максимум 8.</small>
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) =>
                  event.target.files?.length &&
                  void handleImages(event.target.files)
                }
              />
            </label>
            {uploadError && <p className="form-error">{uploadError}</p>}
            <div className="switches">
              <label>
                <input
                  type="checkbox"
                  checked={editing.isActive}
                  onChange={(event) =>
                    setEditing({ ...editing, isActive: event.target.checked })
                  }
                />{" "}
                Активен
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={editing.isAvailable}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      isAvailable: event.target.checked,
                    })
                  }
                />{" "}
                В наличии
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={editing.isFeatured}
                  onChange={(event) =>
                    setEditing({ ...editing, isFeatured: event.target.checked })
                  }
                />{" "}
                Популярное
              </label>
            </div>
            <button className="button primary">
              {editing.id ? "Сохранить" : "Создать"}
            </button>
            {editing.id && (
              <button
                className="button danger"
                type="button"
                onClick={async () => {
                  if (
                    window.confirm(
                      `Удалить «${editing.name}»? История заказов сохранится.`,
                    )
                  ) {
                    await save(`/api/admin/products/${editing.id}`, {
                      method: "DELETE",
                    });
                    setEditorOpen(false);
                    setEditing(blank);
                  }
                }}
              >
                Удалить товар
              </button>
            )}
          </form>
        </div>
      )}
      <div className="admin-table product-admin-table">
        {!products.length && (
          <AdminEmpty
            title="Товары не найдены"
            text="Добавьте первый товар или измените поиск."
          />
        )}
        {products.map((product) => (
          <article key={product.id}>
            <img src={product.imageUrl} alt="" />
            <div>
              <strong>{product.name}</strong>
              <p>
                {money(product.price)} / {product.unit}
              </p>
            </div>
            <span
              className={
                product.isAvailable ? "status-pill ok" : "status-pill stop"
              }
            >
              {product.isAvailable ? "В наличии" : "Стоп"}
            </span>
            {canChangeAvailability && (
              <button
                onClick={() =>
                  void save(`/api/admin/products/${product.id}`, {
                    method: "PUT",
                    body: JSON.stringify(
                      editable
                        ? { ...product, isAvailable: !product.isAvailable }
                        : { isAvailable: !product.isAvailable },
                    ),
                  })
                }
              >
                {product.isAvailable ? "В стоп-лист" : "Вернуть в меню"}
              </button>
            )}
            {editable && (
              <button
                onClick={() => {
                  setEditing({
                    ...product,
                    images: product.images?.length
                      ? product.images
                      : [product.imageUrl],
                  });
                  setEditorOpen(true);
                }}
              >
                Редактировать
              </button>
            )}
          </article>
        ))}
      </div>
    </>
  );
}

function AdminAddonRow({
  addon,
  save,
}: {
  addon: Addon;
  save: (url: string, init?: RequestInit) => Promise<void>;
}) {
  const [draft, setDraft] = useState(addon);
  useEffect(() => setDraft(addon), [addon.name, addon.price, addon.isActive]);
  return (
    <article>
      <input
        value={draft.name}
        onChange={(event) => setDraft({ ...draft, name: event.target.value })}
        aria-label="Название дополнения"
      />
      <input
        type="number"
        min="0"
        value={draft.price}
        onChange={(event) =>
          setDraft({ ...draft, price: Number(event.target.value) })
        }
        aria-label="Цена дополнения"
      />
      <label>
        <input
          type="checkbox"
          checked={draft.isActive}
          onChange={(event) =>
            setDraft({ ...draft, isActive: event.target.checked })
          }
        />{" "}
        Активно
      </label>
      <button
        type="button"
        onClick={() =>
          save("/api/admin/addons/" + addon.id, {
            method: "PUT",
            body: JSON.stringify(draft),
          })
        }
      >
        Сохранить
      </button>
      <button
        type="button"
        onClick={() =>
          save("/api/admin/addons/" + addon.id, { method: "DELETE" })
        }
      >
        Удалить
      </button>
    </article>
  );
}

function AdminCategories({
  admin,
  save,
  query,
}: {
  admin: AdminBootstrap;
  save: (url: string, init?: RequestInit) => Promise<void>;
  query: string;
}) {
  const blank: Category = {
    id: "",
    name: "",
    minPrice: "",
    sortOrder: admin.categories.length + 1,
    isActive: true,
  };
  const [editing, setEditing] = useState<Category | null>(null);
  const editable = can(admin, "products.edit");
  const normalized = query.trim().toLowerCase();
  const categories = admin.categories.filter(
    (category) =>
      !normalized || category.name.toLowerCase().includes(normalized),
  );
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    await save(
      editing.id
        ? `/api/admin/categories/${editing.id}`
        : "/api/admin/categories",
      { method: editing.id ? "PUT" : "POST", body: JSON.stringify(editing) },
    );
    setEditing(null);
  }
  return (
    <>
      <AdminSectionHero
        eyebrow="Управление меню"
        title="КАТЕГОРИИ"
        text="Создавайте, сортируйте и отключайте разделы каталога."
        action={
          editable ? (
            <button
              className="button primary"
              onClick={() => setEditing(blank)}
            >
              <Plus size={18} /> Добавить категорию
            </button>
          ) : undefined
        }
      />
      <div className="admin-table category-admin-table">
        {!categories.length && (
          <AdminEmpty
            title="Категорий пока нет"
            text="Создайте категорию, чтобы организовать меню."
          />
        )}
        {categories
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((category) => (
            <article key={category.id}>
              <b className="admin-sort-index">{category.sortOrder}</b>
              <div>
                <strong>{category.name}</strong>
                <p>{category.minPrice || "Подпись цены не задана"}</p>
              </div>
              <span>
                {
                  admin.products.filter(
                    (product) => product.categoryId === category.id,
                  ).length
                }{" "}
                товаров
              </span>
              <span
                className={
                  category.isActive === false
                    ? "status-pill stop"
                    : "status-pill ok"
                }
              >
                {category.isActive === false ? "Отключена" : "Активна"}
              </span>
              {editable && (
                <button onClick={() => setEditing(category)}>
                  Редактировать
                </button>
              )}
            </article>
          ))}
      </div>
      {editing && (
        <div
          className="admin-editor-shell"
          role="dialog"
          aria-modal="true"
          aria-label="Редактор категории"
        >
          <button
            className="admin-editor-backdrop"
            onClick={() => setEditing(null)}
            aria-label="Закрыть"
          />
          <form
            className="admin-form admin-card-form admin-editor"
            onSubmit={submit}
          >
            <button
              className="admin-editor-close"
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Закрыть"
            >
              <X />
            </button>
            <div className="admin-section-title compact">
              <h3>
                {editing.id ? "Редактировать категорию" : "Новая категория"}
              </h3>
            </div>
            <label>
              Название
              <input
                required
                value={editing.name}
                onChange={(event) =>
                  setEditing({ ...editing, name: event.target.value })
                }
              />
            </label>
            <label>
              Подпись цены
              <input
                value={editing.minPrice}
                onChange={(event) =>
                  setEditing({ ...editing, minPrice: event.target.value })
                }
                placeholder="Например, от 320 ₽"
              />
            </label>
            <label>
              Порядок
              <input
                type="number"
                min="0"
                value={editing.sortOrder}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    sortOrder: Number(event.target.value),
                  })
                }
              />
            </label>
            <label className="admin-toggle">
              <input
                type="checkbox"
                checked={editing.isActive !== false}
                onChange={(event) =>
                  setEditing({ ...editing, isActive: event.target.checked })
                }
              />{" "}
              Активна
            </label>
            <button className="button primary">Сохранить</button>
            {editing.id && (
              <button
                type="button"
                className="button danger"
                onClick={async () => {
                  if (window.confirm(`Удалить категорию «${editing.name}»?`)) {
                    await save(`/api/admin/categories/${editing.id}`, {
                      method: "DELETE",
                    });
                    setEditing(null);
                  }
                }}
              >
                Удалить категорию
              </button>
            )}
          </form>
        </div>
      )}
    </>
  );
}

function AdminAddons({
  admin,
  save,
  uploadImage,
  query,
}: {
  admin: AdminBootstrap;
  save: (url: string, init?: RequestInit) => Promise<void>;
  uploadImage: (file: File) => Promise<string>;
  query: string;
}) {
  const blank: Addon = {
    id: "",
    name: "",
    price: 0,
    group: "Соусы",
    description: "",
    imageUrl: "",
    isCustomerVisible: true,
    sortOrder: admin.addons.length + 1,
    isActive: true,
  };
  const [editing, setEditing] = useState<Addon | null>(null);
  const [modifierEditing, setModifierEditing] = useState<ModifierGroup | null>(null);
  const [modifierOptionsText, setModifierOptionsText] = useState("");
  const [uploadError, setUploadError] = useState("");
  const editable = can(admin, "products.edit");
  const normalized = query.trim().toLowerCase();
  const addons = admin.addons.filter(
    (addon) =>
      !normalized ||
      `${addon.name} ${addon.group}`.toLowerCase().includes(normalized),
  );
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    await save(
      editing.id ? `/api/admin/addons/${editing.id}` : "/api/admin/addons",
      { method: editing.id ? "PUT" : "POST", body: JSON.stringify(editing) },
    );
    setEditing(null);
  }
  async function submitModifier(event: FormEvent) {
    event.preventDefault();
    if (!modifierEditing) return;
    const options = modifierOptionsText.split("\n").map((line, index) => {
      const [name, rawPrice] = line.split("|");
      const previous = modifierEditing.options[index];
      return { id: previous?.id || crypto.randomUUID?.() || `option-${index}`, name: name?.trim(), price: Math.max(0, Number(rawPrice || 0)), isActive: true, defaultSelected: previous?.defaultSelected || false, sortOrder: index };
    }).filter((option) => option.name);
    await save(modifierEditing.id ? `/api/admin/modifier-groups/${modifierEditing.id}` : "/api/admin/modifier-groups", { method: modifierEditing.id ? "PUT" : "POST", body: JSON.stringify({ ...modifierEditing, options }) });
    setModifierEditing(null);
  }
  async function setImage(file: File) {
    try {
      setUploadError("");
      const imageUrl = await uploadImage(file);
      setEditing((current) => (current ? { ...current, imageUrl } : current));
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Ошибка загрузки",
      );
    }
  }
  return (
    <>
      <AdminSectionHero
        eyebrow="Управление меню"
        title="ДОПОЛНЕНИЯ"
        text="Соусы, добавки и другие опции, доступные выбранным товарам."
        action={
          editable ? (
            <button
              className="button primary"
              onClick={() => setEditing(blank)}
            >
              <Plus size={18} /> Добавить дополнение
            </button>
          ) : undefined
        }
      />
      <div className="admin-table addon-admin-table">
        {!addons.length && (
          <AdminEmpty
            title="Дополнений пока нет"
            text="Создайте первое дополнение и назначьте его товарам."
          />
        )}
        {addons.map((addon) => (
          <article key={addon.id}>
            {addon.imageUrl ? (
              <img src={addon.imageUrl} alt="" />
            ) : (
              <div className="admin-image-fallback">+</div>
            )}
            <div>
              <strong>{addon.name}</strong>
              <p>{addon.group}</p>
              <small>
                Используется в{" "}
                {
                  admin.products.filter((product) =>
                    product.addonIds?.includes(addon.id),
                  ).length
                }{" "}
                товарах
              </small>
            </div>
            <b>{money(addon.price)}</b>
            <span
              className={addon.isActive ? "status-pill ok" : "status-pill stop"}
            >
              {addon.isActive ? "Активно" : "Отключено"}
            </span>
            {editable && (
              <button onClick={() => setEditing(addon)}>Редактировать</button>
            )}
          </article>
        ))}
      </div>
      <section className="admin-card-form modifier-admin-section">
        <div className="admin-section-title compact"><h3>Группы модификаторов</h3><p>Например, размер или выбор соуса. Варианты и цены задаются здесь, затем группа назначается товару.</p></div>
        {editable && <button className="button ghost" type="button" onClick={() => { const draft: ModifierGroup = { id: "", name: "", selection: "single", required: false, minSelections: 0, maxSelections: 1, options: [], isActive: true }; setModifierEditing(draft); setModifierOptionsText(""); }}><Plus size={18} /> Новая группа</button>}
        <div className="admin-table">
          {admin.modifierGroups.map((group) => <article key={group.id}><div><strong>{group.name}</strong><p>{group.selection === "single" ? "Один вариант" : `Несколько · до ${group.maxSelections}`}{group.required ? " · обязательно" : ""}</p><small>{group.options.length} вариантов</small></div>{editable && <button type="button" onClick={() => { setModifierEditing(group); setModifierOptionsText(group.options.map((option) => `${option.name}|${option.price}`).join("\n")); }}>Редактировать</button>}</article>)}
        </div>
      </section>
      {modifierEditing && <div className="admin-editor-shell" role="dialog" aria-modal="true" aria-label="Редактор группы модификаторов"><button className="admin-editor-backdrop" onClick={() => setModifierEditing(null)} aria-label="Закрыть" /><form className="admin-form admin-card-form admin-editor" onSubmit={submitModifier}><button className="admin-editor-close" type="button" onClick={() => setModifierEditing(null)} aria-label="Закрыть"><X /></button><div className="admin-section-title compact"><h3>{modifierEditing.id ? "Редактировать группу" : "Новая группа"}</h3></div><label>Название<input required value={modifierEditing.name} onChange={(event) => setModifierEditing({ ...modifierEditing, name: event.target.value })} /></label><div className="two-fields"><label>Тип<select value={modifierEditing.selection} onChange={(event) => setModifierEditing({ ...modifierEditing, selection: event.target.value as "single" | "multiple", maxSelections: event.target.value === "single" ? 1 : Math.max(2, modifierEditing.maxSelections) })}><option value="single">Один вариант</option><option value="multiple">Несколько вариантов</option></select></label><label><input type="checkbox" checked={modifierEditing.required} onChange={(event) => setModifierEditing({ ...modifierEditing, required: event.target.checked, minSelections: event.target.checked ? 1 : 0 })} /> Обязательный выбор</label></div>{modifierEditing.selection === "multiple" && <label>Максимум вариантов<input type="number" min="1" value={modifierEditing.maxSelections} onChange={(event) => setModifierEditing({ ...modifierEditing, maxSelections: Number(event.target.value) })} /></label>}<label>Варианты — один на строку, формат «Название|Цена»<textarea required rows={7} value={modifierOptionsText} onChange={(event) => setModifierOptionsText(event.target.value)} placeholder={"Сырный|50\nКлассический|0"} /></label><label><input type="checkbox" checked={modifierEditing.isActive} onChange={(event) => setModifierEditing({ ...modifierEditing, isActive: event.target.checked })} /> Активна</label><div className="admin-form-actions"><button className="button primary">Сохранить</button>{modifierEditing.id && <button className="button danger" type="button" onClick={() => { if (window.confirm("Удалить группу модификаторов?")) void save(`/api/admin/modifier-groups/${modifierEditing.id}`, { method: "DELETE" }).then(() => setModifierEditing(null)); }}>Удалить</button>}</div></form></div>}
      {editing && (
        <div
          className="admin-editor-shell"
          role="dialog"
          aria-modal="true"
          aria-label="Редактор дополнения"
        >
          <button
            className="admin-editor-backdrop"
            onClick={() => setEditing(null)}
            aria-label="Закрыть"
          />
          <form
            className="admin-form admin-card-form admin-editor"
            onSubmit={submit}
          >
            <button
              className="admin-editor-close"
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Закрыть"
            >
              <X />
            </button>
            <div className="admin-section-title compact">
              <h3>
                {editing.id ? "Редактировать дополнение" : "Новое дополнение"}
              </h3>
            </div>
            {editing.imageUrl && (
              <img
                className="admin-image-preview"
                src={editing.imageUrl}
                alt=""
              />
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) =>
                event.target.files?.[0] && void setImage(event.target.files[0])
              }
            />
            {uploadError && <p className="form-error">{uploadError}</p>}
            <label>
              Название
              <input
                required
                value={editing.name}
                onChange={(event) =>
                  setEditing({ ...editing, name: event.target.value })
                }
              />
            </label>
            <div className="two-fields">
              <label>
                Группа
                <input
                  value={editing.group}
                  onChange={(event) =>
                    setEditing({ ...editing, group: event.target.value })
                  }
                />
              </label>
              <label>
                Цена
                <input
                  type="number"
                  min="0"
                  value={editing.price}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      price: Number(event.target.value),
                    })
                  }
                />
              </label>
            </div>
            <label>
              Описание
              <textarea
                value={editing.description || ""}
                onChange={(event) =>
                  setEditing({ ...editing, description: event.target.value })
                }
              />
            </label>
            <label>
              Порядок
              <input
                type="number"
                min="0"
                value={editing.sortOrder || 0}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    sortOrder: Number(event.target.value),
                  })
                }
              />
            </label>
            <div className="switches">
              <label>
                <input
                  type="checkbox"
                  checked={editing.isActive}
                  onChange={(event) =>
                    setEditing({ ...editing, isActive: event.target.checked })
                  }
                />{" "}
                Активно
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={editing.isCustomerVisible !== false}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      isCustomerVisible: event.target.checked,
                    })
                  }
                />{" "}
                Видно клиенту
              </label>
            </div>
            <button className="button primary">Сохранить</button>
            {editing.id && (
              <button
                className="button danger"
                type="button"
                onClick={async () => {
                  if (
                    window.confirm(
                      `Удалить «${editing.name}»? Связи с товарами будут сняты.`,
                    )
                  ) {
                    await save(`/api/admin/addons/${editing.id}`, {
                      method: "DELETE",
                    });
                    setEditing(null);
                  }
                }}
              >
                Удалить
              </button>
            )}
          </form>
        </div>
      )}
    </>
  );
}

function AdminClients({
  admin,
  query,
}: {
  admin: AdminBootstrap;
  query: string;
}) {
  const clients = useMemo(() => {
    const byPhone = new Map<
      string,
      {
        name: string;
        phone: string;
        orders: Order[];
        total: number;
        lastAt: string;
      }
    >();
    admin.orders.forEach((order) => {
      const key =
        order.phone.replace(/\D/g, "") || order.customerName.toLowerCase();
      const item = byPhone.get(key) || {
        name: order.customerName,
        phone: order.phone,
        orders: [],
        total: 0,
        lastAt: order.createdAt,
      };
      item.orders.push(order);
      item.total += order.status === "cancelled" ? 0 : order.total;
      if (order.createdAt > item.lastAt) item.lastAt = order.createdAt;
      byPhone.set(key, item);
    });
    return [...byPhone.values()].sort((a, b) =>
      b.lastAt.localeCompare(a.lastAt),
    );
  }, [admin.orders]);
  const normalized = query.trim().toLowerCase();
  const filtered = clients.filter(
    (client) =>
      !normalized ||
      `${client.name} ${client.phone}`.toLowerCase().includes(normalized),
  );
  return (
    <>
      <AdminSectionHero
        eyebrow="История заказов"
        title="КЛИЕНТЫ"
        text="Справочник формируется автоматически из реальных заказов и не хранит лишних данных."
      />
      <div className="admin-table client-admin-table">
        {!filtered.length && (
          <AdminEmpty
            title="Клиентов пока нет"
            text="Они появятся здесь после первого заказа."
          />
        )}
        {filtered.map((client) => (
          <article key={client.phone}>
            <div className="admin-avatar">
              <span>{client.name.slice(0, 1)}</span>
            </div>
            <div>
              <strong>{client.name}</strong>
              <p>
                <a href={`tel:${client.phone}`}>{client.phone}</a>
              </p>
              <small>
                Последний заказ:{" "}
                {new Date(client.lastAt).toLocaleDateString("ru-RU")}
              </small>
            </div>
            <span>{client.orders.length} заказов</span>
            {can(admin, "analytics.financial") && <b>{money(client.total)}</b>}
          </article>
        ))}
      </div>
    </>
  );
}

function AdminUsers({
  admin,
  save,
  uploadImage,
  query,
}: {
  admin: AdminBootstrap;
  save: (url: string, init?: RequestInit) => Promise<void>;
  uploadImage: (file: File) => Promise<string>;
  query: string;
}) {
  const blankUser = {
    login: "",
    password: "",
    firstName: "",
    lastName: "",
    displayName: "",
    role: "EMPLOYEE" as UserRole,
    position: "Сотрудник",
    avatarUrl: "",
    phone: "",
    workPointId: "",
    shiftType: "DAY" as ShiftType,
    telegramLinkCode: "",
    isActive: true,
  };
  const [user, setUser] = useState(blankUser);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [editDraft, setEditDraft] = useState(blankUser);
  const [uploadError, setUploadError] = useState("");
  const owner = can(admin, "users.create");
  const normalized = query.trim().toLowerCase();
  const users = admin.users.filter(
    (item) =>
      !normalized ||
      `${userName(item)} ${item.phone} ${item.position} ${roleLabel(item.role)}`
        .toLowerCase()
        .includes(normalized),
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!owner) return;
    await save("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(user),
    });
    setUser(blankUser);
    setCreating(false);
  }

  async function submitEdit(event: FormEvent) {
    event.preventDefault();
    if (!owner || !editing) return;
    await save(`/api/admin/users/${editing.id}`, {
      method: "PUT",
      body: JSON.stringify(editDraft),
    });
    setEditing(null);
  }

  function startEdit(item: AdminUser) {
    setUploadError("");
    setEditing(item);
    setEditDraft({
      login: item.login,
      password: "",
      firstName: item.firstName || "",
      lastName: item.lastName || "",
      displayName: item.displayName || "",
      role: item.role,
      position: item.position || roleLabel(item.role),
      avatarUrl: item.avatarUrl || "",
      phone: item.phone || "",
      workPointId: item.workPointId || "",
      shiftType: item.shiftType || "DAY",
      telegramLinkCode: "",
      isActive: item.isActive,
    });
  }

  async function setUserImage(file: File, mode: "create" | "edit") {
    try {
      setUploadError("");
      const avatarUrl = await uploadImage(file);
      if (mode === "create") setUser((current) => ({ ...current, avatarUrl }));
      else setEditDraft((current) => ({ ...current, avatarUrl }));
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Ошибка загрузки",
      );
    }
  }

  return (
    <>
      <AdminSectionHero
        eyebrow="Управление командой"
        title="СОТРУДНИКИ"
        text="Роли, рабочие точки и доступ сотрудников. Владелец защищён от удаления."
        action={
          owner ? (
            <button
              className="button primary"
              type="button"
              onClick={() => {
                setUploadError("");
                setCreating(true);
              }}
            >
              + Добавить сотрудника
            </button>
          ) : undefined
        }
      />
      {owner && creating && (
        <div
          className="admin-editor-shell"
          role="dialog"
          aria-modal="true"
          aria-label="Добавить сотрудника"
        >
          <button
            className="admin-editor-backdrop"
            type="button"
            aria-label="Закрыть"
            onClick={() => setCreating(false)}
          />
          <form
            className="admin-form admin-card-form user-create-form admin-editor"
            onSubmit={submit}
          >
            <button
              className="admin-editor-close"
              type="button"
              aria-label="Закрыть"
              onClick={() => setCreating(false)}
            >
              <X />
            </button>
            <div className="admin-section-title compact">
              <h3>Добавить сотрудника</h3>
              <p>Заполните профиль и назначьте роль.</p>
            </div>
            <div className="profile-photo-row">
              <div className="admin-avatar profile-photo">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" />
                ) : (
                  <span>
                    {`${user.firstName} ${user.lastName}`.trim().slice(0, 1) ||
                      "С"}
                  </span>
                )}
              </div>
              <label className="file-field">
                Фото
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) =>
                    event.target.files?.[0] &&
                    void setUserImage(event.target.files[0], "create")
                  }
                />
              </label>
            </div>
            {uploadError && <p className="form-error">{uploadError}</p>}
            <div className="two-fields">
              <input
                value={user.firstName}
                onChange={(event) =>
                  setUser({ ...user, firstName: event.target.value })
                }
                placeholder="Имя"
                required
              />
              <input
                value={user.lastName}
                onChange={(event) =>
                  setUser({ ...user, lastName: event.target.value })
                }
                placeholder="Фамилия"
                required
              />
            </div>
            <div className="two-fields">
              <input
                value={user.login}
                onChange={(event) =>
                  setUser({ ...user, login: event.target.value })
                }
                placeholder="login"
                required
              />
              <input
                type="password"
                value={user.password}
                onChange={(event) =>
                  setUser({ ...user, password: event.target.value })
                }
                placeholder="пароль"
                required
              />
            </div>
            <div className="two-fields">
              <input
                value={user.position}
                onChange={(event) =>
                  setUser({ ...user, position: event.target.value })
                }
                placeholder="должность"
              />
              <input
                inputMode="tel"
                value={user.phone}
                onChange={(event) =>
                  setUser({
                    ...user,
                    phone: formatRussianPhone(event.target.value),
                  })
                }
                placeholder="+7 (___) ___-__-__"
              />
            </div>
            <div className="two-fields">
              <select
                value={user.workPointId}
                onChange={(event) =>
                  setUser({ ...user, workPointId: event.target.value })
                }
              >
                <option value="">Точка не выбрана</option>
                {admin.pickupPoints.map((point) => (
                  <option key={point.id} value={point.id}>
                    {point.name}
                  </option>
                ))}
              </select>
              <select
                value={user.shiftType}
                onChange={(event) =>
                  setUser({
                    ...user,
                    shiftType: event.target.value as ShiftType,
                  })
                }
              >
                <option value="DAY">Дневная смена · 09:00–21:00</option>
                <option value="NIGHT">Ночная смена · 21:00–09:00</option>
              </select>
            </div>
            <label className="admin-wide-field">
              Код подключения Telegram
              <input
                value={user.telegramLinkCode}
                onChange={(event) =>
                  setUser({
                    ...user,
                    telegramLinkCode: event.target.value.toUpperCase(),
                  })
                }
                placeholder="Код, который прислал бот"
              />
            </label>
            <select
              value={user.role}
              onChange={(event) =>
                setUser({ ...user, role: event.target.value as UserRole })
              }
            >
              <option value="EMPLOYEE">Сотрудник</option>
              <option value="MANAGER">Управляющий</option>
              <option value="CO_OWNER">Совладелец</option>
              <option value="OWNER">Владелец</option>
            </select>
            <button className="button primary">Добавить пользователя</button>
          </form>
        </div>
      )}
      {owner && editing && (
        <div
          className="admin-editor-shell"
          role="dialog"
          aria-modal="true"
          aria-label="Редактировать сотрудника"
        >
          <button
            className="admin-editor-backdrop"
            type="button"
            aria-label="Закрыть"
            onClick={() => setEditing(null)}
          />
          <form
            className="admin-form admin-card-form user-edit-form admin-editor"
            onSubmit={submitEdit}
          >
            <button
              className="admin-editor-close"
              type="button"
              aria-label="Закрыть"
              onClick={() => setEditing(null)}
            >
              <X />
            </button>
            <div className="admin-section-title compact">
              <h3>Редактировать сотрудника</h3>
              <p>{editing.login}</p>
            </div>
            <div className="profile-photo-row">
              <div className="admin-avatar profile-photo">
                {editDraft.avatarUrl ? (
                  <img src={editDraft.avatarUrl} alt="" />
                ) : (
                  <span>
                    {`${editDraft.firstName} ${editDraft.lastName}`
                      .trim()
                      .slice(0, 1) || "С"}
                  </span>
                )}
              </div>
              <label className="file-field">
                Фото
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) =>
                    event.target.files?.[0] &&
                    void setUserImage(event.target.files[0], "edit")
                  }
                />
              </label>
            </div>
            {uploadError && <p className="form-error">{uploadError}</p>}
            <div className="two-fields">
              <input
                value={editDraft.firstName}
                onChange={(event) =>
                  setEditDraft({ ...editDraft, firstName: event.target.value })
                }
                placeholder="Имя"
                required
              />
              <input
                value={editDraft.lastName}
                onChange={(event) =>
                  setEditDraft({ ...editDraft, lastName: event.target.value })
                }
                placeholder="Фамилия"
                required
              />
            </div>
            <div className="two-fields">
              <input
                value={editDraft.position}
                onChange={(event) =>
                  setEditDraft({ ...editDraft, position: event.target.value })
                }
                placeholder="должность"
              />
              <input
                inputMode="tel"
                value={editDraft.phone}
                onChange={(event) =>
                  setEditDraft({
                    ...editDraft,
                    phone: formatRussianPhone(event.target.value),
                  })
                }
                placeholder="+7 (___) ___-__-__"
              />
            </div>
            <div className="two-fields">
              <select
                value={editDraft.workPointId}
                onChange={(event) =>
                  setEditDraft({
                    ...editDraft,
                    workPointId: event.target.value,
                  })
                }
              >
                <option value="">Точка не выбрана</option>
                {admin.pickupPoints.map((point) => (
                  <option key={point.id} value={point.id}>
                    {point.name}
                  </option>
                ))}
              </select>
              <select
                value={editDraft.shiftType}
                onChange={(event) =>
                  setEditDraft({
                    ...editDraft,
                    shiftType: event.target.value as ShiftType,
                  })
                }
              >
                <option value="DAY">Дневная смена · 09:00–21:00</option>
                <option value="NIGHT">Ночная смена · 21:00–09:00</option>
              </select>
            </div>
            <div className="two-fields">
              <select
                value={editDraft.role}
                onChange={(event) =>
                  setEditDraft({
                    ...editDraft,
                    role: event.target.value as UserRole,
                  })
                }
              >
                <option value="EMPLOYEE">Сотрудник</option>
                <option value="MANAGER">Управляющий</option>
                <option value="CO_OWNER">Совладелец</option>
                <option value="OWNER">Владелец</option>
              </select>
              <input
                type="password"
                value={editDraft.password}
                onChange={(event) =>
                  setEditDraft({ ...editDraft, password: event.target.value })
                }
                placeholder="новый пароль, если нужно"
              />
            </div>
            <label className="admin-wide-field">
              Код подключения Telegram
              <input
                value={editDraft.telegramLinkCode}
                onChange={(event) =>
                  setEditDraft({
                    ...editDraft,
                    telegramLinkCode: event.target.value.toUpperCase(),
                  })
                }
                placeholder={
                  editing.telegramChatId
                    ? "Telegram уже подключён"
                    : "Код, который прислал бот"
                }
              />
            </label>
            {editing.telegramChatId && (
              <button
                type="button"
                className="button danger"
                onClick={async () => {
                  if (!window.confirm(`Отвязать Telegram от сотрудника «${userName(editing)}»?`)) return;
                  await save(`/api/admin/users/${editing.id}`, {
                    method: "PUT",
                    body: JSON.stringify({ ...editDraft, telegramLinkCode: "", telegramDisconnect: true }),
                  });
                  setEditing(null);
                }}
              >
                Отвязать Telegram
              </button>
            )}
            <div className="switches">
              <label>
                <input
                  type="checkbox"
                  checked={editing.role === "OWNER" ? true : editDraft.isActive}
                  disabled={editing.role === "OWNER"}
                  onChange={(event) =>
                    setEditDraft({
                      ...editDraft,
                      isActive: event.target.checked,
                    })
                  }
                />
                {editing.role === "OWNER"
                  ? "Владелец всегда активен"
                  : "Активен"}
              </label>
            </div>
            <button className="button primary">Сохранить сотрудника</button>
            <button
              type="button"
              className="button ghost"
              onClick={() => setEditing(null)}
            >
              Отмена
            </button>
            {editing.id !== admin.currentUser.id &&
              editing.role !== "OWNER" && (
                <button
                  type="button"
                  className="button danger"
                  onClick={async () => {
                    await save("/api/admin/users/" + editing.id, {
                      method: "DELETE",
                    });
                    setEditing(null);
                  }}
                >
                  Удалить сотрудника
                </button>
              )}
          </form>
        </div>
      )}
      <div className="user-grid">
        {!users.length && (
          <AdminEmpty
            title="Сотрудники не найдены"
            text="Измените поисковый запрос."
          />
        )}
        {users.map((item) => (
          <article key={item.id} className="user-card">
            <div className="admin-avatar">
              {item.avatarUrl ? (
                <img src={item.avatarUrl} alt="" />
              ) : (
                <span>{userName(item).slice(0, 1)}</span>
              )}
            </div>
            <div>
              <strong>{userName(item)}</strong>
              <p>
                {roleLabel(item.role)} · {item.phone || "Телефон не указан"}
              </p>
              <small>
                {item.position || roleLabel(item.role)}
                {pointName(admin, item.workPointId)
                  ? ` · ${pointName(admin, item.workPointId)}`
                  : ""}
              </small>
              <small>
                {shiftLabel(item.shiftType || "DAY")} · Telegram:{" "}
                {item.telegramChatId ? "подключён" : "не подключён"}
              </small>
            </div>
            {owner && (
              <button onClick={() => startEdit(item)}>Редактировать</button>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
function AdminPickup({
  admin,
  save,
  uploadImage,
  query,
}: {
  admin: AdminBootstrap;
  save: (url: string, init?: RequestInit) => Promise<void>;
  uploadImage: (file: File) => Promise<string>;
  query: string;
}) {
  const blank: PickupPoint = {
    id: "",
    name: "",
    address: "",
    comment: "",
    description: "",
    imageUrl: "",
    services: [],
    sortOrder: admin.pickupPoints.length + 1,
    phone: "",
    hours: admin.settings.workHours,
    mapUrl: "",
    yandexFoodUrl: "",
    deliveryClubUrl: "",
    isActive: true,
  };
  const [point, setPoint] = useState<PickupPoint | null>(null);
  const [uploadError, setUploadError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!point) return;
    await save(
      point.id
        ? `/api/admin/pickup-points/${point.id}`
        : "/api/admin/pickup-points",
      { method: point.id ? "PUT" : "POST", body: JSON.stringify(point) },
    );
    setPoint(null);
  }
  const normalized = query.trim().toLowerCase();
  const points = admin.pickupPoints.filter(
    (item) =>
      !normalized ||
      `${item.name} ${item.address} ${item.comment || ""}`
        .toLowerCase()
        .includes(normalized),
  );
  async function setImage(file: File) {
    try {
      setUploadError("");
      const imageUrl = await uploadImage(file);
      setPoint((current) => (current ? { ...current, imageUrl } : current));
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Ошибка загрузки",
      );
    }
  }
  return (
    <>
      <AdminSectionHero
        eyebrow="Управление точками"
        title="КИОСКИ"
        text="Активные точки сразу доступны клиентам для самовывоза."
        action={
          can(admin, "settings.manage") ? (
            <button className="button primary" onClick={() => setPoint(blank)}>
              <Plus size={18} /> Добавить киоск
            </button>
          ) : undefined
        }
      />
      <div className="admin-table pickup-admin-table">
        {!points.length && (
          <AdminEmpty
            title="Киоски не добавлены"
            text="Добавьте точку самовывоза."
          />
        )}
        {points.map((item) => (
          <article key={item.id}>
            {item.imageUrl ? (
              <img src={item.imageUrl} alt="" />
            ) : (
              <div className="admin-image-fallback">
                <Store />
              </div>
            )}
            <div>
              <strong>{item.name}</strong>
              <p>{item.address || "Адрес не указан"}</p>
              {item.comment && <small>{item.comment}</small>}
              {!!item.services?.length && (
                <small>{item.services.join(" · ")}</small>
              )}
            </div>
            <span>{item.hours}</span>
            <span
              className={item.isActive ? "status-pill ok" : "status-pill stop"}
            >
              {item.isActive ? "Активен" : "Отключён"}
            </span>
            {can(admin, "settings.manage") && (
              <button onClick={() => setPoint(item)}>Редактировать</button>
            )}
          </article>
        ))}
      </div>
      {point && (
        <div
          className="admin-editor-shell"
          role="dialog"
          aria-modal="true"
          aria-label="Редактор киоска"
        >
          <button
            className="admin-editor-backdrop"
            onClick={() => setPoint(null)}
            aria-label="Закрыть"
          />
          <form
            className="admin-form admin-card-form admin-editor"
            onSubmit={submit}
          >
            <button
              className="admin-editor-close"
              type="button"
              onClick={() => setPoint(null)}
              aria-label="Закрыть"
            >
              <X />
            </button>
            <div className="admin-section-title compact">
              <h3>{point.id ? "Редактировать киоск" : "Новый киоск"}</h3>
            </div>
            {point.imageUrl && (
              <img
                className="admin-image-preview"
                src={point.imageUrl}
                alt=""
              />
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) =>
                event.target.files?.[0] && void setImage(event.target.files[0])
              }
            />
            {uploadError && <p className="form-error">{uploadError}</p>}
            <label>
              Название
              <input
                required
                value={point.name}
                onChange={(event) =>
                  setPoint({ ...point, name: event.target.value })
                }
              />
            </label>
            <label>
              Адрес
              <input
                value={point.address}
                onChange={(event) =>
                  setPoint({ ...point, address: event.target.value })
                }
              />
            </label>
            <label>
              Ориентир
              <input
                value={point.comment || ""}
                onChange={(event) =>
                  setPoint({ ...point, comment: event.target.value })
                }
              />
            </label>
            <label>
              Описание
              <textarea
                value={point.description || ""}
                onChange={(event) =>
                  setPoint({ ...point, description: event.target.value })
                }
              />
            </label>
            <div className="two-fields">
              <label>
                Телефон
                <input
                  inputMode="tel"
                  value={point.phone}
                  onChange={(event) =>
                    setPoint({
                      ...point,
                      phone: formatRussianPhone(event.target.value),
                    })
                  }
                />
              </label>
              <label>
                График
                <input
                  value={point.hours}
                  onChange={(event) =>
                    setPoint({ ...point, hours: event.target.value })
                  }
                />
              </label>
            </div>
            <label>
              Сервисы
              <input
                value={(point.services || []).join(", ")}
                onChange={(event) =>
                  setPoint({
                    ...point,
                    services: event.target.value
                      .split(",")
                      .map((value) => value.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Самовывоз 24/7, Яндекс Еда"
              />
            </label>
            <label>
              Ссылка на карту
              <input
                value={point.mapUrl}
                onChange={(event) =>
                  setPoint({ ...point, mapUrl: event.target.value })
                }
              />
            </label>
            <div className="two-fields">
              <label>
                Яндекс Еда для этой точки
                <input
                  type="url"
                  value={point.yandexFoodUrl}
                  onChange={(event) =>
                    setPoint({ ...point, yandexFoodUrl: event.target.value })
                  }
                  placeholder="https://…"
                />
              </label>
              <label>
                Delivery Club для этой точки
                <input
                  type="url"
                  value={point.deliveryClubUrl}
                  onChange={(event) =>
                    setPoint({ ...point, deliveryClubUrl: event.target.value })
                  }
                  placeholder="https://…"
                />
              </label>
            </div>
            <label>
              Порядок
              <input
                type="number"
                min="0"
                value={point.sortOrder || 0}
                onChange={(event) =>
                  setPoint({ ...point, sortOrder: Number(event.target.value) })
                }
              />
            </label>
            <label className="admin-toggle">
              <input
                type="checkbox"
                checked={point.isActive}
                onChange={(event) =>
                  setPoint({ ...point, isActive: event.target.checked })
                }
              />{" "}
              Активен и доступен для самовывоза
            </label>
            <button className="button primary">Сохранить</button>
            {point.id && (
              <button
                type="button"
                className="button danger"
                onClick={async () => {
                  if (window.confirm(`Удалить киоск «${point.name}»?`)) {
                    await save(`/api/admin/pickup-points/${point.id}`, {
                      method: "DELETE",
                    });
                    setPoint(null);
                  }
                }}
              >
                Удалить киоск
              </button>
            )}
          </form>
        </div>
      )}
    </>
  );
}
function AdminSettings({
  admin,
  save,
}: {
  admin: AdminBootstrap;
  save: (url: string, init?: RequestInit) => Promise<void>;
}) {
  const [settings, setSettings] = useState(admin.settings);
  const editable = can(admin, "settings.manage");
  const [groupCommand, setGroupCommand] = useState("");
  const telegramEvents = [
    ["new_order", "Новый заказ"], ["accepted", "Заказ принят"], ["cancelled", "Заказ отменён"], ["delivering", "Передан курьеру"], ["completed", "Заказ доставлен"], ["catalog_changes", "Меню и товары"], ["staff_changes", "Сотрудники"],
  ];
  async function notificationAction(url: string, init: RequestInit = {}) {
    const response = await apiFetch(url, { ...init, headers: { "content-type": "application/json", authorization: `Bearer ${localStorage.getItem("admin-token") || ""}`, ...(init.headers || {}) } });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || payload.delivery?.reason || "Сервис уведомлений вернул ошибку");
    return payload;
  }
  return (
    <>
      <div className="admin-section-title">
        <h2>Настройки</h2>
        <p>
          Основные контакты, социальные сети и ограничения суммы заказа.
        </p>
      </div>
      <form
        className="admin-form admin-card-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (editable)
            void save("/api/admin/settings", {
              method: "PUT",
              body: JSON.stringify(settings),
            });
        }}
      >
        <fieldset className="settings-group">
          <legend>Контакты</legend>
          {(["phone", "secondaryPhone1", "secondaryPhone2"] as const).map((key, index) => (
            <label key={key}>
              {index === 0 ? "Основной номер" : `Дополнительный номер ${index}`}
              <input disabled={!editable} inputMode="tel" value={settings[key]}
                onChange={(event) => setSettings({ ...settings, [key]: formatRussianPhone(event.target.value) })}
                placeholder="+7 (___) ___-__-__" />
            </label>
          ))}
        </fieldset>
        <fieldset className="settings-group telegram-recipient-settings">
          <legend>Telegram · получатели уведомлений</legend>
          <p>Личные чаты подключаются кодом сотрудника. Для группы создайте одноразовую команду и отправьте её в нужной Telegram-группе.</p>
          <div className="admin-form-actions">
            <button className="button ghost" type="button" disabled={!editable} onClick={async () => { try { const payload = await notificationAction("/api/admin/telegram/group-link", { method: "POST" }); setGroupCommand(payload.command); } catch (error) { window.alert(error instanceof Error ? error.message : "Не удалось создать код"); } }}>Подключить группу</button>
            <button className="button ghost" type="button" disabled={!editable} onClick={async () => { try { await notificationAction("/api/admin/telegram/test", { method: "POST", body: JSON.stringify({}) }); window.alert("Тестовое сообщение Telegram отправлено"); } catch (error) { window.alert(error instanceof Error ? error.message : "Не удалось отправить тест"); } }}>Отправить тест</button>
          </div>
          {groupCommand && <div className="telegram-connect-command"><span>Отправьте в группе в течение 30 минут:</span><code>{groupCommand}</code><button type="button" onClick={() => void navigator.clipboard.writeText(groupCommand)}>Копировать</button></div>}
          <div className="telegram-recipient-list">
            {admin.users.filter((user) => user.telegramChatId).map((user) => {
              const events = user.telegramEvents || telegramEvents.map(([id]) => id);
              return <article key={user.id}><div><strong>{userName(user)}</strong><small>Личный чат · {roleLabel(user.role)}</small><div className="telegram-event-grid">{telegramEvents.map(([id, label]) => <label key={id}><input type="checkbox" disabled={!editable || user.telegramNotificationsEnabled === false} checked={events.includes(id)} onChange={(event) => { const nextEvents = event.target.checked ? [...events, id] : events.filter((item) => item !== id); void save(`/api/admin/telegram/users/${user.id}`, { method: "PUT", body: JSON.stringify({ events: nextEvents }) }); }} /> {label}</label>)}</div></div><div><label className="telegram-recipient-toggle"><input type="checkbox" disabled={!editable} checked={user.telegramNotificationsEnabled !== false} onChange={(event) => void save(`/api/admin/telegram/users/${user.id}`, { method: "PUT", body: JSON.stringify({ isActive: event.target.checked }) })} /> Уведомления</label><span className={user.telegramNotificationsEnabled !== false ? "status-pill ok" : "status-pill stop"}>{user.telegramNotificationsEnabled !== false ? "Активны" : "Отключены"}</span></div></article>;
            })}
            {admin.telegramRecipients.map((recipient) => <article key={recipient.id}><div><strong>{recipient.title}</strong><small>Telegram-группа</small><div className="telegram-event-grid">{telegramEvents.map(([id, label]) => <label key={id}><input type="checkbox" checked={recipient.events.includes(id)} onChange={(event) => { const events = event.target.checked ? [...recipient.events, id] : recipient.events.filter((item) => item !== id); void save(`/api/admin/telegram/recipients/${recipient.id}`, { method: "PUT", body: JSON.stringify({ events }) }); }} /> {label}</label>)}</div></div><div><span className={recipient.isActive ? "status-pill ok" : "status-pill stop"}>{recipient.isActive ? "Активна" : "Отключена"}</span>{editable && <button type="button" className="button danger" onClick={() => { if (window.confirm("Отключить эту Telegram-группу?")) void save(`/api/admin/telegram/recipients/${recipient.id}`, { method: "DELETE" }); }}>Отключить</button>}</div></article>)}
            {!admin.telegramRecipients.length && !admin.users.some((user) => user.telegramChatId) && <p>Получатели пока не подключены.</p>}
          </div>
        </fieldset>
        <fieldset className="settings-group telegram-recipient-settings">
          <legend>MAX · уведомления заказов</legend>
          <p>Получатель MAX задаётся защищёнными переменными MAX_BOT_TOKEN и MAX_CHAT_ID в Layero.</p>
          <div className="admin-form-actions">
            <button className="button ghost" type="button" disabled={!editable} onClick={async () => { try { await notificationAction("/api/admin/max/test", { method: "POST", body: JSON.stringify({}) }); window.alert("Тестовое сообщение MAX отправлено"); } catch (error) { window.alert(error instanceof Error ? error.message : "Не удалось отправить тест MAX"); } }}>Проверить MAX</button>
          </div>
        </fieldset>
        <fieldset className="settings-group">
          <legend>Социальные сети</legend>
          {(["telegramBrand", "maxUrl", "instagramUrl", "ownerTelegram"] as const).map((key) => (
            <label key={key}>
              {{ telegramBrand: "Telegram заведения", maxUrl: "MAX заведения", instagramUrl: "Instagram заведения", ownerTelegram: "Telegram владельца" }[key]}
              <input disabled={!editable} value={settings[key]}
                onChange={(event) => setSettings({ ...settings, [key]: event.target.value })}
                placeholder={key.includes("Url") ? "https://…" : "@username"} />
            </label>
          ))}
        </fieldset>
        <div className="two-fields">
          <input
            disabled={!editable}
            type="number"
            value={settings.deliveryPrice}
            onChange={(event) =>
              setSettings({
                ...settings,
                deliveryPrice: Number(event.target.value),
              })
            }
            placeholder="Стоимость доставки"
          />
          <input
            disabled={!editable}
            type="number"
            value={settings.freeDeliveryFrom}
            onChange={(event) =>
              setSettings({
                ...settings,
                freeDeliveryFrom: Number(event.target.value),
              })
            }
            placeholder="Бесплатно от"
          />
        </div>
        <div className="two-fields">
          <label>Минимальная сумма заказа
            <input disabled={!editable} type="number" min="0" value={settings.minOrderAmount}
              onChange={(event) => setSettings({ ...settings, minOrderAmount: Number(event.target.value) })} />
          </label>
          <label>Максимальная сумма заказа
            <input disabled={!editable} type="number" min="0" value={settings.maxOrderAmount}
              onChange={(event) => setSettings({ ...settings, maxOrderAmount: Number(event.target.value) })} />
          </label>
        </div>
        {editable && (
          <button className="button primary">Сохранить настройки</button>
        )}
      </form>
    </>
  );
}
function AdminSectionHero({
  eyebrow,
  title,
  text,
  action,
}: {
  eyebrow: string;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <header className="admin-section-hero">
      <div>
        <p className="admin-eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      {action && <div className="admin-section-action">{action}</div>}
    </header>
  );
}

function AdminEmpty({ title, text }: { title: string; text: string }) {
  return (
    <div className="admin-empty">
      <Package size={30} />
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}
function SectionHead({ title, text }: { title: string; text: string }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

function EmptyProducts() {
  return (
    <div className="placeholder-panel">
      <h2>Пока здесь пусто.</h2>
      <p>Товары можно добавить или включить через админ-панель.</p>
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
  return (
    <main className="system-state">
      <h1>{title}</h1>
      <p>{text}</p>
      {onAction ? (
        <button className="button primary" type="button" onClick={onAction}>
          {actionLabel || "Повторить"}
        </button>
      ) : (
        <Link className="button primary" to="/">
          На главную
        </Link>
      )}
    </main>
  );
}

export default App;
