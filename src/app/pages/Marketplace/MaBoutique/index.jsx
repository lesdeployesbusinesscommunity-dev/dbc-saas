// Import Dependencies
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import {
  ArrowTopRightOnSquareIcon,
  BuildingStorefrontIcon,
  ChatBubbleLeftRightIcon,
  EyeIcon,
  EyeSlashIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
} from "@heroicons/react/24/solid";
import clsx from "clsx";

// Local Imports
import { Page } from "components/shared/Page";
import { formatMoney } from "app/pages/Simulateur/data";
import { getMaBoutique, modifierArticle, supprimerArticle } from "api/marketplace";
import { BoutiqueLogo } from "../BoutiqueLogo";
import { CoverArt } from "../CoverArt";
import { finalPrice, productPhotos, reloadCatalogue, stockState, toneOfBoutique, whatsappLink } from "../marketplaceData";
import { ArticleForm } from "./ArticleForm";
import { BoutiqueForm } from "./BoutiqueForm";

// ----------------------------------------------------------------------

// « Ma boutique » (/membre/marketplace/ma-boutique), côté vendeur. Un membre
// ouvre UNE boutique (présentation, catégories, WhatsApp, logo, couverture),
// y ajoute ses articles (prix, promotion, stock, photo) et lit les messages
// que les autres membres lui envoient depuis sa boutique. Tout est enregistré
// sur le serveur (GET/PUT /marketplace/ma-boutique...).

function Card({ title, action, children }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-gray-900">{title}</h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const dateTime = (iso, lng) =>
  new Date(iso).toLocaleString(lng === "en" ? "en-GB" : "fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function MaBoutique() {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState({ status: "loading", error: null, boutique: null, products: [], messages: [], defaultWhatsapp: null });
  const [editingShop, setEditingShop] = useState(false);
  // null = fermé ; {} = nouvel article ; un article = modification.
  const [articleForm, setArticleForm] = useState(null);
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(
    () =>
      getMaBoutique()
        .then((result) => setData({ status: "ready", error: null, ...result }))
        .catch((error) => setData((previous) => ({ ...previous, status: "error", error }))),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Après chaque changement : on relit « Ma boutique » et le catalogue public.
  const refresh = async (message) => {
    await Promise.all([load(), reloadCatalogue()]);
    if (message) setNotice(message);
  };

  const toggleVisible = async (product) => {
    setBusyId(product.id);
    try {
      await modifierArticle(product.id, { visible: !product.visible });
      await refresh(product.visible ? t("marketplace.myShop.hiddenDone") : t("marketplace.myShop.shownDone"));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (product) => {
    if (!window.confirm(t("marketplace.myShop.confirmDelete", { name: product.name }))) return;
    setBusyId(product.id);
    try {
      await supprimerArticle(product.id);
      await refresh(t("marketplace.myShop.deleted"));
    } finally {
      setBusyId(null);
    }
  };

  if (data.status === "loading") {
    return (
      <Page title={t("marketplace.nav.shop")}>
        <div className="h-64 animate-pulse rounded-3xl bg-white shadow-sm ring-1 ring-black/5" />
      </Page>
    );
  }

  if (data.status === "error") {
    return (
      <Page title={t("marketplace.nav.shop")}>
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-black/5">
          <p className="text-sm font-bold text-gray-900">{t("marketplace.catalog.errorTitle")}</p>
          <p className="mt-1 text-sm text-gray-500">{data.error?.message}</p>
          <button
            type="button"
            onClick={() => {
              setData((previous) => ({ ...previous, status: "loading" }));
              load();
            }}
            className="mt-4 rounded-full bg-[#EE7115] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#d9650f]"
          >
            {t("marketplace.catalog.retry")}
          </button>
        </div>
      </Page>
    );
  }

  const { boutique, products, messages } = data;

  // Pas encore de boutique : le formulaire d'ouverture.
  if (!boutique) {
    return (
      <Page title={t("marketplace.nav.shop")}>
        <div className="rounded-3xl bg-gray-900 px-6 py-8 text-white sm:px-10">
          <BuildingStorefrontIcon aria-hidden="true" className="size-10 text-[#EE7115]" />
          <h1 className="mt-3 text-xl font-bold">{t("marketplace.myShop.openTitle")}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/70">{t("marketplace.myShop.openText")}</p>
        </div>
        <div className="mt-6">
          <BoutiqueForm defaultWhatsapp={data.defaultWhatsapp} onSaved={() => refresh(t("marketplace.myShop.opened"))} />
        </div>
      </Page>
    );
  }

  return (
    <Page title={t("marketplace.nav.shop")}>
      {notice && (
        <p role="status" className="mb-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
          {notice}
        </p>
      )}

      <div className="relative">
        <CoverArt
          category={boutique.categories[0]}
          tone={toneOfBoutique(boutique)}
          sources={boutique.coverUrl ? [boutique.coverUrl] : []}
          className="h-32 w-full rounded-3xl sm:h-44"
          iconClass="size-14"
        />
        <BoutiqueLogo boutique={boutique} size="size-20" className="absolute -bottom-10 left-5 text-xl ring-4 ring-[#FAF7F4] sm:left-8" />
      </div>

      <header className="mt-12 flex flex-wrap items-start justify-between gap-4 sm:pl-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-gray-900">{boutique.name}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {boutique.city}, {boutique.country} · {t("marketplace.boutique.articles", { count: products.length })}
          </p>
          {!boutique.active && (
            <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{t("marketplace.myShop.suspended")}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditingShop((value) => !value)}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-gray-700 ring-1 ring-black/10 hover:bg-gray-50"
          >
            <PencilSquareIcon aria-hidden="true" className="size-4" />
            {t("marketplace.myShop.editShop")}
          </button>
          {boutique.active && (
            <Link
              to={`/membre/marketplace/boutique/${boutique.slug}`}
              className="inline-flex items-center gap-2 rounded-full bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
            >
              <ArrowTopRightOnSquareIcon aria-hidden="true" className="size-4" />
              {t("marketplace.myShop.viewPublic")}
            </Link>
          )}
        </div>
      </header>

      <div className="mt-8 space-y-6">
        {editingShop && (
          <BoutiqueForm
            boutique={boutique}
            defaultWhatsapp={data.defaultWhatsapp}
            onCancel={() => setEditingShop(false)}
            onSaved={async () => {
              setEditingShop(false);
              await refresh(t("marketplace.myShop.saved"));
            }}
          />
        )}

        <Card
          title={t("marketplace.myShop.articlesTitle", { count: products.length })}
          action={
            <button
              type="button"
              onClick={() => setArticleForm({})}
              className="inline-flex items-center gap-2 rounded-full bg-[#EE7115] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#d9650f]"
            >
              <PlusIcon aria-hidden="true" className="size-4" />
              {t("marketplace.myShop.addArticle")}
            </button>
          }
        >
          {products.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{t("marketplace.myShop.noArticles")}</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {products.map((product) => {
                const state = stockState(product);
                return (
                  <li key={product.id} className={clsx("flex flex-wrap items-center gap-4 py-3", !product.visible && "opacity-60")}>
                    <CoverArt category={product.category} sources={productPhotos(product)} className="size-16 shrink-0 rounded-xl" iconClass="size-7" />
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="truncate text-sm font-bold text-gray-900">{product.name}</p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {t(`marketplace.categories.${product.category}`)} ·{" "}
                        {state === "low" ? t("marketplace.stock.low", { count: product.stock }) : t(`marketplace.stock.${state}`)}
                        {!product.visible && ` · ${t("marketplace.myShop.hiddenTag")}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-gray-900">{formatMoney(finalPrice(product))}</p>
                      {product.promo > 0 && (
                        <p className="text-xs text-gray-400">
                          <span className="line-through">{formatMoney(product.price)}</span> · -{product.promo} %
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => setArticleForm(product)}
                        disabled={busyId === product.id}
                        aria-label={t("marketplace.myShop.editArticle")}
                        title={t("marketplace.myShop.editArticle")}
                        className="flex size-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                      >
                        <PencilSquareIcon aria-hidden="true" className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleVisible(product)}
                        disabled={busyId === product.id}
                        aria-label={product.visible ? t("marketplace.myShop.hide") : t("marketplace.myShop.show")}
                        title={product.visible ? t("marketplace.myShop.hide") : t("marketplace.myShop.show")}
                        className="flex size-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                      >
                        {product.visible ? <EyeSlashIcon aria-hidden="true" className="size-4" /> : <EyeIcon aria-hidden="true" className="size-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(product)}
                        disabled={busyId === product.id}
                        aria-label={t("marketplace.myShop.delete")}
                        title={t("marketplace.myShop.delete")}
                        className="flex size-9 items-center justify-center rounded-full text-red-500 hover:bg-red-50"
                      >
                        <TrashIcon aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title={t("marketplace.myShop.messagesTitle", { count: messages.length })}>
          {messages.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{t("marketplace.myShop.noMessages")}</p>
          ) : (
            <ul className="space-y-3">
              {messages.map((message) => {
                const reply = whatsappLink(message.fromPhone, t("marketplace.myShop.replyText", { shop: boutique.name }));
                return (
                  <li key={message.id} className="rounded-2xl bg-gray-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-gray-900">
                        {message.from}
                        {message.productName && (
                          <span className="font-normal text-gray-500"> · {t("marketplace.myShop.about", { product: message.productName })}</span>
                        )}
                      </p>
                      <span className="text-xs text-gray-400">{dateTime(message.sentAt, i18n.language)}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-700">{message.message}</p>
                    {reply && (
                      <a
                        href={reply}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-[#128C7E] ring-1 ring-[#128C7E]/30 hover:bg-[#128C7E]/[0.06]"
                      >
                        <ChatBubbleLeftRightIcon aria-hidden="true" className="size-4" />
                        {t("marketplace.myShop.reply", { phone: message.fromPhone })}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <ArticleForm
        article={articleForm}
        onClose={() => setArticleForm(null)}
        onSaved={async (created) => {
          setArticleForm(null);
          await refresh(created ? t("marketplace.myShop.added") : t("marketplace.myShop.saved"));
        }}
      />
    </Page>
  );
}
