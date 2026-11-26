import { Button, Skeleton } from "../design-system/Controls";
import tokens from "../design-system/tokens.module.css";
import s from "./catalog.module.css";

export function CatalogStatus({ error, retry }: {error: string | null; retry: () => void}) {
  return <main className={tokens.scope+" "+s.status}>
    <section><h1>{error ? "Меню временно недоступно" : "Загружаем меню"}</h1>
      {error ? <><p role="alert">{error}</p><Button onClick={retry}>Повторить</Button></> : <Skeleton label="Получаем блюда и цены"/>}</section>
  </main>;
}
