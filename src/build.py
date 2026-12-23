"""Сборка сайта Регинокс: [VET=папка] python3 src/build.py [адрес сайта] [--draft]
Берет разметку, стили и скрипты из src/, сжимает их (esbuild) и кладет готовые страницы в корень репозитория.
Готовая страница - один файл html, рядом картинки и шрифты. С ключом --debug открывает переменные сцены для проверок.
VET - папка с отзывами и случаями врачей (см. vet.py). --draft показывает и несогласованные записи: только для личного макета."""
import html as H
import json
import os
import re
import shutil
import subprocess
import sys

SRC = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SRC)
import chrome  # noqa: E402
import vet  # noqa: E402
from chrome import header, menu, footer, COOKIE, buybar  # noqa: E402
from legal import DOCS, legal_body  # noqa: E402
from products import PAGES, page_body  # noqa: E402

DEBUG = '--debug' in sys.argv
DRAFT = '--draft' in sys.argv
OUT = os.environ.get('OUT', os.path.dirname(SRC))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
URL = (args[0] if args else 'https://ivandzhoy.github.io/reginox-site').rstrip('/') + '/'
INDEX = URL.startswith('https://reginox-ns.ru')  # поисковикам открыт только рабочий домен
VER = '26'
NB = '\u00a0'


def rd(n):
    return open(os.path.join(SRC, n), encoding='utf-8').read()


def minify(code, kind):
    exe = shutil.which('esbuild') or os.environ.get('ESBUILD')
    if not exe or DEBUG and kind == 'js':
        return code
    a = [exe, '--loader=' + kind, '--minify', '--charset=utf8'] + (['--target=es2020'] if kind == 'js' else ['--target=safari15,chrome100,firefox100'])
    return subprocess.run(a, input=code, capture_output=True, text=True, check=True).stdout.strip()


SHORT = r'(?:[А-Яа-яA-Za-z]{1,2}|для|без|над|под|при|про|или|как|что|все|это|его|наш|наша|наши)'


def typo_text(t):
    """Неразрывные пробелы: после коротких слов, перед тире, в числах и реквизитах."""
    for _ in range(2):
        t = re.sub(r'(?<![\wА-Яа-я\-])(%s) (?=[\wА-Яа-я«(+])' % SHORT, lambda m: m.group(1) + NB, t)
    t = t.replace(' - ', NB + '- ')
    t = re.sub(r'(\d) (\d{3})(?!\d)', r'\1' + NB + r'\2', t)
    t = re.sub(r'(\d) (г|мл|лет|дней|дня|года|месяца|месяцев|раза|°C)(?![\wА-Яа-я])', r'\1' + NB + r'\2', t)
    t = re.sub(r'(RU|ИНН|ОГРН|ООО|д\.|оф\.|пом\.|лит\.) ', r'\1' + NB, t)
    return re.sub(r'\+7 \((\d{3})\) (\d{3})', '+7' + NB + r'(\1)' + NB + r'\2', t)


def typo(html):
    # числа через дефис, "Санкт-Петербург" и "пр-т" не разрываются на концах строк
    nw = lambda t: re.sub(r'(\d+-\d[\d-]*|Санкт-Петербург[а-я]*|пр-т)', r'<bdi class="nw">\1</bdi>', t)  # noqa: E731
    return ''.join(p if p.startswith('<') else nw(typo_text(p)) for p in re.split(r'(<[^>]+>)', html))


def bust(t):
    """Версия в адресах картинок, шрифтов и скриптов, чтобы браузер не показывал старые файлы."""
    return re.sub(r'(?<=["\'(])([A-Za-z0-9_\-]+(?:\.min)?\.(?:webp|png|svg|js|woff2))(?=["\') ])|(?<=, )([A-Za-z0-9_\-]+\.webp)(?= )', lambda m: (m.group(1) or m.group(2)) + '?v=' + VER, t)


ORG = {'@type': 'Organization', '@id': 'https://reginox-ns.ru/#org', 'name': 'Регинокс', 'legalName': 'ООО «Стэм Реновацио»', 'url': URL, 'logo': URL + 'icon-512.png',
       'telephone': '+7 921 394-68-34', 'email': 'reginox@ns-rabies.ru', 'sameAs': ['https://vk.ru/reginox_ns', 'https://t.me/animalstem'],
       'address': {'@type': 'PostalAddress', 'addressCountry': 'RU', 'addressLocality': 'Санкт-Петербург', 'postalCode': '196006', 'streetAddress': 'Московский пр-т, д. 91, лит. А, пом. 10Н, оф. 510'}}


def faq(body):
    out = []
    for q, a in re.findall(r'aria-controls="a\d+">(.*?)<span.*?role="region"[^>]*><div>(.*?)</div></div></div>', body, re.S):
        out.append({'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', a)).strip()}})
    return {'@type': 'FAQPage', 'mainEntity': out}


def doc(file, title, desc, body, css, js, ld, og=None, cls='', intro=False, scripts='', preload=''):
    e = lambda s: H.escape(s, quote=True)  # noqa: E731
    page = URL + ('' if file == 'index.html' else file)
    head = ['<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
            '<title>%s</title>' % e(title), '<meta name="description" content="%s">' % e(desc)]
    if not INDEX:
        head.append('<meta name="robots" content="noindex, nofollow">')
    head += ['<link rel="canonical" href="%s">' % page, '<meta name="theme-color" content="%s">' % ('#190E1F' if intro else '#F1EEEA'), '<meta name="format-detection" content="telephone=no">',
             '<link rel="icon" href="icon.svg" type="image/svg+xml">', '<link rel="icon" href="icon-32.png" sizes="32x32">', '<link rel="apple-touch-icon" href="icon-180.png">',
             '<meta property="og:type" content="website">', '<meta property="og:site_name" content="REGINOX">', '<meta property="og:title" content="%s">' % e(og or title),
             '<meta property="og:description" content="%s">' % e(desc), '<meta property="og:url" content="%s">' % page, '<meta property="og:image" content="%sog.jpg">' % URL,
             '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta property="og:image:alt" content="REGINOX - новая биология заботы">',
             '<meta property="og:locale" content="ru_RU">', '<meta name="twitter:card" content="summary_large_image">']
    head += ['<link rel="preload" href="%s.woff2" as="font" type="font/woff2" crossorigin>' % f for f in ('onest-cyr', 'onest-lat', 'jbmono-cyr')]
    head.append(preload)
    head += ['<style>%s</style>' % css, '<noscript><style>.hero *,.card,.cb>*,.lbR{opacity:1!important;transform:none!important}.intro,.buybar,.menu-b,.xpb i,.vf{display:none!important}.xpf{grid-template-rows:1fr!important;opacity:1!important;visibility:visible!important}.fin{opacity:1!important}html.intro-on .top{opacity:1!important}</style></noscript>',
             '<script type="application/ld+json">%s</script>' % json.dumps({'@context': 'https://schema.org', '@graph': ld}, ensure_ascii=False, separators=(',', ':'))]
    t = '<!DOCTYPE html>\n<html lang="ru"%s>\n<head>\n%s\n</head>\n<body%s>\n%s\n%s<script>%s</script>\n</body>\n</html>\n' % (
        ' class="intro-on"' if intro else '', '\n'.join(x for x in head if x), cls, typo(body), scripts, js)
    for ch in 'ёЁ—':
        assert ch not in t, (file, ch)
    open(os.path.join(OUT, file), 'w', encoding='utf-8').write(bust(t))
    return len(t.encode())


def main():
    base, shared, common = rd('css/base.css'), rd('css/shared.css'), rd('js/common.js')
    wrap = lambda code: code if DEBUG else '(() => {\n' + code + '\n})();'  # noqa: E731
    assert not (DRAFT and os.path.samefile(OUT, os.path.dirname(SRC))), 'черновик собираем в отдельную папку (OUT), не в открытый репозиторий'
    v = vet.load(DRAFT)
    chrome.VET = bool(v)
    # главная
    sec = rd('main.html').replace('<!--VET-->', vet.main_block(v) if v else '')
    body = '\n'.join([header(''), sec, footer(''), buybar('#gde-kupit'), menu(''), COOKIE, '<div class="toast" id="toast" role="status" aria-live="polite"></div>'])
    hero = rd('js/hero.js').replace('/*SCENE*/', rd('data/scene.json')).replace('/*WM*/', rd('data/wordmark.json'))
    js = minify(wrap(common + hero + rd('js/main.js')), 'js')
    if DEBUG:
        js += '\nwindow.__rgx = { dbg, get q() { return q; }, get qi() { return qi; }, get mode() { return mode; }, setFlowT(ms) { dbg.flowT = ms; settled = false; wake(); }, setIntro(te, qv) { dbg.te = te; dbg.qi = qv; settled = false; wake(); } };'
    css = minify(base + rd('css/hero.css') + shared + rd('css/main.css') + (rd('css/vetcards.css') if v else ''), 'css')
    n = {'index.html': doc('index.html', 'Регинокс - секретом стволовых клеток в уходе за животными',
                           'Гели и капли с секретомом мезенхимальных стволовых клеток для кошек и собак, средства для копыт и вымени. Официальные магазины на Ozon и Wildberries.',
                           body, css, js, [ORG, {'@type': 'WebSite', 'name': 'REGINOX', 'url': URL, 'inLanguage': 'ru', 'publisher': {'@id': ORG['@id']}}, faq(sec)],
                           og='REGINOX - новая биология заботы', intro=True, scripts='<script src="lenis.min.js"></script>\n')}
    # страницы средств
    css, js = minify(base + shared + rd('css/page.css'), 'css'), minify(wrap(common + rd('js/page.js')), 'js')
    for k, d in PAGES.items():
        crumbs = {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Главная', 'item': URL}, {'@type': 'ListItem', 'position': 2, 'name': 'Линейка', 'item': URL + '#liniya'},
                                                                {'@type': 'ListItem', 'position': 3, 'name': d['name']}]}
        n[k + '.html'] = doc(k + '.html', d['title'], d['desc'], page_body(k, vet.product_link(v, k) if v else ''), css, js, [ORG, crumbs], cls=' class="pp-body"')
    # документы
    css = minify(base + shared + rd('css/page.css') + rd('css/docs.css'), 'css')
    for k, d in DOCS.items():
        n[k + '.html'] = doc(k + '.html', d['title'], d['desc'], legal_body(k), css, js, [ORG], cls=' class="pp-body"')
    # мнения врачей
    if v:
        css = minify(base + shared + rd('css/page.css') + rd('css/vetcards.css') + rd('css/vet.css'), 'css')
        n['vrachi.html'] = doc('vrachi.html', 'Мнения ветеринарных врачей о средствах Регинокс', 'Ветеринарные врачи рассказывают, как пользуются Регинокс в своей практике. Отзывы и случаи с фото по дням.', vet.vet_body(v), css, js, [ORG], cls=' class="pp-body"')
        for f in vet.files(v):
            shutil.copy(os.path.join(v['img'], f), OUT)
    elif os.path.exists(os.path.join(OUT, 'vrachi.html')):
        os.remove(os.path.join(OUT, 'vrachi.html'))
    open(os.path.join(OUT, 'robots.txt'), 'w').write('User-agent: *\n' + ('Allow: /\n' if INDEX else 'Disallow: /\n'))
    print({k: round(v / 1024, 1) for k, v in n.items()}, 'КБ')


if __name__ == '__main__':
    main()
