(() => {
'use strict';

const API = '/kod-kupona/data/products/manifest.json';
const $ = id => document.getElementById(id);
let feeds = [], current = 0, page = 0, revision = 0;

function safe(value) {
    try {
        const u = new URL(value);
        return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password ? u.href : '';
    } catch {
        return '';
    }
}

function render(items) {
    const grid = $('grid');
    grid.replaceChildren();
    for (const item of items) {
        const url = safe(item.url);
        if (!url) continue;
        const card = document.createElement('article');
        card.className = 'product-card';
        const image = safe(item.image);
        if (image) {
            const img = document.createElement('img');
            img.src = image;
            img.alt = '';
            img.loading = 'lazy';
            img.referrerPolicy = 'no-referrer';
            card.append(img);
        }
        const name = document.createElement('h2');
        name.textContent = item.name;
        const price = document.createElement('div');
        price.className = 'price';
        price.textContent = item.price + ' ' + item.currency;
        card.append(name, price);

        const store = document.createElement('a');
        store.href = url;
        store.target = '_blank';
        store.rel = 'noopener noreferrer sponsored';
        store.textContent = 'В магазин';
        if (/^\/(?:kod-kupona\/)?products\/[0-9]+-[0-9]+\/[a-z0-9-]+\/$/.test(item.detail_url)) {
            const details = document.createElement('a');
            details.href = item.detail_url;
            details.textContent = 'Подробнее';
            details.setAttribute('aria-label', 'Подробнее о товаре ' + item.name);
            card.append(details);
            store.className = 'product-store';
        }
        card.append(store);
        grid.append(card);
    }
}

async function show() {
    const feed = feeds[current];
    if (!feed) return;
    const run = ++revision;
    $('summary').textContent = 'Загружаем товары…';
    try {
        const resource = API.replace('manifest.json', encodeURIComponent(feed.key) + '/' + page + '.json');
        const response = await fetch(resource);
        if (!response.ok) throw Error('страница временно недоступна');
        const rows = await response.json();
        if (run !== revision) return;
        if (!Array.isArray(rows)) throw Error('неверный формат данных');
        render(rows);
        $('summary').textContent = Number(feed.count).toLocaleString('ru-RU') + ' товаров у магазина';
        $('page').textContent = 'Страница ' + (page + 1) + ' из ' + feed.pages;
        $('prev').disabled = page === 0;
        $('next').disabled = page + 1 >= feed.pages;
    } catch (error) {
        if (run === revision) $('summary').textContent = 'Не удалось загрузить товары: ' + error.message;
    }
}

async function init() {
    try {
        const response = await fetch(API);
        if (!response.ok) throw Error('каталог временно недоступен');
        const data = await response.json();
        if (data.selection === 'in_stock_feed_signal_min_100_usd') {
            $('selection-note').textContent = 'Товары от 100 долларов по курсу ЕЦБ на дату обновления, с наличием по данным магазина. До 100 товаров каждого магазина. Цены показаны в валюте магазина; перед покупкой уточняйте цену и наличие. Ссылки партнёрские.';
        }
        feeds = Array.isArray(data.feeds) ? data.feeds : [];
        if (!feeds.length) {
            $('summary').textContent = 'Товары пока загружаются';
            return;
        }
        for (const feed of feeds) {
            const option = document.createElement('option');
            option.value = feed.key;
            option.textContent = feed.merchant + ' · ' + Number(feed.count).toLocaleString('ru-RU') + ' товаров';
            $('merchant').append(option);
        }
        const query = new URLSearchParams(location.search);
        const selected = feeds.findIndex(feed => feed.key === query.get('merchant'));
        if (selected >= 0) {
            current = selected;
            $('merchant').selectedIndex = selected;
            const requested = Number(query.get('page'));
            if (Number.isInteger(requested) && requested >= 1 && requested <= feeds[current].pages) page = requested - 1;
        }
        show();
    } catch (error) {
        $('summary').textContent = 'Не удалось открыть каталог: ' + error.message;
    }
}

$('merchant').addEventListener('change', () => {
    current = $('merchant').selectedIndex;
    page = 0;
    show();
});
$('prev').addEventListener('click', () => {
    if (page > 0) {
        page--;
        show();
    }
});
$('next').addEventListener('click', () => {
    if (feeds[current] && page + 1 < feeds[current].pages) {
        page++;
        show();
    }
});
init();
})();
