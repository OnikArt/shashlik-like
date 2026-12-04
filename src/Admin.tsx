import {loadLegacyStyles} from "./legacyStyles";
import {OrderReceived,QuietState} from "./components/OrderReceived";
import {EditorialHome,DeliveryEditorial,AboutEditorial,ContactsEditorial,OffersEditorial,FavoritesEditorial} from "./components/Editorial";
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
import { apiFetch, apiUrl } from "./api";
import { BrandLogo } from "./components/BrandLogo";
import { UrbanButton } from "./components/UrbanControls";
import {ThemeMode,ActiveTheme,AdminBootstrap,ThemeToggle,can,userName,roleLabel,WinterToggle,ShiftType,telegramReasonText,Order,OrderSchedule,orderStatusMeta,paymentMethodText,Product,Addon,Category,ModifierGroup,UserRole,AdminUser,pointName,shiftLabel,PickupPoint} from "./App";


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

  async function authorized(url: string, init: RequestInit = {}, strict = false) {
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
        if(strict) throw new Error(json.error || "Не удалось сохранить изменения");
        return;
      }
      await load();
      onChanged();
      setSuccess("Изменения сохранены");
      window.setTimeout(() => setSuccess(""), 2600);
    } catch (error) {
      setError("Изменения не сохранены: " + ((error as Error).message || "нет связи с сервером"));
      if(strict)throw error;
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
    { id: "preorders", label: "Новогодние заказы", icon: <CalendarDays />, visible: can(admin, "settings.manage") },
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
        {tab === "preorders" && <AdminPreorders settings={admin.newYearPreorders} availability={admin.preorderAvailability} points={admin.pickupPoints} save={(url,init)=>authorized(url,init,true)} />}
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
  const [kind, setKind] = useState("all");
  const [scheduledFilter,setScheduledFilter]=useState("");
  const [pointFilter,setPointFilter]=useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  useEffect(() => {
    if (!selected) return;
    const fresh = admin.orders.find((order) => order.id === selected.id);
    if (fresh && fresh.updatedAt !== selected.updatedAt) setSelected(fresh);
  }, [admin.orders, selected]);
  const normalized = query.trim().toLowerCase();
  const filtered = admin.orders.filter((order) => {
    if (kind !== "all" && (order.orderType || "regular") !== kind) return false;
    if(scheduledFilter && order.scheduledDate!==scheduledFilter)return false;
    if(pointFilter && order.pickupPointId!==pointFilter)return false;
    const matchesStatus =
      status === "active"
        ? !order.archivedAt
        : status === "archived"
          ? Boolean(order.archivedAt)
          : !order.archivedAt && order.status === status;
    const haystack =
      `${order.orderNumber} ${order.customerName} ${order.phone} ${order.address} ${order.items.map((item) => item.name).join(" ")}`.toLowerCase();
    return matchesStatus && (!normalized || haystack.includes(normalized));
  }).sort((a,b)=>kind==="new_year" ? ((a.scheduledDate||"")+(a.scheduledTime||"")).localeCompare((b.scheduledDate||"")+(b.scheduledTime||"")) : b.createdAt.localeCompare(a.createdAt));
  return (
    <>
      <AdminSectionHero
        eyebrow="Управление заказами"
        title="ЗАКАЗЫ"
        text="Принимайте и контролируйте реальные заказы. Статусы синхронизируются с клиентской страницей."
      />
      <div className="admin-filter-row" aria-label="Фильтр заказов"><label>Дата получения<input type="date" value={scheduledFilter} onChange={e=>setScheduledFilter(e.target.value)}/></label><label>Самовывоз<select value={pointFilter} onChange={e=>setPointFilter(e.target.value)}><option value="">Все точки</option>{admin.pickupPoints.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><span>Заказов: {filtered.length}</span>
        <label>Тип заказа <select aria-label="Тип заказа" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">Все заказы</option><option value="new_year">Новогодние</option><option value="regular">Обычные</option></select></label>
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
              <OrderSchedule order={order} />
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
  const viewedOrder = useRef("");
  useEffect(()=>{if(viewedOrder.current===order.id)return;viewedOrder.current=order.id;void save(`/api/admin/orders/${order.id}/viewed`,{method:"POST",body:"{}"});},[order.id]);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [internalNote,setInternalNote]=useState(order.internalNote||"");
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
            {can(admin,"orders.manage")&&<details><summary>Внутренний комментарий</summary><label>Виден только сотрудникам<textarea value={internalNote} maxLength={1000} onChange={e=>setInternalNote(e.target.value)}/></label><button type="button" onClick={()=>void save(`/api/admin/orders/${order.id}/note`,{method:"PUT",body:JSON.stringify({note:internalNote})})}>Сохранить комментарий</button></details>}
            <OrderSchedule order={order} />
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


function EmptyProducts() {
  return (
    <div className="placeholder-panel">
      <h2>Пока здесь пусто.</h2>
      <p>Товары можно добавить или включить через админ-панель.</p>
    </div>
  );
}
export default Admin;
