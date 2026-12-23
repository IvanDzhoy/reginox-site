"""Раздел для врачей: страница vracham.html и ссылка на нее с главной.
Отзывы и случаи лежат в папке из переменной VET (файл vet.json и папка img), не в этом репозитории: в них имена и фото людей.
На открытый сайт попадают только записи с "ok": true (есть письменное согласие). С ключом --draft показываются все."""
import json
import os
from urllib.parse import quote

from chrome import header, menu, footer, back_row, COOKIE

ARR = '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6.5 18.5 12 13 17.5"/></svg>'
MAILTO = 'mailto:reginox@ns-rabies.ru?subject=' + quote('Случай из практики') + '&amp;body=' + quote(
    'Имя, должность, клиника, город:\nЖивотное (вид, порода, возраст):\nЧто было сделано или что случилось:\nСредство Регинокс, сколько раз в день, сколько дней:\nЧто еще применяли:\nЧто видно по дням:\n\nФото по дням приложите к письму.')


def load(draft):
    d = os.environ.get('VET')
    if not d or not os.path.exists(os.path.join(d, 'vet.json')):
        return None
    v = json.load(open(os.path.join(d, 'vet.json'), encoding='utf-8'))
    for k in ('reviews', 'cases'):
        v[k] = [r for r in v[k] if draft or r.get('ok') is True]
    v['img'] = os.path.join(d, 'img')
    return v if v['reviews'] or v['cases'] else None


def files(v):
    return [r['img'] for r in v['reviews']] + [s[1] for c in v['cases'] for s in c['steps']]


def plural(n, one, few, many):
    n10, n100 = n % 10, n % 100
    return '%d %s' % (n, one if n10 == 1 and n100 != 11 else few if 2 <= n10 <= 4 and not 12 <= n100 <= 14 else many)


def teaser(v):
    return ('<a class="vtz" href="vracham.html" data-rv data-goal="vet_teaser"><span class="vtt"><span class="eye">Ветеринарным врачам</span><b>Мнения коллег и случаи из практики</b></span>'
            '<span class="mi" aria-hidden="true">%s</span></a>' % ARR)


def review(r, i):
    lead = ' vlead' if r.get('lead') else ''
    w, h = (502, 627) if lead else (480, 480)
    return ('<figure class="vr%s" data-rv style="--d:%.2fs"><img src="%s" alt="%s" width="%d" height="%d"><div><span class="vfor">%s</span><blockquote>«%s»</blockquote>'
            '<figcaption><b>%s</b><span>%s</span></figcaption></div></figure>' % (lead, (i % 2) * .08, r['img'], r['alt'], w, h, r['for'], r['text'], r['name'], r['role']))


def case(c):
    meta = ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % tuple(m) for m in c['meta'])
    steps = ''.join('<li style="--n:%d"><span class="vph"><img src="%s" alt="%s: %s" width="442" height="442" loading="lazy"></span><b>%s</b><span>%s</span></li>' % (i, img, day, t.lower(), day, t)
                    for i, (day, img, t) in enumerate(c['steps']))
    return '<article class="vc" data-rv><div class="vct"><span class="vfor">%s</span><h3>%s</h3><dl>%s</dl></div><ol class="vcs">%s</ol></article>' % (c['for'], c['title'], meta, steps)


def vet_body(v):
    nr, nc = len(v['reviews']), len(v['cases'])
    lead = [r for r in v['reviews'] if r.get('lead')] + [r for r in v['reviews'] if not r.get('lead')]
    revs = ('<section class="sec vrev" id="otzyvy-vrachey"><div class="wrap"><div class="sh"><p class="eye">Отзывы врачей</p><h2 class="h2 split">Коллеги о Регинокс</h2></div>'
            '<div class="vrs">%s</div></div></section>' % ''.join(review(r, i) for i, r in enumerate(lead))) if nr else ''
    cases = ('<section class="sec vcase dark hw" id="sluchai"><canvas class="hw-bgc" aria-hidden="true"></canvas><div class="wrap"><div class="sh"><p class="eye">Случаи из практики</p>'
             '<h2 class="h2 split">Уход по дням</h2></div>%s<p class="vnote">Это отдельные наблюдения врачей, а не исследование: у другого животного результат может отличаться. '
             'Средства Регинокс - зоогигиенические, не лекарственные препараты. Осмотр и назначения врача они не заменяют.</p></div></section>' % ''.join(case(c) for c in v['cases'])) if nc else ''
    summ = ' и '.join(([plural(nr, 'отзыв врача', 'отзыва врачей', 'отзывов врачей')] if nr else []) + ([plural(nc, 'случай из практики', 'случая из практики', 'случаев из практики')] if nc else []))
    links = ('<a class="btn s" href="#otzyvy-vrachey">Отзывы</a>' if nr else '') + ('<a class="btn s" href="#sluchai">Случаи</a>' if nc else '') + '<a class="btn s" href="#prislat">Прислать свой</a>'
    return '''%(header)s
<main class="pp vet" id="main">
  <div class="ptop">
  %(row)s
  <section class="vhero wrap">
    <div><p class="eye">Ветеринарным врачам</p><h1 class="ph1 split">Опыт коллег</h1><p class="psub">Мнения врачей о средствах Регинокс и случаи из практики. Раздел пополняем: пришлите свой, опубликуем под вашим именем.</p></div>
    <div class="vgate" id="vgate"><h2>Раздел для ветеринарных специалистов</h2><p>Внутри - клинические фотографии и профессиональные мнения.</p>
      <div class="vga"><button class="btn p" type="button" id="vyes">Я ветеринарный специалист</button><a class="btn s" href="index.html#primenenie">Я владелец животного</a></div></div>
    <div class="vsum" id="vsum" hidden><p>В разделе %(summ)s.</p><div class="vga">%(links)s</div></div>
  </section>
  </div>
  <div id="vbody" hidden>
  %(revs)s
  %(cases)s
  <section class="sec vsend" id="prislat"><div class="wrap"><div class="vsc" data-rv>
    <div><p class="eye">Ваш опыт</p><h2 class="h2">Пришлите свой случай</h2><p class="lead">Публикуем только с письменного согласия врача. Владельца животного не называем.</p>
      <div class="vga"><a class="btn p" href="%(mail)s" data-goal="vet_case">Написать на почту</a><a class="btn s" href="index.html#zayavka-clinic">Условия для клиник</a></div></div>
    <ol class="vsl"><li><b>О животном</b><span>Вид, порода, возраст и что было сделано или что случилось</span></li><li><b>Об уходе</b><span>Какое средство, сколько раз в день, сколько дней. Что еще применяли в это время</span></li>
      <li><b>Фото по дням</b><span>До начала и дальше, с датами. Лучше с одного ракурса и при одном свете</span></li></ol>
  </div></div></section>
  </div>
</main>
%(footer)s
%(menu)s
%(cookie)s
<div class="toast" id="toast" role="status" aria-live="polite"></div>''' % dict(header=header('index.html', 'main'), row=back_row('index.html#otzyvy', ['Врачам']), summ=summ, links=links,
                                                                              revs=revs, cases=cases, mail=MAILTO, footer=footer('index.html'), menu=menu('index.html'), cookie=COOKIE)
