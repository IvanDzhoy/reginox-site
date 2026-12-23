"""Мнения врачей: блок на главной, страница vrachi.html, ссылки со страниц средств.
Отзывы и случаи лежат в папке из переменной VET (файл vet.json и папка img), не в этом репозитории: в них имена и фото людей.
На открытый сайт попадают записи с "ok": true (есть письменное согласие) или с заполненным "pub" (кто и когда решил опубликовать до согласия). С ключом --draft показываются все.

Чтобы сайт не разрастался:
- на главной только отзывы с "main": true, не больше трех;
- на странице сразу видны первые FIRST_R отзывов и FIRST_C случаев, остальные по кнопке "Показать еще";
- порядок в файле = порядок на сайте, новые записи добавляем наверх, "lead": true - крупный отзыв, один."""
import json
import os
from urllib.parse import quote

from chrome import header, menu, footer, back_row, COOKIE

FIRST_R, FIRST_C, MAIN_MAX = 7, 6, 3
NAMES = {'dental': 'Дентал', 'skin': 'Скин', 'ophthal': 'Офтал'}
ARR = '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6.5 18.5 12 13 17.5"/></svg>'
NOTE = 'Отзывы - личное мнение врачей. Средства Регинокс - зоогигиенические, не лекарственные препараты, и не заменяют осмотр у ветеринарного врача.'
MAILTO = 'mailto:reginox@ns-rabies.ru?subject=' + quote('Отзыв врача') + '&amp;body=' + quote(
    'Имя, должность, клиника, город:\nКакими средствами Регинокс пользуетесь:\nВаш отзыв:\n\nЕсли хотите рассказать о случае:\nЖивотное (вид, порода, возраст):\nЧто было сделано или что случилось:\n'
    'Средство, сколько раз в день, сколько дней:\nЧто еще применяли:\nЧто видно по дням:\n\nСвою фотографию и фото по дням приложите к письму.')


def load(draft):
    d = os.environ.get('VET')
    if not d or not os.path.exists(os.path.join(d, 'vet.json')):
        return None
    v = json.load(open(os.path.join(d, 'vet.json'), encoding='utf-8'))
    for k in ('reviews', 'cases'):
        v[k] = [r for r in v[k] if draft or r.get('ok') is True or r.get('pub')]
    for r in v['reviews']:
        assert r['short'] in ' '.join(r['text']), 'фразы из превью нет в отзыве: ' + r['name']
    v['img'] = os.path.join(d, 'img')
    return v if v['reviews'] or v['cases'] else None


def files(v):
    return [r['img'] for r in v['reviews']] + [s[1] for c in v['cases'] for s in c['steps']]


def kinds(v, key=None):
    """Что есть в разделе: "отзывы и случаи". Без чисел, чтобы ссылка не устаревала; key - только по одному средству."""
    return ' и '.join((['отзывы'] if any(not key or key in x['p'] for x in v['reviews']) else []) + (['случаи'] if any(not key or key == x['p'] for x in v['cases']) else []))


def about(r):
    return 'Вся линейка для питомцев' if len(r['p']) == 3 else ' и '.join(NAMES[p] for p in r['p'])


def review(r, i, lead=False, pre='r'):
    """Карточка: в свернутом виде одна фраза из отзыва, по нажатию - весь отзыв."""
    w, h = (502, 627) if lead else (600, 600)
    full = ''.join('<p>%s</p>' % t for t in r['text'])
    one = len(r['text']) == 1 and r['text'][0].rstrip('.') == r['short']
    btn = '' if one else '<button class="xpb" type="button" aria-expanded="false" aria-controls="%s%d"><span data-o="Свернуть" data-c="Читать весь отзыв">Читать весь отзыв</span><i aria-hidden="true"></i></button>' % (pre, i)
    body = '<div class="xpw"><blockquote>«%s»</blockquote></div>' % r['short'] if one else (
        '<div class="xpw"><div class="xps"><div><blockquote>«%s»</blockquote></div></div><div class="xpf" id="%s%d"><div>%s</div></div></div>' % (r['short'], pre, i, full))
    return ('<figure class="vr xp%s" data-p="%s" data-rv style="--d:%.2fs"><img src="%s" alt="%s" width="%d" height="%d" loading="lazy"><div class="vrb"><span class="vfor">%s</span>%s'
            '<figcaption><b>%s</b><span>%s</span>%s</figcaption>%s</div></figure>' % (' vlead' if lead else '', ' '.join(r['p']), (i % 3) * .08, r['img'], r['alt'], w, h, about(r), body, r['name'], r['role'], '<em class="vtalk">Докладчик %s</em>' % r['talk'] if r.get('talk') else '', btn))


def main_block(v):
    top = [r for r in v['reviews'] if r.get('main')][:MAIN_MAX]
    if not top:
        return ''
    return ('<section class="sec vmain" id="vrachi">\n  <div class="wrap">\n    <div class="sh"><p class="eye">Мнения врачей</p><h2 class="h2 split">Слово врачам</h2>'
            '<p class="lead" data-rv>Ветеринарные врачи рассказывают, как пользуются Регинокс в своей практике. %s постоянно пополняются.</p></div>\n    <div class="vrs vm">%s</div>\n'
            '    <div class="vmore"><p class="rnote">%s</p><a class="btn s" href="vrachi.html" data-goal="vet_all">Смотреть все %s</a></div>\n  </div>\n</section>\n'
            % (kinds(v).capitalize(), ''.join(review(r, i) for i, r in enumerate(top)), NOTE, kinds(v)))


def product_link(v, key):
    n = kinds(v, key) if v and key in NAMES else ''
    return '<a class="lnk vlnk" href="vrachi.html#%s" data-goal="vet_%s">Мнения врачей: %s<span class="mi" aria-hidden="true">%s</span></a>' % (key, key, n, ARR) if n else ''


def case(c, i):
    meta = ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % tuple(m) for m in c['meta'])
    steps = ''.join('<li><span class="vph"><img src="%s" alt="%s: %s" width="502" height="502" loading="lazy"></span><b>%s</b><span>%s</span></li>' % (img, day, t.lower(), day, t) for day, img, t in c['steps'])
    who = c['who'] + ('<em>есть фото раны</em>' if c.get('wound') else '')
    return ('<article class="vc xp" data-p="%s" data-rv><h3><button class="vch xpb" type="button" aria-expanded="false" aria-controls="c%d"><span class="vci"><img src="%s" alt="" width="502" height="502" loading="lazy"></span>'
            '<span class="vct"><b>%s</b><span>%s</span></span><span class="vfor">%s</span><span class="vcd">%s</span><i aria-hidden="true"></i></button></h3>'
            '<div class="xpf" id="c%d"><div><div class="vcg"><dl>%s</dl><ol class="vcs">%s</ol></div></div></div></article>'
            % (c['p'], i, c['steps'][-1][1], c['title'], who, NAMES[c['p']], c['span'], i, meta, steps))


def more(n, first, what):
    return '<button class="btn s vadd" type="button" data-more="%s" data-first="%d" hidden>Показать еще</button>' % (what, first) if n > first else ''


def vet_body(v):
    rs, cs = v['reviews'], v['cases']
    lead = next((r for r in rs if r.get('lead')), None)
    order = ([lead] if lead else []) + [r for r in rs if r is not lead]
    used = [k for k in NAMES if any(k in r['p'] for r in rs) or any(k == c['p'] for c in cs)]
    chips = ''.join('<button type="button" data-f="%s" aria-pressed="%s">%s</button>' % (k, 'true' if not k else 'false', t) for k, t in [('', 'Все средства')] + [(k, NAMES[k]) for k in used]) if len(used) > 1 else ''
    revs = ('<section class="vrev" id="mneniya"><div class="wrap"><h2 class="vh">Отзывы врачей</h2><div class="vrs" data-list="r">%s</div>%s<p class="rnote vrn">%s</p></div></section>'
            % (''.join(review(r, i, r is lead) for i, r in enumerate(order)), more(len(rs), FIRST_R, 'r'), NOTE)) if rs else ''
    cases = ('<section class="sec vcase dark hw" id="sluchai"><canvas class="hw-bgc" aria-hidden="true"></canvas><div class="wrap"><div class="sh"><p class="eye">Случаи из практики</p>'
             '<h2 class="h2 split">Уход по дням</h2><p class="lead" data-rv>Нажмите на случай, чтобы увидеть фото. При травме, ожоге или проблеме с глазами сначала покажите животное ветеринарному врачу.</p></div><div class="vcl" data-list="c">%s</div>%s'
             '<p class="vnote">Это отдельные наблюдения, а не исследование: у другого животного результат может отличаться. Средства Регинокс - зоогигиенические, не лекарственные препараты.</p></div></section>'
             % (''.join(case(c, i) for i, c in enumerate(cs)), more(len(cs), FIRST_C, 'c'))) if cs else ''
    return '''%(header)s
<main class="pp vet" id="main">
  <div class="ptop">
  %(row)s
  <section class="vhero wrap">
    <div><p class="eye">Мнения врачей</p><h1 class="ph1 split">Слово врачам</h1></div>
    <div><p class="psub">Ветеринарные врачи рассказывают, как пользуются Регинокс в своей практике. %(kinds)s постоянно пополняются.</p>%(chips)s</div>
  </section>
  </div>
  <p class="vh" id="vstat" role="status"></p>
  %(revs)s
  %(cases)s
  <section class="sec vsend" id="prislat"><div class="wrap"><div class="vsc" data-rv>
    <div><p class="eye">Ветеринарным врачам</p><h2 class="h2">Расскажите о своем опыте</h2><p class="lead">Пришлите отзыв или случай из практики. Опубликуем под вашим именем и только с вашего письменного согласия.</p>
      <div class="vga"><a class="btn p" href="%(mail)s" data-goal="vet_case">Написать на почту</a><a class="btn s" href="index.html#zayavka-clinic">Условия для клиник</a></div>
      <p class="vkg">Опытом делимся и очно: на <a href="index.html#kongress" data-goal="vet_kongress">конгрессе ANIMALSTEM</a>.</p></div>
    <ol class="vsl"><li><b>О себе</b><span>Имя, должность, клиника, город и фотография</span></li><li><b>Об уходе</b><span>Какое средство, сколько раз в день, сколько дней. Что еще применяли в это время</span></li>
      <li><b>Фото по дням</b><span>До начала и дальше, с датами. Лучше с одного ракурса и при одном свете. Владельца животного не называем</span></li></ol>
  </div></div></section>
</main>
%(footer)s
%(menu)s
%(cookie)s
<div class="toast" id="toast" role="status" aria-live="polite"></div>''' % dict(
        header=header('index.html', 'main'), kinds=kinds(v).capitalize(), row=back_row('index.html#vrachi', ['Мнения врачей'], any_page=True), revs=revs, cases=cases, mail=MAILTO,
        chips='<div class="vf" role="group" aria-label="Средство">%s</div>' % chips if chips else '', footer=footer('index.html'), menu=menu('index.html'), cookie=COOKIE)
